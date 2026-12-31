// Pure logic for the site: progress, schedule, quizzes. No DOM; tested by tools/test_logic.js.
(function (g) {
  const REVIEW = [1, 3, 7];          // days to the next review after each sound recitation
  const FIRM_AFTER = 2;              // sound reviews after memorising -> "ثابت"
  const STAGES = ["اقرأ", "افهم", "احفظ"];   // احفظ holds practice, recitation and review (merged 31 Dec 2026)
  const LAST = STAGES.length - 1;

  const pad = (x) => String(x).padStart(2, "0");
  const today = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parse = (iso) => { const [y, m, d] = iso.split("-").map(Number); return new Date(y, m - 1, d); };
  const addDays = (iso, k) => { const d = parse(iso); d.setDate(d.getDate() + k); return today(d); };
  const daysBetween = (a, b) => Math.round((parse(b) - parse(a)) / 864e5);

  const LEVELS = [10, 30, 50];       // the competition's levels: the first 10, 30 or 50 hadith
  const newState = () => ({ v: 1, level: null, h: {}, notes: {}, days: [], daily: null });
  const rec = (st, n) => (st.h[n] ||= { stage: 0, mem: null, next: null, ok: 0 });

  // none | started | mem | firm
  function status(st, n) {
    const r = st.h[n];
    if (!r) return "none";
    if (r.mem) return r.ok >= FIRM_AFTER ? "firm" : "mem";
    return r.stage > 0 ? "started" : "none";
  }

  function touch(st, day) {
    if (!st.days.includes(day)) st.days.push(day);
    st.days = st.days.sort().slice(-90);
  }

  function streak(st, day) {
    const set = new Set(st.days);
    let d = set.has(day) ? day : addDays(day, -1), k = 0;
    while (set.has(d)) { k++; d = addDays(d, -1); }
    return k;
  }

  function setStage(st, n, stage, day) {
    const r = rec(st, n);
    r.stage = Math.max(Math.min(r.stage, LAST), Math.min(stage, LAST));
    touch(st, day);
  }

  // A recitation without looking: the first sound one memorises; later ones, when due, firm it up.
  function recite(st, n, ok, day) {
    const r = rec(st, n);
    touch(st, day);
    if (!r.mem) {
      if (!ok) { r.stage = LAST; return "practise"; }
      r.mem = day; r.ok = 0; r.stage = LAST; r.next = addDays(day, REVIEW[0]);
      return "memorised";
    }
    if (!ok) { r.ok = Math.max(0, r.ok - 1); r.next = addDays(day, 1); return "again"; }
    if (r.next && r.next > day) return "early";       // not due yet: counts as practice only
    r.ok += 1;
    r.next = addDays(day, REVIEW[Math.min(r.ok, REVIEW.length - 1)]);
    return r.ok >= FIRM_AFTER ? "firm" : "reviewed";
  }

  const count = (st, total, f) => { let k = 0; for (let n = 1; n <= total; n++) if (f(status(st, n))) k++; return k; };
  const memCount = (st, total = 50) => count(st, total, (s) => s === "mem" || s === "firm");
  const firmCount = (st, total = 50) => count(st, total, (s) => s === "firm");

  function due(st, day, total = 50) {
    const out = [];
    for (let n = 1; n <= total; n++) { const r = st.h[n]; if (r && r.mem && r.next && r.next <= day) out.push(n); }
    return out;
  }

  // Word hiding for practice. Level 0 shows all; 1 hides one word in three, 2 every other word, 3 two words in three
  // (the three choices; never down to letters); 4 hides all. Words of the narrator line (before `from`) always show.
  function mask(nWords, level, from) {
    const out = [];
    for (let i = 0; i < nWords; i++) {
      const k = i - from;
      if (k < 0 || level === 0) out.push("show");
      else if (level === 1) out.push(k % 3 === 2 ? "hide" : "show");
      else if (level === 2) out.push(k % 2 === 1 ? "hide" : "show");
      else if (level === 3) out.push(k % 3 === 0 ? "show" : "hide");
      else out.push("hide");
    }
    return out;
  }

  const MARKS = /[\u064B-\u0652\u0670\u0640\u200c\u200d«»:،؛.!؟"()\-]/g;
  const plain = (w) => w.replace(MARKS, "");
  // Split a word into its first letter (with its marks) and the rest.
  function firstLetter(w) {
    const m = w.match(/^([^\u0621-\u064A]*[\u0621-\u064A][\u064B-\u0652\u0670]*)(.*)$/);
    return m ? [m[1], m[2]] : [w, ""];
  }

  const norm = (w) => plain(w).replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/ؤ/g, "و").replace(/ئ/g, "ي").replace(/ء/g, "");
  function lev(a, b) {
    const d = Array.from({ length: b.length + 1 }, (_, j) => j);
    for (let i = 1; i <= a.length; i++) {
      let prev = d[0]; d[0] = i;
      for (let j = 1; j <= b.length; j++) { const t = d[j]; d[j] = Math.min(d[j] + 1, d[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1)); prev = t; }
    }
    return d[b.length];
  }
  function near(a, b) {
    if (a === b) return true;
    if (!a || !b) return false;
    if (a.length >= 2 && b.length >= 2 && (a === "و" + b || b === "و" + a || a === "ف" + b || b === "ف" + a)) return true;   // a dropped or added و / ف
    const L = Math.max(a.length, b.length);
    if (L < 4) return false;
    const k = Math.min(lev(a, b), lev(sound(a), sound(b)));
    return k <= 1 || (L >= 7 && k <= 2);
  }
  // letters a speech service often swaps in classical Arabic (ث/س/ص, ذ/ز/ظ/ض, ط/ت)
  const sound = (w) => w.replace(/[ثص]/g, "س").replace(/[ذظض]/g, "ز").replace(/ط/g, "ت");
  const heardWords = (t) => String(t).replace(/ﷺ/g, " صلى الله عليه وسلم ").split(/\s+/).map(norm).filter(Boolean);

  // Following a recitation (like Tarteel): match what the speech service heard against the known text, word by word.
  // The latest attempt at each word decides its state: said -> "ok"; skipped -> "miss"; said right after being missed
  // (or on a later pass) -> "fixed" (forgiven, kept marked for review). The reciter may repeat the hadith or go back to
  // an earlier phrase: the follower jumps back when three (or two) heard words in a row match an earlier place. After a
  // skipped phrase it finds its place ahead the same way. Heard words that match nothing are ignored.
  function follow(expected, heard, look = 4, far = 16) {
    const E = expected.map(norm), R = heardWords(heard), st = E.map(() => "wait");
    let p = 0, passes = 1, reached = false, front = 0;   // front: the furthest place reached so far
    const skipMarks = () => { while (p < E.length && !E[p]) st[p++] = "ok"; };   // punctuation-only tokens
    const said = (k) => { st[k] = st[k] === "miss" || st[k] === "fixed" ? "fixed" : "ok"; };
    const runAt = (i, j, max) => { let m = 0; while (m < max && i + m < R.length && j + m < E.length && E[j + m] && near(R[i + m], E[j + m])) m++; return m; };
    skipMarks();
    for (let i = 0; i < R.length; i++) {
      if (p >= E.length) reached = true;
      const r = R[i];
      let hit = -1, span = 1;
      for (let k = 0; k <= look && p + k < E.length; k++) {
        if (E[p + k] && near(r, E[p + k])) { hit = p + k; break; }
        if (p + k + 1 < E.length && r === E[p + k] + E[p + k + 1]) { hit = p + k; span = 2; break; }   // two words heard as one
      }
      if (hit < 0 && p < E.length && i + 1 < R.length && near(r + R[i + 1], E[p])) { said(p++); i++; skipMarks(); continue; }   // one word heard as two
      if (hit < 0) {   // a word just missed, said now
        const back = [p - 1, p - 2, p - 3].find((k) => k >= 0 && st[k] === "miss" && near(r, E[k]));
        if (back !== undefined) { st[back] = "fixed"; continue; }
      }
      if (hit < 0 && i + 1 < R.length) {   // ahead: after a skipped phrase, or resuming where an earlier pass stopped
        const reach = Math.max(far, front - p + look);
        for (let k = look + 1; k <= reach && p + k + 1 < E.length; k++) if (E[p + k] && runAt(i, p + k, 2) === 2) { hit = p + k; break; }
      }
      if (hit < 0 && i + 1 < R.length) {   // back: the reciter repeats from an earlier place
        let bestJ = -1, bestLen = 1;
        for (let j = 0; j < Math.min(p, E.length); j++) { const m = runAt(i, j, 4); if (m >= 2 && m >= bestLen) { bestLen = m; bestJ = j; } }
        if (bestJ >= 0) { p = bestJ; passes++; hit = bestJ; }
      }
      if (hit < 0) continue;
      // Words jumped over: new ground becomes "miss"; ground covered in an earlier pass keeps its state (a reciter who
      // goes back and then resumes where he stopped made no mistake there).
      for (let k = p; k < hit; k++) if (k >= front || st[k] === "wait") st[k] = E[k] ? "miss" : "ok";
      for (let k = hit; k < hit + span; k++) said(k);
      p = hit + span; skipMarks();
      front = Math.max(front, p);
    }
    if (p >= E.length) reached = true;
    const n = (x) => st.filter((y) => y === x).length;
    return { st, pos: p, done: reached, ok: n("ok") + n("fixed"), miss: n("miss"), fixed: n("fixed"), passes };
  }
  // Of the speech service's alternatives for one phrase, the one that follows the text best.
  function best(expected, before, alts) {
    let top = alts[0] || "", score = -Infinity;
    for (const a of alts) { const f = follow(expected, before + " " + a), sc = 2 * f.ok - f.miss; if (sc > score) { score = sc; top = a; } }
    return top;
  }

  // Seeded random, so the daily challenge stays the same all day.
  function rng(seedText) {
    let h = 2166136261;
    for (const c of seedText) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
    return () => { h += 0x6D2B79F5; let t = h; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  const pick = (r, arr) => arr[Math.floor(r() * arr.length)];
  function shuffle(r, arr) { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

  const COMMON = new Set(["صلى", "الله", "عليه", "وسلم", "رسول", "النبي", "قال", "عن", "رضي", "عنه", "عنهما", "يقول", "اللهم"]);
  const bodyWords = (h) => h.text.slice(h.intro.length).trim().split(/\s+/);

  // Quiz question for hadith h of the given type; H is the whole collection (for distractors).
  function question(type, h, H, r) {
    const others = H.filter((x) => x.n !== h.n);
    if (type === "num") return { type, n: h.n };
    if (type === "open") return { type, n: h.n, opts: shuffle(r, [h.n, ...shuffle(r, others).slice(0, 3).map((x) => x.n)]) };
    if (type === "who") {
      const names = [...new Set(others.map((x) => x.who).filter((w) => w !== h.who))];
      return { type, n: h.n, opts: shuffle(r, [h.who, ...shuffle(r, names).slice(0, 3)]) };
    }
    if (type === "order") {
      const all = bodyWords(h), q0 = all.findIndex((x) => x.includes("«"));
      const at = q0 >= 0 && all.length - q0 >= 8 ? q0 : 0;   // start at the Prophet's words when enough follow
      const w = all.slice(at, at + 16), size = Math.ceil(w.length / 4), parts = [];
      for (let i = 0; i < w.length; i += size) parts.push(w.slice(i, i + size).join(" "));
      let order = shuffle(r, parts.map((_, i) => i));
      if (order.every((v, i) => v === i)) order = order.reverse();
      return { type, n: h.n, parts, order };
    }
    if (type === "fill") {
      const w = bodyWords(h);
      const cand = w.map((x, i) => [plain(x), i]).filter(([p]) => p.length >= 4 && !COMMON.has(p));
      const [ans, idx] = cand.length ? pick(r, cand) : [plain(w[0]), 0];
      const pool = [...new Set(others.flatMap((x) => bodyWords(x).map(plain)))]
        .filter((p) => p !== ans && Math.abs(p.length - ans.length) <= 1 && !COMMON.has(p));
      const from = Math.max(0, idx - 5);
      return { type, n: h.n, from, to: Math.min(w.length, idx + 5), idx, ans, opts: shuffle(r, [ans, ...shuffle(r, pool).slice(0, 3)]) };
    }
    if (type === "reflect") return { type, n: h.n, hint: h.hints.length ? pick(r, h.hints) : "" };
    throw new Error("unknown question type " + type);
  }

  // Five mixed questions from what the person has reached (memorised first), fixed for the day.
  // H is the person's level (the first 10, 30 or 50 hadith).
  function daily(st, H, day) {
    const r = rng("daily-" + day + "-" + H.length);
    const mem = H.filter((h) => ["mem", "firm"].includes(status(st, h.n)));
    const seen = H.filter((h) => status(st, h.n) !== "none");
    const pool = mem.length >= 3 ? mem : seen.length >= 3 ? seen : H.slice(0, 3);
    const types = ["num", "open", "who", "fill", "order"];
    return { day, level: H.length, i: 0, score: 0, qs: types.map((t) => question(t, pick(r, pool), H, r)) };
  }

  // Export and import: a plain base64 of the state, checked before use.
  const encode = (st) => btoaU(JSON.stringify(st));
  function decode(code) {
    let st;
    try { st = JSON.parse(atobU(String(code).trim())); } catch (e) { return null; }
    if (!st || typeof st !== "object" || st.v !== 1 || typeof st.h !== "object" || !Array.isArray(st.days)) return null;
    for (const [n, r] of Object.entries(st.h)) {
      if (!(+n >= 1 && +n <= 50) || typeof r !== "object" || !(r.stage >= 0 && r.stage <= 4)) return null;
      r.stage = Math.min(r.stage, LAST);   // codes from the five-stage version
    }
    if (st.level == null) st.level = null; else if (!LEVELS.includes(st.level)) return null;
    st.notes = typeof st.notes === "object" && st.notes ? st.notes : {};
    st.daily = null;
    return st;
  }
  function btoaU(s) { return typeof Buffer !== "undefined" ? Buffer.from(s, "utf8").toString("base64") : btoa(unescape(encodeURIComponent(s))); }
  function atobU(s) { return typeof Buffer !== "undefined" ? Buffer.from(s, "base64").toString("utf8") : decodeURIComponent(escape(atob(s))); }

  // A sample state for the review screenshots (?demo): not saved.
  function demoState(day) {
    const st = newState();
    st.level = 30;
    for (let n = 1; n <= 17; n++) st.h[n] = { stage: 4, mem: addDays(day, -8 + Math.floor(n / 3)), next: addDays(day, n % 4), ok: n <= 9 ? 2 : 1 };
    st.h[18] = { stage: 2, mem: null, next: null, ok: 0 };
    st.h[11].next = day; st.h[14].next = day;
    for (let k = 0; k < 5; k++) st.days.push(addDays(day, -k));
    return st;
  }

  g.L = { REVIEW, STAGES, LAST, LEVELS, follow, best, norm, today, addDays, daysBetween, newState, status, touch, streak, setStage, recite, memCount,
          firmCount, due, mask, plain, firstLetter, rng, question, daily, encode, decode, demoState, bodyWords };
})(typeof window !== "undefined" ? window : globalThis);
