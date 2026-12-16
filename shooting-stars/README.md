# shooting stars ★

A bilingual (English / Spanish) support website for migrant teens.

## What's in here

```
index.html               home
my-story.html            your story + "share your story" form + story wall
support.html             helplines / websites / talk to us + support articles
self-care.html           ┐
healing.html             │ topic pages: each one lists its articles as cards
awareness.html           ┘
article-template.html    copy this to write a new article
one-way-ticket.html      your documentary (boarding-pass player)
admin.html               your private page to read + moderate stories

assets/css/style.css     every style for every page
assets/js/main.js        language switch, twinkles, "luv this page", tabs, video player
assets/js/moderation.js  the story safety filter (word lists live here)
assets/js/stories.js     the story form + wall
assets/fonts/            Dreamer, KiwiSoda, Beadwork, Coolvetica
assets/img/              banner, cloud, stars, starfield

netlify/functions/stories.mjs   the tiny server that saves stories
netlify.toml, package.json      Netlify settings
```

---

## English / Spanish

Every piece of text is written twice, side by side:

```html
<span data-l="en">support</span><span data-l="es">apoyo</span>
```

Whichever language is chosen, the other one is hidden. The site remembers the choice, and the first time someone visits it uses their phone or browser language.

- **To change text:** edit both versions next to each other.
- **Placeholders** (the grey hint text inside boxes) use `data-en-placeholder` and `data-es-placeholder`.
- **Messages made by JavaScript** ("your story is on the wall", etc.) are in `STRINGS` at the top of `assets/js/main.js`.
- **Fonts and accents:** Beadwork (the cursive) has no accents or ñ, so keep cursive taglines accent-free. Dreamer (the big titles) has no ¿ or ¡.

---

## Your documentary

Open `one-way-ticket.html` and find the `data-video` box. Fill in **one** of these:

- **Google Drive (what it uses now):** the id from the share link (`drive.google.com/file/d/`**`ID`**`/view`) in `data-drive-id="..."`. The file must be shared as "Anyone with the link → **Viewer**".
- **YouTube:** put the video id (the part after `watch?v=`) in `data-youtube-id="..."`. It can be an *unlisted* video. If you upload English and Spanish subtitles on YouTube, the player opens with subtitles in whichever language the visitor picked.
- **Video file:** put it in `assets/video/` and write the path in `data-video-src="assets/video/your-file.mp4"`. Files bigger than ~100 MB are better on YouTube.

The video only loads when someone presses play, so the page stays fast. Fill in the boarding pass (name, from, to), the "about" text and the chapters.

---

## Writing articles

1. Copy `article-template.html` and rename it, e.g. `healing-missing-home.html`.
2. Change the title, the section headings (both the `<h2 id="...">` and the matching link at the top), and the text, in both languages.
3. Change the `← back` link and `topbar("...")` highlight if it belongs to another topic.
4. On the topic page, turn that article's card into a link: change `<div class="card">` to `<a class="card" href="your-file.html">`, and the "coming soon" tag to "read ✦" (copy the first self-care card).

---

## The story wall + safety filter

**What happens when someone presses submit:**

| what the filter finds | what happens |
|---|---|
| **danger signs** (wanting to die, hurting themselves, being hurt at home…) | **Not posted.** A gentle pop-up with helplines and the emergency-number reminder. Their text stays in the box. If they press *"I'm safe, this is about the past"*, the story goes to you to read first. |
| **heavy topics** (suicide mentioned in the past, abuse, eating disorders…) | **Held for you to read.** They see a thank-you and a button to the support page. |
| **hurtful words / slurs / xenophobia** | **Not posted.** They're asked to edit. |
| **contact info** (phone, @username, email, links, "add me") | **Not posted.** They're asked to remove it. This protects teens from strangers. |
| **"post on the wall" not ticked** | Only you see it. |
| **everything else** | **Posted instantly** ✦ |

Anyone can press **report** on a story. It disappears right away and goes into your admin page, where you decide.

**Word lists** are at the top of `assets/js/moderation.js`, in English and Spanish. Add words any time; the browser and the server both use the same file.

> ⚠️ **About the filter, honestly:** a word list will never catch everything. People misspell, use slang, or write in ways no list predicts, and sometimes it will block a story that was fine. That's why the wall also has the report button and your admin page. **Check your admin page often**, especially in the first weeks. Stories with heavy topics wait there for you. Your site isn't a crisis service, and the pop-ups say so.

---

## Putting it online

Instant posting needs a small server, and Netlify only runs it if the site comes from GitHub (drag-and-drop **won't** run it).

1. **GitHub:** create a free account, then a new repository (it can be private). Upload everything in this folder (drag the files into "Add file → Upload files").
2. **Netlify:** sign in with GitHub → *Add new site → Import an existing project → GitHub* → choose the repository. Leave the build settings empty (the `netlify.toml` file already has them) → **Deploy**.
3. **Admin key:** in Netlify go to *Site configuration → Environment variables → Add a variable*. Name it `ADMIN_KEY` and make the value a long password only you know. Then *Deploys → Trigger deploy*.
4. Visit `your-site.netlify.app/admin.html`, type your key, and you'll see the stories.

From then on, every time you change a file on GitHub, Netlify updates the site by itself.

**Before the site was online** (the preview link or opening the files locally), the wall runs in *preview mode*: stories only save in your own browser.

---

## Before going public

- Fill in everything with a dashed orange outline (helplines for your country, websites, contact email, articles, documentary details).
- Check that each font's license allows website use.
- Post a test story of each kind (normal, hurtful, heavy) to see the filter working on the live site.
