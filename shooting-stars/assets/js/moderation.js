/* =========================================================
   shooting stars: story safety filter (English + Spanish)

   The SAME file runs in two places:
     1. in the browser, so people get an answer instantly
     2. on the server (netlify/functions/stories.mjs), so nobody
        can skip it by sending stories straight to the server

   checkStory(text, name) returns { level, reasons }:
     "crisis"  → not posted. Show hotlines right away.
     "concern" → not posted publicly. Saved for you to read first;
                 the person is pointed to the support page.
     "edit"    → not posted. Ask them to change something
                 (insults, slurs, contact info, links…).
     "ok"      → safe to post.

   HOW TO EDIT THE LISTS
   - Write phrases in lowercase, without accents.
   - End a word with * to match anything that starts with it
     (e.g. "suicid*" matches suicide, suicidal, suicidio…).
   - Repeated letters, accents and l33t-speak are handled for you.
   A word filter will never catch everything, and it will
   sometimes flag stories that are fine. Read the README section
   "about the safety filter".
   ========================================================= */

(function (root) {
  "use strict";

  const LISTS = {
    /* Someone may be in danger right now → show hotlines. */
    crisis: [
      // English
      "kill myself", "killing myself", "end my life", "ending my life", "take my own life",
      "take my life", "want to die", "wanna die", "wish i was dead", "wish i were dead",
      "better off dead", "better off without me", "no reason to live", "nothing to live for",
      "dont want to live", "dont want to be alive", "dont want to be here anymore",
      "cant go on", "end it all", "suicide note", "going to kill myself",
      "hurt myself", "hurting myself", "cut myself", "cutting myself",
      "hits me", "beats me", "abusing me", "abuses me", "not safe at home",
      "afraid to go home", "scared to go home", "threatened to kill",
      // Spanish
      "matarme", "me quiero matar", "me voy a matar", "quitarme la vida", "suicidarme",
      "me voy a suicidar", "quiero morir*", "me quiero morir", "no quiero vivir",
      "no quiero seguir viviendo", "no quiero estar aqui", "mejor muert*",
      "mejor sin mi", "no tengo razon para vivir", "acabar con todo", "acabar con mi vida",
      "hacerme dano", "me hago dano", "cortarme", "me corto",
      "me pega", "me golpea", "me pegan", "me golpean", "abusa de mi", "abusan de mi",
      "no estoy segur* en casa", "miedo de volver a casa", "me amenaz*"
    ],

    /* Heavy topics → hold for you to read, point to support page. */
    concern: [
      "suicid*", "self harm", "selfharm", "autoles*", "overdos*", "sobredosis",
      "hopeless", "sin esperanza", "worthless", "no valgo nada", "hate myself", "me odio",
      "eating disorder", "trastorno alimentic*", "anorexi*", "bulimi*", "starving myself",
      "dejar de comer", "abuse*", "abused", "abuso", "abusaron", "abusado", "abusada",
      "assault*", "rape*", "violacion", "violaron", "acoso sexual"
    ],

    /* Hurtful or hateful words → ask them to edit. Add more as you need. */
    harmful: [
      // English
      "kill yourself", "kys", "go back to your country", "go back where you came from",
      "illegal alien*", "fuck*", "shit*", "bitch*", "whore*", "slut*", "retard*",
      "fag*", "nigg*", "idiot*", "stupid", "loser*", "you re ugly", "ur ugly",
      // Spanish
      "matate", "puta*", "puto*", "mierda*", "idiota*", "estupid*", "imbecil*",
      "pendej*", "cabron*", "huevon*", "cojud*", "conchatumare", "concha de tu madre",
      "maricon*", "veneco*", "vete a tu pais", "regresa a tu pais", "largate de mi pais"
    ],

    /* Ways to contact someone → ask them to remove (keeps everyone safe). */
    contact: [
      "add me", "dm me", "text me", "call me", "my insta", "my ig", "my snap",
      "my tiktok", "my discord", "my number", "my whatsapp",
      "agregame", "escribeme", "llamame", "mi insta", "mi ig", "mi snap", "mi tiktok",
      "mi discord", "mi numero", "mi whatsapp", "mi wsp", "hablame al"
    ]
  };

  const NEGATIONS = ["not", "dont", "never", "no", "nunca", "ya no", "didnt", "wont"];
  const LIMITS = { minStory: 20, maxStory: 3000, maxName: 40 };

  /* ---- text normalising ---- */
  const LEET = { "0": "o", "1": "i", "3": "e", "4": "a", "5": "s", "7": "t", "@": "a", "$": "s" };

  function normalize(text) {
    let s = String(text || "").toLowerCase();
    s = s.normalize("NFD").replace(/[̀-ͯ]/g, "");          // á → a, ñ → n
    s = s.replace(/[’'`´]/g, "");                                     // don't → dont
    s = s.replace(/(?<=[a-z])[013457@$]|[013457@$](?=[a-z])/g,        // l33t inside words
      (c) => LEET[c] || c);
    s = s.replace(/[^a-z\s]/g, " ");                                  // punctuation → space
    s = s.replace(/([a-z])\1+/g, "$1");                               // soooo → so
    s = s.replace(/\s+/g, " ").trim();
    return " " + s + " ";
  }

  function toRegex(phrase) {
    const parts = phrase.trim().split(/\s+/).map((w) => {
      const prefix = w.endsWith("*");
      return normalize(w.replace(/\*$/, "")).trim() + (prefix ? "[a-z]*" : "");
    });
    return new RegExp("(?<= )" + parts.join(" ") + "(?= )", "g");
  }

  const COMPILED = {};
  Object.keys(LISTS).forEach((k) => { COMPILED[k] = LISTS[k].map(toRegex); });

  function findMatches(norm, list) {
    const hits = [];
    list.forEach((re) => {
      re.lastIndex = 0;
      let m;
      while ((m = re.exec(norm))) hits.push({ index: m.index, text: m[0] });
    });
    return hits;
  }

  function isNegated(norm, index) {
    // only counts when the "no"/"don't" is right before the phrase
    // (optionally with "really" / "realmente" in between)
    const before = norm.slice(Math.max(0, index - 20), index);
    return NEGATIONS.some((n) =>
      new RegExp("(^| )" + n + " ((really|even|realmente|nunca) )?$").test(before));
  }

  /* ---- contact details & links (checked on the raw text) ---- */
  const RAW_CONTACT = [
    /[\w.+-]+@[\w-]+\.[\w.]+/,                         // email
    /https?:\/\/|www\./i,                               // link
    /\b[\w-]+\.(com|net|org|pe|io|ly|gg)\b/,            // bare domain (lowercase only, so "home.Me" is fine)
    /(\+?\d[\d\s\-().]{6,}\d)/,                         // phone number
    /(^|\s)@[a-z0-9_.]{3,}/i                            // @handle
  ];

  function checkStory(story, name) {
    const reasons = [];
    const text = String(story || "").trim();
    const who = String(name || "").trim();

    if (text.length < LIMITS.minStory) reasons.push("too-short");
    if (text.length > LIMITS.maxStory) reasons.push("too-long");
    if (who.length > LIMITS.maxName) reasons.push("name-too-long");

    const both = text + " \n " + who;
    const norm = normalize(both);
    const squashed = " " + norm.replace(/ /g, "") + " ";

    // crisis (negated phrases like "I don't want to die" drop to concern)
    let crisis = false;
    let concern = false;
    findMatches(norm, COMPILED.crisis).forEach((h) => {
      if (isNegated(norm, h.index)) concern = true; else crisis = true;
    });
    if (/suicid|autolesion|selfharm|killmyself|matarme|suicidarme/.test(squashed) && !crisis) {
      concern = true;
    }
    if (findMatches(norm, COMPILED.concern).length) concern = true;

    if (findMatches(norm, COMPILED.harmful).length) reasons.push("hurtful");
    if (findMatches(norm, COMPILED.contact).length || RAW_CONTACT.some((re) => re.test(both))) {
      reasons.push("contact");
    }

    if (crisis) return { level: "crisis", reasons };
    if (reasons.length) return { level: "edit", reasons };
    if (concern) return { level: "concern", reasons };
    return { level: "ok", reasons };
  }

  const api = { checkStory, normalize, LIMITS };
  root.ShootingStarsModeration = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
