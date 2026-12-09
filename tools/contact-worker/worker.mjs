// Cloudflare Worker behind the contact form on crazyentertainment.ch.
// It checks the Turnstile token, picks the inbox from the form's topic and sends the
// message by email through Resend. Nothing is stored. Settings and secrets live in
// Cloudflare (see README.md), never in this file.

const MAX_BODY = 12_000;
const TOPICS = { games: "TO_GAMES", software: "TO_SOFTWARE" };

const clean = (value, max) => String(value ?? "").replace(/[\r\n\t]+/g, " ").trim().slice(0, max);

export default {
  async fetch(request, env) {
    const allowed = String(env.ALLOWED_ORIGINS || "https://crazyentertainment.ch,https://www.crazyentertainment.ch")
      .split(",").map((origin) => origin.trim());
    const origin = request.headers.get("Origin") || "";
    const cors = {
      "Access-Control-Allow-Origin": allowed.includes(origin) ? origin : allowed[0],
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Access-Control-Max-Age": "86400",
      Vary: "Origin"
    };
    const reply = (status, body) => new Response(JSON.stringify(body), {
      status,
      headers: { ...cors, "Content-Type": "application/json", "Cache-Control": "no-store" }
    });

    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    if (request.method !== "POST") return reply(405, { ok: false, error: "method" });
    if (!allowed.includes(origin)) return reply(403, { ok: false, error: "origin" });

    const raw = await request.text();
    if (raw.length > MAX_BODY) return reply(413, { ok: false, error: "size" });
    let body;
    try { body = JSON.parse(raw); } catch { return reply(400, { ok: false, error: "json" }); }

    // Honeypot: bots fill the hidden field. Pretend it worked so they move on.
    if (clean(body.website, 50)) return reply(200, { ok: true });

    const topic = Object.hasOwn(TOPICS, body.topic) ? body.topic : "games";
    const name = clean(body.name, 120);
    const email = clean(body.email, 200);
    const message = String(body.message ?? "").replace(/\r\n/g, "\n").trim().slice(0, 5000);
    if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || message.length < 10) {
      return reply(400, { ok: false, error: "fields" });
    }

    const check = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body: new URLSearchParams({
        secret: env.TURNSTILE_SECRET || "",
        response: clean(body.token, 4096),
        remoteip: request.headers.get("CF-Connecting-IP") || ""
      })
    });
    const verdict = await check.json().catch(() => ({}));
    if (!verdict.success) return reply(400, { ok: false, error: "captcha" });

    const to = env[TOPICS[topic]];
    const sent = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: env.FROM,
        to: [to],
        reply_to: email,
        subject: `[${topic === "software" ? "Software" : "Games"}] Website message from ${name}`,
        text: `From: ${name} <${email}>\nTopic: ${topic}\n\n${message}\n`
      })
    });
    if (!sent.ok) return reply(502, { ok: false, error: "mail" });
    return reply(200, { ok: true });
  }
};
