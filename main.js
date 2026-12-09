(() => {
  "use strict";
  const nav = document.getElementById("nav");
  const burger = document.getElementById("burger");
  const links = document.getElementById("navlinks");

  if (nav) {
    const onScroll = () => nav.classList.toggle("scrolled", window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  if (nav && burger && links) {
    const mobile = matchMedia("(max-width: 820px)");
    const toggle = (open = !links.classList.contains("open"), restoreFocus = false) => {
      links.classList.toggle("open", open);
      burger.classList.toggle("open", open);
      burger.setAttribute("aria-expanded", String(open));
      // closed menu is only moved offscreen, Tab would still land in it
      links.inert = mobile.matches && !open;
      if (restoreFocus) burger.focus();
    };
    burger.addEventListener("click", () => toggle());
    links.querySelectorAll("a").forEach((link) => link.addEventListener("click", () => toggle(false)));
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && links.classList.contains("open")) toggle(false, true);
    });
    document.addEventListener("click", (event) => {
      if (!nav.contains(event.target)) toggle(false);
    });
    mobile.addEventListener("change", () => toggle(false));
    toggle(false);
    nav.classList.add("nav-ready");
  }

  const cards = document.querySelectorAll(".card");
  const calendarDay = (date) => Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
  const showActivity = (time) => {
    const today = new Date();
    const commit = new Date(time.dateTime);
    if (Number.isNaN(commit.getTime())) return;
    const days = Math.max(0, Math.round((calendarDay(today) - calendarDay(commit)) / 86400000));
    time.textContent = days === 0 ? "Updated today" : days === 1 ? "Updated yesterday" : `Updated ${days} days ago`;
  };
  cards.forEach((card) => {
    const time = card.querySelector(".card-updated");
    if (time) showActivity(time);
  });
  cards.forEach((card) => {
    const template = card.querySelector(".project-media");
    if (template?.dataset.images !== "ready") return;
    const visual = card.querySelector(".card-visual");
    const thumbnail = template.content.firstElementChild.cloneNode(true);
    const showFallback = () => {
      thumbnail.remove();
      visual.classList.remove("has-thumbnail");
    };
    thumbnail.querySelectorAll("img").forEach((image) => image.addEventListener("error", showFallback, { once: true }));
    visual.append(thumbnail);
    visual.classList.add("has-thumbnail");
  });

  const dialog = document.getElementById("project-dialog");
  if (dialog && typeof dialog.showModal === "function") {
    const stage = dialog.querySelector(".project-dialog-stage");
    const icon = dialog.querySelector(".project-dialog-icon");
    const meta = dialog.querySelector(".project-dialog-meta");
    const title = document.getElementById("project-dialog-title");
    const tagline = dialog.querySelector(".project-dialog-tagline");
    const description = document.getElementById("project-dialog-description");
    const chips = dialog.querySelector(".project-dialog-chips");
    const closeButton = dialog.querySelector(".project-dialog-close");
    const actions = dialog.querySelector(".project-dialog-actions");
    const liveLink = dialog.querySelector(".project-dialog-live-link");
    const fallbackButton = dialog.querySelector(".project-dialog-fallback");
    const MEDIA_TIMEOUT = 8000;
    let trigger = null;
    let closeTimer = 0;
    let disposeMedia = () => {};

    const message = (loading = false) => {
      const notice = document.createElement("p");
      notice.className = loading ? "project-dialog-loading" : "project-dialog-unavailable";
      notice.textContent = loading ? "Loading preview…" : "Preview unavailable";
      return notice;
    };

    // new timers/listeners every time the stage changes (else a slow load from the last project can land here)
    const beginMedia = () => {
      disposeMedia();
      const controller = new AbortController();
      const timers = new Set();
      const images = new Set();
      disposeMedia = () => {
        controller.abort();
        timers.forEach(clearTimeout);
        images.forEach((image) => image.removeAttribute("src"));
      };
      return {
        signal: controller.signal,
        image: () => { const image = new Image(); images.add(image); return image; },
        later: (callback) => { const timer = setTimeout(callback, MEDIA_TIMEOUT); timers.add(timer); return timer; },
      };
    };

    const restoreStageFocus = () => {
      if (stage.contains(document.activeElement) || document.activeElement === fallbackButton) closeButton.focus();
    };

    const installPreview = (card, projectTitle) => {
      restoreStageFocus();
      const media = beginMedia();
      fallbackButton.hidden = true;
      const template = card.querySelector(".project-media");
      const hasImages = template.dataset.images === "ready";
      const hasDemo = template.dataset.demo === "ready";
      const notice = message(hasImages || hasDemo);
      stage.replaceChildren(notice);
      let posterReady = false;
      let demoReady = false;
      if (hasImages) {
        const poster = media.image();
        poster.className = "project-dialog-poster";
        poster.alt = `${projectTitle} interface preview`;
        poster.addEventListener("load", () => {
          posterReady = true;
          if (!demoReady) stage.replaceChildren(poster);
        }, { once: true, signal: media.signal });
        poster.addEventListener("error", () => {
          if (!demoReady) stage.replaceChildren(message());
        }, { once: true, signal: media.signal });
        poster.src = template.content.querySelector(".thumbnail-layer--ui").getAttribute("src");
      }
      if (hasDemo) {
        const demo = media.image();
        demo.className = "project-dialog-demo";
        demo.alt = `${projectTitle} interface demo`;
        demo.addEventListener("load", () => {
          demoReady = true;
          stage.replaceChildren(demo);
        }, { once: true, signal: media.signal });
        demo.addEventListener("error", () => {
          if (!posterReady) stage.replaceChildren(message());
        }, { once: true, signal: media.signal });
        demo.src = card.dataset.demoGif;
      }
      media.later(() => {
        if (!posterReady && !demoReady) stage.replaceChildren(message());
      });
    };

    const installLiveDemo = (card, projectTitle) => {
      const media = beginMedia();
      const frame = document.createElement("iframe");
      frame.className = "project-dialog-frame";
      frame.title = `${projectTitle} live demo`;
      frame.loading = "eager"; // they clicked for it, no point lazy loading
      frame.referrerPolicy = "strict-origin-when-cross-origin";
      frame.allowFullscreen = true;
      const notice = message(true);
      stage.replaceChildren(frame, notice);
      actions.hidden = false;
      fallbackButton.hidden = false;
      liveLink.href = card.dataset.demoLink || card.dataset.demoUrl;
      const usePreview = () => installPreview(card, projectTitle);
      const timer = media.later(usePreview);
      frame.addEventListener("load", () => {
        clearTimeout(timer);
        notice.remove();
        stage.querySelector(".project-dialog-poster")?.remove();
      }, { once: true, signal: media.signal });
      frame.addEventListener("error", usePreview, { once: true, signal: media.signal });
      // there's no reliable way to tell if a cross-origin frame got blocked, hence the button
      fallbackButton.onclick = usePreview;
      const template = card.querySelector(".project-media");
      if (template.dataset.images === "ready") {
        const poster = media.image();
        poster.className = "project-dialog-poster";
        poster.alt = `${projectTitle} interface preview`;
        poster.addEventListener("load", () => {
          if (notice.isConnected) { notice.remove(); stage.append(poster); }
        }, { once: true, signal: media.signal });
        poster.src = template.content.querySelector(".thumbnail-layer--ui").getAttribute("src");
      }
      frame.src = card.dataset.demoUrl;
    };

    const clearMedia = () => {
      disposeMedia();
      stage.replaceChildren();
      icon.removeAttribute("src");
      icon.hidden = true;
      actions.hidden = true;
      fallbackButton.onclick = null;
      liveLink.removeAttribute("href");
    };
    icon.addEventListener("error", () => { icon.hidden = true; icon.removeAttribute("src"); });

    const open = (card) => {
      if (dialog.open) return;
      clearTimeout(closeTimer);
      clearMedia();
      trigger = card;
      const projectTitle = card.querySelector("h3").textContent.trim();
      title.textContent = projectTitle;
      tagline.textContent = card.querySelector(".tagline").textContent;
      description.textContent = card.querySelector(":scope > p:not(.tagline)").textContent;
      meta.replaceChildren(card.querySelector(".card-top").cloneNode(true));
      chips.replaceChildren(...[...card.querySelectorAll(".chip")].map((chip) => chip.cloneNode(true)));
      const template = card.querySelector(".project-media");
      if (template.dataset.images === "ready") {
        icon.src = template.content.querySelector(".thumbnail-layer--icon").getAttribute("src");
        icon.alt = `${projectTitle} icon`;
        icon.hidden = false;
      }
      dialog.classList.remove("is-closing");
      dialog.showModal();
      document.body.classList.add("project-open");
      closeButton.focus();
      if (card.dataset.demoUrl) installLiveDemo(card, projectTitle);
      else installPreview(card, projectTitle);
      requestAnimationFrame(() => { if (dialog.open) dialog.classList.add("is-visible"); });
    };

    const close = () => {
      if (!dialog.open || dialog.classList.contains("is-closing")) return;
      dialog.classList.remove("is-visible");
      dialog.classList.add("is-closing");
      closeTimer = setTimeout(() => dialog.close(), 180);
    };
    cards.forEach((card) => {
      card.tabIndex = 0;
      card.setAttribute("role", "button");
      card.setAttribute("aria-haspopup", "dialog");
      card.setAttribute("aria-label", `Open ${card.querySelector("h3").textContent.trim()} project demo`);
      card.addEventListener("click", () => { if (!window.getSelection()?.toString()) open(card); });
      card.addEventListener("keydown", (event) => {
        if (event.key !== "Enter" && event.key !== " ") return;
        event.preventDefault();
        open(card);
      });
    });
    closeButton.addEventListener("click", close);
    dialog.addEventListener("cancel", (event) => { event.preventDefault(); close(); });
    dialog.addEventListener("click", (event) => { if (event.target === dialog) close(); });
    dialog.addEventListener("close", () => {
      clearTimeout(closeTimer);
      clearMedia();
      document.body.classList.remove("project-open");
      dialog.classList.remove("is-visible", "is-closing");
      trigger?.focus({ preventScroll: true });
    });
  }

  // Contact form: posts JSON to the Cloudflare Worker in tools/contact-worker.
  // data-endpoint is the Worker URL, data-sitekey the public Cloudflare Turnstile key.
  const form = document.getElementById("contact-form");
  if (form) {
    const status = form.querySelector(".form-status");
    const button = form.querySelector("button[type=submit]");
    const captchaSlot = form.querySelector(".form-captcha");
    const fallback = "contact@crazyentertainment.ch";
    let token = "";
    let captchaLoaded = false;

    const say = (message, isError = false) => {
      status.textContent = message;
      status.classList.toggle("error", isError);
    };
    const sayFailure = (message) => {
      status.classList.add("error");
      status.textContent = `${message} You can also email `;
      const link = document.createElement("a");
      link.href = `mailto:${fallback}`;
      link.textContent = fallback;
      status.append(link, ".");
    };

    // Turnstile is only fetched once someone starts typing
    const loadCaptcha = () => {
      const sitekey = form.dataset.sitekey;
      if (captchaLoaded || !sitekey) return;
      captchaLoaded = true;
      window.onTurnstileReady = () => {
        window.turnstile.render(captchaSlot, {
          sitekey,
          theme: "dark",
          callback: (value) => { token = value; },
          "expired-callback": () => { token = ""; },
          "error-callback": () => { token = ""; }
        });
      };
      const script = document.createElement("script");
      script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=onTurnstileReady";
      script.async = true;
      document.head.append(script);
    };
    form.addEventListener("focusin", loadCaptcha, { once: true });

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const data = Object.fromEntries(new FormData(form));
      const problems = [];
      form.querySelectorAll("[aria-invalid]").forEach((field) => field.removeAttribute("aria-invalid"));
      if (!data.name.trim()) problems.push("name");
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email.trim())) problems.push("email");
      if (data.message.trim().length < 10) problems.push("message");
      if (problems.length) {
        problems.forEach((name) => form.elements[name].setAttribute("aria-invalid", "true"));
        form.elements[problems[0]].focus();
        say("Please fill in your name, a valid email and a short message.", true);
        return;
      }
      if (form.dataset.sitekey && !token) { say("Please wait for the spam check to finish, then try again.", true); loadCaptcha(); return; }

      button.disabled = true;
      say("Sending…");
      try {
        const response = await fetch(form.dataset.endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...data, token })
        });
        if (!response.ok) throw new Error(String(response.status));
        form.classList.add("sent");
        say("Thanks, your message is on its way. We'll reply by email.");
      } catch {
        button.disabled = false;
        if (window.turnstile && captchaLoaded) { token = ""; window.turnstile.reset(); }
        sayFailure("Couldn't send your message right now.");
      }
    });
  }

  // reveal-pending is only added here, so without JS everything just shows
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) { entry.target.classList.remove("reveal-pending"); observer.unobserve(entry.target); }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -8% 0px" });
    document.querySelectorAll(".reveal").forEach((element) => {
      element.classList.add("reveal-pending");
      observer.observe(element);
    });
  }
})();
