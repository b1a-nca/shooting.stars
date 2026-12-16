/* =========================================================
   shooting stars: story wall backend (Netlify Function)

   Routes
     GET  /api/stories           → public stories (newest first)
     POST /api/stories           → share a story
     POST /api/stories/report    → report a story (hides it until you check)
     GET  /api/stories/admin     → everything, for admin.html   (needs ADMIN_KEY)
     POST /api/stories/admin     → approve / hide / restore / delete (needs ADMIN_KEY)

   Set ADMIN_KEY in Netlify → Site configuration → Environment variables.
   ========================================================= */
import { getStore } from "@netlify/blobs";
import { createHash, randomUUID } from "node:crypto";
import "../../assets/js/moderation.js";

const { checkStory, LIMITS } = globalThis.ShootingStarsModeration;

const WALL = "wall";          // public stories
const QUEUE = "queue";        // waiting for you to read (heavy topics, private, reported)
const MAX_WALL = 300;
const SECONDS_BETWEEN_POSTS = 60;

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store" }
  });

const store = () => getStore({ name: "stories", consistency: "strong" });

/* read-modify-write that is safe if two people post at the same moment */
async function update(key, change) {
  const s = store();
  for (let i = 0; i < 6; i++) {
    const current = await s.getWithMetadata(key, { type: "json" });
    const next = change(current ? current.data : []);
    const res = current
      ? await s.setJSON(key, next, { onlyIfMatch: current.etag })
      : await s.setJSON(key, next, { onlyIfNew: true });
    if (res && res.modified !== false) return next;
  }
  throw new Error("busy");
}

const read = async (key) => (await store().get(key, { type: "json" })) || [];

const clean = (s, max) => String(s || "").replace(/[\u0000-\u0008\u000B-\u001F]/g, "").trim().slice(0, max);

const publicView = (st) => ({ id: st.id, name: st.name, story: st.story, created: st.created });

function isAdmin(req) {
  const key = process.env.ADMIN_KEY;
  return Boolean(key) && req.headers.get("x-admin-key") === key;
}

async function tooSoon(ip) {
  if (!ip) return false;
  const s = store();
  const key = "rl/" + createHash("sha256").update(ip).digest("hex").slice(0, 24);
  const last = Number(await s.get(key)) || 0;
  const now = Date.now();
  if (now - last < SECONDS_BETWEEN_POSTS * 1000) return true;
  await s.set(key, String(now));
  return false;
}

export default async (req, context) => {
  const path = new URL(req.url).pathname.replace(/\/+$/, "");

  try {
    /* ---------- public list ---------- */
    if (req.method === "GET" && path === "/api/stories") {
      const wall = await read(WALL);
      return json({ stories: wall.filter((s) => !s.hidden).slice(0, 60).map(publicView) });
    }

    /* ---------- share a story ---------- */
    if (req.method === "POST" && path === "/api/stories") {
      const body = await req.json().catch(() => ({}));
      if (body.website) return json({ status: "posted" });          // honeypot: bots fill this

      const name = clean(body.name, LIMITS.maxName);
      const story = clean(body.story, LIMITS.maxStory + 1);
      const result = checkStory(story, name);

      if (result.level === "crisis" && !body.safeNow) return json({ status: "crisis" });
      if (result.level === "edit") return json({ status: "edit", reasons: result.reasons }, 422);

      if (await tooSoon(context.ip)) return json({ status: "slow-down" }, 429);

      const entry = {
        id: randomUUID(),
        name,
        story,
        created: new Date().toISOString(),
        lang: body.lang === "es" ? "es" : "en"
      };

      // heavy topics, or "I'm safe, this is about the past" → you read it first
      if (result.level === "crisis" || result.level === "concern") {
        await update(QUEUE, (q) => [{ ...entry, why: "heavy-topic" }, ...q]);
        return json({ status: "support" });
      }
      // didn't tick "okay to share publicly" → only you see it
      if (!body.share) {
        await update(QUEUE, (q) => [{ ...entry, why: "private" }, ...q]);
        return json({ status: "private" });
      }

      await update(WALL, (w) => [{ ...entry, reports: 0, hidden: false }, ...w].slice(0, MAX_WALL));
      return json({ status: "posted", story: publicView(entry) });
    }

    /* ---------- report ---------- */
    if (req.method === "POST" && path === "/api/stories/report") {
      const { id } = await req.json().catch(() => ({}));
      let found = null;
      await update(WALL, (w) =>
        w.map((s) => {
          if (s.id !== id) return s;
          found = s;
          return { ...s, reports: (s.reports || 0) + 1, hidden: true };
        }));
      if (found) await update(QUEUE, (q) =>
        q.some((s) => s.id === id) ? q : [{ ...found, why: "reported" }, ...q]);
      return json({ status: "reported" });
    }

    /* ---------- admin ---------- */
    if (path === "/api/stories/admin") {
      if (!isAdmin(req)) return json({ error: "wrong key" }, 401);

      if (req.method === "GET") {
        return json({ wall: await read(WALL), queue: await read(QUEUE) });
      }

      const { action, id } = await req.json().catch(() => ({}));
      const queue = await read(QUEUE);
      const fromQueue = queue.find((s) => s.id === id);

      if (action === "approve") {
        if (fromQueue) {
          const { why, ...rest } = fromQueue;
          await update(WALL, (w) => [{ ...rest, reports: 0, hidden: false },
            ...w.filter((s) => s.id !== id)]);
        } else {
          await update(WALL, (w) => w.map((s) => (s.id === id ? { ...s, hidden: false } : s)));
        }
        await update(QUEUE, (q) => q.filter((s) => s.id !== id));
      } else if (action === "hide") {
        await update(WALL, (w) => w.map((s) => (s.id === id ? { ...s, hidden: true } : s)));
      } else if (action === "delete") {
        await update(WALL, (w) => w.filter((s) => s.id !== id));
        await update(QUEUE, (q) => q.filter((s) => s.id !== id));
      } else {
        return json({ error: "unknown action" }, 400);
      }
      return json({ ok: true });
    }

    return json({ error: "not found" }, 404);
  } catch (err) {
    console.error(err);
    return json({ error: "server" }, 500);
  }
};

export const config = { path: ["/api/stories", "/api/stories/*"] };
