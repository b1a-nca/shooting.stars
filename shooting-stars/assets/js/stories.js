/* shooting stars — "share your story" form + story wall
   Needs: moderation.js and main.js loaded first. */

(function () {
  const form = document.querySelector("[data-story-form]");
  const wall = document.querySelector("[data-wall]");
  if (!form || !wall) return;

  const { t, lang } = window.SS;
  const { checkStory } = window.ShootingStarsModeration;
  const status = form.querySelector("[data-status]");
  const crisisDialog = document.getElementById("crisis-dialog");
  const supportDialog = document.getElementById("support-dialog");
  const previewNote = document.querySelector("[data-preview-note]");

  /* ---------- community testimony reactions ---------- */
  const REACTION_KEY = "ss-skittle-reactions";
  const testimonyCard = document.querySelector("[data-testimony-card]");
  let reactionState = { selected: [], counts: { relate: 0, understand: 0, support: 0 } };
  try {
    const saved = JSON.parse(localStorage.getItem(REACTION_KEY));
    if (saved && typeof saved === "object") {
      reactionState.selected = Array.isArray(saved.selected) ? saved.selected : [];
      reactionState.counts = { ...reactionState.counts, ...(saved.counts || {}) };
    }
  } catch (e) {}

  function saveReactionState() {
    try { localStorage.setItem(REACTION_KEY, JSON.stringify(reactionState)); } catch (e) {}
  }

  if (testimonyCard) {
    testimonyCard.querySelectorAll("[data-reaction]").forEach((button) => {
      const key = button.dataset.reaction;
      const count = button.querySelector("[data-reaction-count]");
      const selected = reactionState.selected.includes(key);
      button.setAttribute("aria-pressed", String(selected));
      if (count) count.textContent = String(reactionState.counts[key] || 0);

      button.addEventListener("click", () => {
        const isSelected = button.getAttribute("aria-pressed") === "true";
        const nextSelected = !isSelected;
        button.setAttribute("aria-pressed", String(nextSelected));

        reactionState.counts[key] = Math.max(0, (reactionState.counts[key] || 0) + (nextSelected ? 1 : -1));
        reactionState.selected = reactionState.selected.filter((item) => item !== key);
        if (nextSelected) reactionState.selected.push(key);
        if (count) count.textContent = String(reactionState.counts[key]);
        saveReactionState();
      });
    });
  }

  const creatorStory = document.querySelector(".creator-story");
  const collapseStory = document.querySelector("[data-collapse-story]");
  if (creatorStory && collapseStory) {
    collapseStory.addEventListener("click", () => {
      creatorStory.open = false;
      creatorStory.querySelector("summary")?.focus();
      creatorStory.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }

  let demo = false;              // true when there's no server (preview / opening the file)
  let stories = [];
  const DEMO_KEY = "ss-demo-wall";

  const say = (key) => { status.dataset.key = key; status.textContent = t(key); };
  document.addEventListener("ss:lang", () => {
    if (status.dataset.key) status.textContent = t(status.dataset.key);
    render();
  });

  /* ---------- dialogs ---------- */
  function open(d) { if (d.showModal) d.showModal(); else d.setAttribute("open", ""); }
  document.querySelectorAll("[data-close]").forEach((b) =>
    b.addEventListener("click", () => b.closest("dialog").close()));

  /* ---------- wall ---------- */
  function render() {
    wall.replaceChildren();
    const visible = stories.filter((s) => !s.hidden);
    if (!visible.length) {
      const p = document.createElement("p");
      p.className = "empty";
      p.textContent = t("empty");
      wall.append(p);
      return;
    }
    visible.forEach((s, i) => {
      const card = document.createElement("article");
      card.className = "wall-card" + (s.fresh ? " fresh" : "");
      card.style.setProperty("--tilt", ((i % 3) - 1) * 0.6 + "deg");

      const head = document.createElement("header");
      const who = document.createElement("strong");
      who.textContent = "★ " + (s.name || t("anonymous"));
      const when = document.createElement("time");
      when.dateTime = s.created;
      when.textContent = new Date(s.created).toLocaleDateString(lang() === "es" ? "es-PE" : "en-US",
        { day: "numeric", month: "short", year: "numeric" });
      head.append(who, when);

      const body = document.createElement("p");
      body.textContent = s.story;           // textContent = nobody can inject code

      const rep = document.createElement("button");
      rep.type = "button";
      rep.className = "report";
      rep.textContent = t("report");
      rep.addEventListener("click", () => report(s, card));

      card.append(head, body, rep);
      wall.append(card);
    });
  }

  async function load() {
    try {
      const res = await fetch("/api/stories", { headers: { accept: "application/json" } });
      if (!res.ok || !(res.headers.get("content-type") || "").includes("json")) throw new Error();
      stories = (await res.json()).stories || [];
    } catch (e) {
      demo = true;
      try { stories = JSON.parse(localStorage.getItem(DEMO_KEY)) || []; } catch (err) { stories = []; }
      if (previewNote) { previewNote.hidden = false; }
    }
    render();
  }

  function saveDemo() {
    try { localStorage.setItem(DEMO_KEY, JSON.stringify(stories.map(({ fresh, ...s }) => s))); } catch (e) {}
  }

  async function report(s, card) {
    card.classList.add("leaving");
    s.hidden = true;
    if (demo) saveDemo();
    else fetch("/api/stories/report", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id: s.id })
    }).catch(() => {});
    setTimeout(render, 300);
    say("reported");
  }

  /* ---------- sending ---------- */
  function payload(extra) {
    const fd = new FormData(form);
    return {
      name: (fd.get("name") || "").trim(),
      story: (fd.get("story") || "").trim(),
      share: fd.get("share") === "yes",
      website: fd.get("website") || "",
      lang: lang(),
      ...extra
    };
  }

  async function send(data) {
    say("sending");
    let result;

    if (demo) {
      const level = checkStory(data.story, data.name).level;
      if (level === "crisis" || level === "concern") result = { status: "support" };
      else if (!data.share) result = { status: "private" };
      else {
        const story = { id: String(Date.now()), name: data.name, story: data.story, created: new Date().toISOString() };
        stories.unshift(story);
        saveDemo();
        result = { status: "posted", story };
      }
    } else {
      try {
        const res = await fetch("/api/stories", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(data)
        });
        result = await res.json();
      } catch (e) {
        result = { status: "error" };
      }
    }

    switch (result.status) {
      case "posted":
        if (!demo && result.story) stories.unshift(result.story);
        stories.forEach((s) => (s.fresh = s === stories[0]));
        form.reset();
        say("posted");
        render();
        wall.firstElementChild?.scrollIntoView({ behavior: "smooth", block: "center" });
        break;
      case "private":
        form.reset();
        say("private");
        break;
      case "support":
        form.reset();
        say("held");
        open(supportDialog);
        break;
      case "crisis":
        status.textContent = "";
        open(crisisDialog);
        break;
      case "edit":
        say((result.reasons && result.reasons[0]) || "error");
        break;
      case "slow-down":
        say("slow-down");
        break;
      default:
        say("error");
    }
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const data = payload();
    const check = checkStory(data.story, data.name);

    if (check.level === "edit") { say(check.reasons[0]); return; }
    if (check.level === "crisis") { status.textContent = ""; open(crisisDialog); return; }
    send(data);
  });

  // "I'm safe, this is about something in the past" → held for the team to read
  document.querySelector("[data-safe-now]")?.addEventListener("click", () => {
    crisisDialog.close();
    send(payload({ safeNow: true }));
  });

  load();
})();
