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
- Check that each font's license allows website use.
- Post a test story of each kind (normal, hurtful, heavy) to see the filter working on the live site.
