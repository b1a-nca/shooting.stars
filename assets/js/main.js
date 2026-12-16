/* shooting stars — small bits of interactivity shared by every page */

(function () {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const root = document.documentElement;

  /* =========================================================
     1. English / Spanish
     Page text lives in the HTML twice:
        <span data-l="en">hello</span><span data-l="es">hola</span>
     CSS hides the language that isn't active. Text made by
     JavaScript (messages, counters) lives in STRINGS below.
     ========================================================= */
  const STRINGS = {
    en: {
      hearts: (n) => "you sent " + n + (n === 1 ? " heart ♡" : " hearts ♡"),
      sending: "sending your story…",
      posted: "★ your story is on the wall. thank you for sharing ★",
      private: "★ thank you. only the shooting stars team will read this one ★",
      held: "★ thank you for trusting us. we'll read it before it goes on the wall ★",
      "too-short": "tell us a little more (at least 20 characters) ♡",
      "too-long": "that's a long one! please keep it under 3000 characters.",
      "name-too-long": "please use a shorter name (40 characters max).",
      hurtful: "this is a kind space. please take out hurtful words before posting ♡",
      contact: "to keep everyone safe, please remove phone numbers, @usernames, emails and links.",
      "slow-down": "you just shared a story. please wait a minute before sending another one.",
      error: "something went wrong. please try again in a bit ♡",
      anonymous: "anonymous star",
      report: "report",
      reported: "thanks for telling us. we'll take a look ✦",
      empty: "no stories yet. yours could be the first ✦",
      preview: "preview mode: stories are only saved in this browser until the site is on Netlify.",
      videoSoon: "the documentary is coming soon ✦"
    },
    es: {
      hearts: (n) => "enviaste " + n + (n === 1 ? " corazón ♡" : " corazones ♡"),
      sending: "enviando tu historia…",
      posted: "★ tu historia ya está en el muro. gracias por compartirla ★",
      private: "★ gracias. solo el equipo de shooting stars leerá esta historia ★",
      held: "★ gracias por confiar en nosotros. la leeremos antes de publicarla ★",
      "too-short": "cuéntanos un poquito más (mínimo 20 caracteres) ♡",
      "too-long": "¡es muy larga! por favor usa menos de 3000 caracteres.",
      "name-too-long": "por favor usa un nombre más corto (máximo 40 caracteres).",
      hurtful: "este es un espacio amable. por favor quita las palabras hirientes antes de publicar ♡",
      contact: "para cuidarnos entre todos, quita números de teléfono, @usuarios, correos y links.",
      "slow-down": "acabas de compartir una historia. espera un minuto antes de enviar otra.",
      error: "algo salió mal. inténtalo de nuevo en un ratito ♡",
      anonymous: "estrella anónima",
      report: "reportar",
      reported: "gracias por avisarnos. lo vamos a revisar ✦",
      empty: "todavía no hay historias. la tuya puede ser la primera ✦",
      preview: "modo vista previa: las historias solo se guardan en este navegador hasta que la web esté en Netlify.",
      videoSoon: "el documental llega pronto ✦"
    }
  };

  const lang = () => (root.lang === "es" ? "es" : "en");
  const t = (key, ...args) => {
    const v = STRINGS[lang()][key];
    return typeof v === "function" ? v(...args) : v || key;
  };

  function setLang(next, save) {
    root.lang = next;
    if (save) { try { localStorage.setItem("ss-lang", next); } catch (e) {} }

    // swap attributes like placeholder / aria-label / alt
    document.querySelectorAll("[data-i18n-attrs]").forEach((el) => {
      el.dataset.i18nAttrs.split(" ").forEach((attr) => {
        const v = el.getAttribute("data-" + next + "-" + attr);
        if (v !== null) el.setAttribute(attr, v);
      });
    });
    const title = root.getAttribute("data-title-" + next);
    if (title) document.title = title;

    document.querySelectorAll("[data-set-lang]").forEach((b) => {
      b.setAttribute("aria-pressed", String(b.dataset.setLang === next));
    });
    document.dispatchEvent(new CustomEvent("ss:lang", { detail: next }));
  }

  document.querySelectorAll("[data-set-lang]").forEach((b) => {
    b.addEventListener("click", () => setLang(b.dataset.setLang, true));
  });
  setLang(lang(), false);

  window.SS = { t, lang };

  /* =========================================================
     2. twinkling sky
     ========================================================= */
  const sky = document.createElement("div");
  sky.className = "sky";
  sky.setAttribute("aria-hidden", "true");
  const count = window.innerWidth < 700 ? 14 : 28;
  for (let i = 0; i < count; i++) {
    const s = document.createElement("span");
    s.style.left = Math.random() * 100 + "%";
    s.style.top = Math.random() * 100 + "%";
    s.style.setProperty("--s", 8 + Math.random() * 18 + "px");
    s.style.setProperty("--d", 3 + Math.random() * 4 + "s");
    s.style.setProperty("--delay", -Math.random() * 6 + "s");
    sky.appendChild(s);
  }
  document.body.prepend(sky);

  /* =========================================================
     3. "luv this page" burst
     ========================================================= */
  const luv = document.querySelector("[data-luv]");
  if (luv) {
    const counter = document.querySelector("[data-luv-count]");
    let luvs = 0;
    try { luvs = Number(localStorage.getItem("ss-luvs")) || 0; } catch (e) {}
    const showCount = () => { if (counter && luvs > 0) counter.textContent = t("hearts", luvs); };
    showCount();
    document.addEventListener("ss:lang", showCount);

    luv.addEventListener("click", () => {
      luvs += 1;
      try { localStorage.setItem("ss-luvs", luvs); } catch (e) {}
      showCount();
      if (reduceMotion) return;

      const rect = luv.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const pieces = [
        { ch: "♡", c: "#ff9edb" }, { ch: "♡", c: "#ffc97a" }, { ch: "♡", c: "#ff9edb" },
        { ch: "★", c: "#fffada" }, { ch: "★", c: "#c7aeff" }, { ch: "✦", c: "#fffada" },
        { ch: "★", c: "#fffada" }, { ch: "✦", c: "#c7aeff" }, { ch: "♡", c: "#ffc97a" }
      ];
      pieces.forEach((p) => {
        const el = document.createElement("span");
        el.className = "burst";
        el.textContent = p.ch;
        el.setAttribute("aria-hidden", "true");
        const angle = Math.random() * Math.PI * 2;
        const dist = 50 + Math.random() * 70;
        el.style.left = cx + "px";
        el.style.top = cy + "px";
        el.style.setProperty("--x", Math.cos(angle) * dist + "px");
        el.style.setProperty("--y", Math.sin(angle) * dist - 30 + "px");
        el.style.setProperty("--r", (Math.random() * 80 - 40) + "deg");
        el.style.setProperty("--size", 14 + Math.random() * 14 + "px");
        el.style.setProperty("--c", p.c);
        document.body.appendChild(el);
        el.addEventListener("animationend", () => el.remove());
      });
    });
  }

  /* =========================================================
     4. support page tabs
     ========================================================= */
  const tablist = document.querySelector('[role="tablist"]');
  if (tablist) {
    const tabs = [...tablist.querySelectorAll('[role="tab"]')];
    const select = (tab, updateHash) => {
      tabs.forEach((tb) => {
        const on = tb === tab;
        tb.setAttribute("aria-selected", on);
        tb.tabIndex = on ? 0 : -1;
        document.getElementById(tb.getAttribute("aria-controls")).hidden = !on;
      });
      if (updateHash) history.replaceState(null, "", "#" + tab.id.replace("tab-", ""));
    };
    tabs.forEach((tab, i) => {
      tab.addEventListener("click", () => select(tab, true));
      tab.addEventListener("keydown", (e) => {
        const dir = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
        if (!dir) return;
        e.preventDefault();
        const next = tabs[(i + dir + tabs.length) % tabs.length];
        next.focus();
        select(next, true);
      });
    });
    document.querySelectorAll("[data-open-tab]").forEach((a) => {
      a.addEventListener("click", (e) => {
        e.preventDefault();
        select(document.getElementById("tab-" + a.dataset.openTab), true);
      });
    });
    const fromHash = document.getElementById("tab-" + location.hash.slice(1));
    if (fromHash) select(fromHash, false);
  }

  /* =========================================================
     5. documentary player
     Fill in ONE of: data-drive-id (Google Drive), data-youtube-id,
     or data-video-src (a file, e.g. "assets/video/doc.mp4").
     The video only loads when someone presses play.
     ========================================================= */
  document.querySelectorAll("[data-video]").forEach((box) => {
    const btn = box.querySelector("button");
    btn.addEventListener("click", () => {
      const drive = (box.dataset.driveId || "").trim();
      const yt = (box.dataset.youtubeId || "").trim();
      const src = (box.dataset.videoSrc || "").trim();
      if (!drive && !yt && !src) {
        box.querySelector("[data-video-note]").textContent = t("videoSoon");
        return;
      }
      let player;
      if (drive) {
        player = document.createElement("iframe");
        player.src = "https://drive.google.com/file/d/" + encodeURIComponent(drive) + "/preview";
        player.allow = "autoplay; fullscreen";
        player.allowFullscreen = true;
        player.title = lang() === "es" ? "Boleto de ida, documental" : "One way ticket, documentary";
      } else if (yt) {
        player = document.createElement("iframe");
        const params = new URLSearchParams({
          autoplay: "1",
          rel: "0",
          cc_load_policy: "1",
          cc_lang_pref: lang(),
          hl: lang(),
          enablejsapi: "1"
        });
        if (location.protocol === "http:" || location.protocol === "https:") {
          params.set("origin", location.origin);
        }
        player.src = "https://www.youtube.com/embed/" + encodeURIComponent(yt) + "?" + params.toString();
        player.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
        player.allowFullscreen = true;
        player.referrerPolicy = "strict-origin-when-cross-origin";
        player.title = lang() === "es" ? "Boleto de ida, documental" : "One way ticket, documentary";
      } else {
        player = document.createElement("video");
        player.src = src;
        player.controls = true;
        player.autoplay = true;
        player.playsInline = true;
      }
      box.replaceChildren(player);
    });
  });

  /* =========================================================
     6. footer year
     ========================================================= */
  document.querySelectorAll("[data-year]").forEach((el) => {
    el.textContent = new Date().getFullYear();
  });
})();
