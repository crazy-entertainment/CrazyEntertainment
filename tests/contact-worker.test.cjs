'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const ORIGIN = 'https://crazyentertainment.ch';
const env = {
  RESEND_API_KEY: 're_test',
  TURNSTILE_SECRET: 'secret',
  FROM: 'Crazy Entertainment <forms@crazyentertainment.ch>',
  TO_GAMES: 'games@example.test',
  TO_SOFTWARE: 'software@example.test'
};
const good = { topic: 'games', name: 'Ada', email: 'ada@example.test', message: 'Hello, I have a project.', website: '', token: 'ok' };

async function worker() {
  return (await import(pathToFileURL(path.join(__dirname, '..', 'tools', 'contact-worker', 'worker.mjs')).href)).default;
}

// Replace the global fetch with a stub that records Turnstile and Resend calls.
function stubNetwork({ captcha = true, mail = true } = {}) {
  const calls = [];
  const original = globalThis.fetch;
  globalThis.fetch = async (url, init) => {
    calls.push({ url: String(url), init });
    if (String(url).includes('turnstile')) return Response.json({ success: captcha });
    if (String(url).includes('resend')) return new Response('{}', { status: mail ? 200 : 500 });
    throw new Error(`unexpected fetch ${url}`);
  };
  return { calls, restore: () => { globalThis.fetch = original; } };
}

const post = (body, origin = ORIGIN) => new Request('https://contact.example/', {
  method: 'POST',
  headers: { Origin: origin, 'Content-Type': 'application/json' },
  body: typeof body === 'string' ? body : JSON.stringify(body)
});

test('sends the games topic to the games inbox with a reply-to', async () => {
  const net = stubNetwork();
  try {
    const response = await (await worker()).fetch(post(good), env);
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('Access-Control-Allow-Origin'), ORIGIN);
    const mail = JSON.parse(net.calls.find((call) => call.url.includes('resend')).init.body);
    assert.deepEqual(mail.to, ['games@example.test']);
    assert.equal(mail.reply_to, 'ada@example.test');
    assert.match(mail.subject, /^\[Games\]/);
  } finally { net.restore(); }
});

test('routes the software topic to the software inbox', async () => {
  const net = stubNetwork();
  try {
    await (await worker()).fetch(post({ ...good, topic: 'software' }), env);
    const mail = JSON.parse(net.calls.find((call) => call.url.includes('resend')).init.body);
    assert.deepEqual(mail.to, ['software@example.test']);
  } finally { net.restore(); }
});

test('an unknown topic falls back to games', async () => {
  const net = stubNetwork();
  try {
    await (await worker()).fetch(post({ ...good, topic: 'toString' }), env);
    const mail = JSON.parse(net.calls.find((call) => call.url.includes('resend')).init.body);
    assert.deepEqual(mail.to, ['games@example.test']);
  } finally { net.restore(); }
});

test('rejects other origins, bad methods, oversize and invalid fields', async () => {
  const net = stubNetwork();
  try {
    const w = await worker();
    assert.equal((await w.fetch(post(good, 'https://evil.example'), env)).status, 403);
    assert.equal((await w.fetch(new Request('https://contact.example/', { method: 'GET' }), env)).status, 405);
    assert.equal((await w.fetch(post('{"message":"' + 'x'.repeat(13000) + '"}'), env)).status, 413);
    assert.equal((await w.fetch(post('not json'), env)).status, 400);
    assert.equal((await w.fetch(post({ ...good, email: 'nope' }), env)).status, 400);
    assert.equal((await w.fetch(post({ ...good, message: 'short' }), env)).status, 400);
    assert.equal(net.calls.length, 0, 'nothing reaches Turnstile or Resend');
  } finally { net.restore(); }
});

test('honeypot and failed captcha send nothing', async () => {
  let net = stubNetwork();
  try {
    const bot = await (await worker()).fetch(post({ ...good, website: 'http://spam.example' }), env);
    assert.equal(bot.status, 200);
    assert.equal(net.calls.length, 0);
  } finally { net.restore(); }
  net = stubNetwork({ captcha: false });
  try {
    const response = await (await worker()).fetch(post(good), env);
    assert.equal(response.status, 400);
    assert.ok(!net.calls.some((call) => call.url.includes('resend')));
  } finally { net.restore(); }
});

test('newlines in the name cannot inject mail headers; mail failure reports 502', async () => {
  let net = stubNetwork();
  try {
    await (await worker()).fetch(post({ ...good, name: 'Ada\r\nBcc: x@example.test' }), env);
    const mail = JSON.parse(net.calls.find((call) => call.url.includes('resend')).init.body);
    assert.ok(!/[\r\n]/.test(mail.subject));
  } finally { net.restore(); }
  net = stubNetwork({ mail: false });
  try {
    assert.equal((await (await worker()).fetch(post(good), env)).status, 502);
  } finally { net.restore(); }
});

test('preflight answers allowed origins', async () => {
  const response = await (await worker()).fetch(new Request('https://contact.example/', { method: 'OPTIONS', headers: { Origin: ORIGIN } }), env);
  assert.equal(response.status, 204);
  assert.equal(response.headers.get('Access-Control-Allow-Origin'), ORIGIN);
});
