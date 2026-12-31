// الأربعون النووية: screens and events. State lives in this browser only (localStorage).
(function () {
  const H = window.HADITH, C = window.COMP, S = window.SOURCE, KEY = "arbaeen-nawawi.v1";
  const DEMO = /[?&]demo\b/.test(location.search);   // sample progress for review screenshots, never saved
  const $app = document.getElementById("app"), $nav = document.getElementById("tabs");

  // ---------- state ----------
  function load() {
    if (DEMO) return L.demoState(L.today());
    try {
      const st = JSON.parse(localStorage.getItem(KEY));
      if (st && st.v === 1 && typeof st.h === "object" && Array.isArray(st.days)) {
        for (const r of Object.values(st.h)) r.stage = Math.min(r.stage || 0, L.LAST);   // saved by the five-stage version
        return st;
      }
    } catch (e) { /* unreadable: start fresh */ }
    return L.newState();
  }
  let st = load();
  const save = () => { if (!DEMO) localStorage.setItem(KEY, JSON.stringify(st)); };
  let ui = {};

  // ---------- helpers ----------
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const num = (x) => `<span class="num">${x}</span>`;
  const fmt = (iso) => new Intl.DateTimeFormat("ar-u-nu-latn", { weekday: "long", day: "numeric", month: "long" }).format(new Date(iso + "T12:00"));
  const waw = (cls, label) => `<svg class="waw ${cls}" viewBox="0 0 539 904" ${label ? `role="img" aria-label="${esc(label)}"` : 'aria-hidden="true"'}><use href="#waw"/></svg>`;
  const STATE_AR = { none: "لم يبدأ", started: "بدأه", mem: "محفوظ", firm: "ثابت" };
  const N = () => st.level || 50, mine = () => H.slice(0, N());          // the person's level: the first 10, 30 or 50
  const lvName = (n = N()) => (C.levels.find((l) => l.n === n) || {}).name || "";
  const LC = { 10: "#00AAA4", 30: "#3BB4E2", 50: "#6A32C3" };   // level colours from the brand book (teal, sky, violet)
  const many = (k) => (k <= 10 ? `${num(k)} أحاديث` : `${num(k)} حديثًا`);
  const nextN = () => { for (let n = 1; n <= N(); n++) if (!["mem", "firm"].includes(L.status(st, n))) return n; return null; };
  const wawCls = (n, withNext) => L.status(st, n) + (withNext && n === nextN() ? " next" : "");
  const top = () => `<div class="top"><a class="mark" href="#/"><img src="assets/icon-ink.png" alt="ومن أحياها"><span>الأربعون النووية</span></a><a class="about" href="#/about">عن البرنامج</a></div>`;
  const credit = (h) => `<p class="small credit">النص وتشكيله والشرح والفوائد من ${h ? `<a href="${esc(h.url)}" target="_blank" rel="noopener">` : `<a href="${esc(S.url)}" target="_blank" rel="noopener">`}${esc(S.name)} (${esc(S.site)})</a>، كما وردت فيها.</p>`;

  // ---------- level choice ----------
  function chooser() {
    return `${top()}<h1>اختر مستواك</h1><p class="sub">تحفظ أحاديث مستواك وحدها، ولك أن تغيّره متى شئت دون أن يضيع تقدمك.</p>
      <div style="margin-top:18px">${C.levels.map((l) => `<button class="lvlpick ${st.level === l.n ? "on" : ""}" data-act="setLevel" data-n="${l.n}">
        <span class="badge num" style="background:${LC[l.n]}">${l.n}</span><span class="grow"><b>${esc(l.name)}</b>
        <span class="d">${many(l.n)}: من الحديث ${num(1)} إلى ${num(l.n)}${l.n > 42 ? "، الأربعون النووية وزيادات ابن رجب" : ""}</span>
        <span class="small">حفظت منها ${num(L.memCount(st, l.n))}</span></span></button>`).join("")}</div>${credit()}`;
  }

  // ---------- home ----------
  function home() {
    if (!st.level) return chooser();
    const day = L.today(), n = N(), nx = nextN(), due = L.due(st, day, n).filter((k) => k !== nx);
    const tasks = [
      ...(nx ? [{ n: nx, kind: st.h[nx] ? `من حيث وقفت · ${L.STAGES[st.h[nx].stage]}` : "الحديث التالي", stage: st.h[nx] ? st.h[nx].stage : 0, go: st.h[nx] ? "تابِع" : "ابدأ" }] : []),
      ...due.map((k) => ({ n: k, kind: "مراجعة", stage: L.LAST, go: "راجِع" })),
    ];
    const list = tasks.length
      ? `<div class="card">${tasks.map((t) => { const h = H[t.n - 1];
          return `<a class="task" href="#/h/${t.n}/${t.stage}"><span class="no">${num(t.n)}</span><span class="grow"><span class="open">${esc(h.open)}</span><br><span class="kind">${esc(t.kind)}</span></span><span class="go">${t.go}</span></a>`; }).join("")}</div>`
      : `<p class="muted">حفظت أحاديث مستواك كلها. ثبّتها بالمراجعة حتى يوم المسابقة.</p>`;
    return `${top()}
      <h1>الأربعون النووية</h1><p class="sub">${esc(lvName())}: ${many(n)}، من ${num(1)} إلى ${num(n)}. <a href="#/level">غيّر المستوى</a></p>
      <div class="stats"><div><div class="big num">${L.memCount(st, n)}</div><div class="lbl">محفوظ من ${num(n)}</div></div>
        <div><div class="big num">${L.firmCount(st, n)}</div><div class="lbl">ثابت</div></div>
        <div><div class="big num">${L.streak(st, day)}</div><div class="lbl">أيام المواظبة</div></div></div>
      <details class="explain"><summary>ما معنى هذه الأرقام؟</summary>
        <p><b>محفوظ:</b> حديث سمّعته من حفظك وحكمت بأنه سليم مرة واحدة.</p>
        <p><b>ثابت:</b> حديث محفوظ راجعته سليمًا مرتين في موعديهما: بعد يوم من حفظه، ثم بعد ثلاثة أيام. التسميع قبل الموعد تدريب لا يُحسب مراجعة.</p>
        <p><b>أيام المواظبة:</b> الأيام المتتالية التي عملت فيها شيئًا في البرنامج (تقدمت في مرحلة، أو سمّعت، أو أجبت عن سؤال في تحدي اليوم). إذا مرّ يوم كامل بلا عمل بدأ العدّ من جديد.</p></details>
      <h2>تابِع</h2>${list}
      <h2>أحاديث مستواك</h2>
      <div class="grid c${n === 10 ? 5 : n === 30 ? 6 : 10}">${mine().map((h) => `<a href="#/h/${h.n}" aria-label="الحديث ${h.n}: ${STATE_AR[L.status(st, h.n)]}">${waw(wawCls(h.n, true))}<span class="n">${h.n}</span></a>`).join("")}</div>
      <div class="legend"><span>${waw("none")}لم يُحفظ</span><span>${waw("mem")}محفوظ</span><span>${waw("firm")}ثابت</span></div>
      ${credit()}`;
  }

  // ---------- one hadith ----------
  const HIDE = ["الكلمات كلها ظاهرة", "تُخفى كلمة من كل ثلاث", "تُخفى نصف الكلمات", "يبقى أول حرف من كل كلمة", "النص كله مخفي"];
  let voiceOff = "";   // set when this browser has the API but no working speech service (e.g. an app's built-in browser)
  const SR = () => (voiceOff ? null : window.SpeechRecognition || window.webkitSpeechRecognition);
  const wordsOf = (h) => h.text.split(/\s+/);
  const kalima = (k) => (k === 1 ? "كلمة واحدة" : k === 2 ? "كلمتان" : k <= 10 ? `${num(k)} كلمات` : `${num(k)} كلمة`);
  // The text in two blocks: the narrator line, then the hadith. cls(i) gives each word's state.
  function textOf(h, cls) {
    const W = wordsOf(h);
    const span = (i) => {
      const w = W[i], c = cls(i);
      if (c === "hide") return `<span class="w hide" data-act="show" data-i="${i}" role="button" tabindex="0" aria-label="اكشف الكلمة">${esc(w)}</span>`;
      if (c === "first") { const [a, b] = L.firstLetter(w); return `<span class="w first" data-act="show" data-i="${i}" role="button" tabindex="0" aria-label="اكشف الكلمة">${esc(a)}${b ? "&zwj;" : ""}<span class="rest">${b ? "&zwj;" : ""}${esc(b)}</span></span>`; }  // ZWJ keeps the letter's joined form across the split
      return `<span class="w ${c}" data-i="${i}">${esc(w)}</span>`;
    };
    const run = (a, b) => Array.from({ length: b - a }, (_, k) => span(a + k)).join(" ");
    return `<div class="text"><p class="isnad">${run(0, h.cut)}</p><p class="matn">${run(h.cut, W.length)}</p></div>`;
  }
  // Recitation: what the speech service heard so far, and each word's class (wait, ok, miss; faint when peeking).
  const heard = () => (ui.listen ? ui.listen.finals + " " + ui.listen.interim : "");
  // Two readings: "confirmed" (final results only) marks mistakes; "live" (with what is still being heard) shows words
  // early in a lighter tone, so a word is never marked wrong while the service is still deciding.
  function reading(h) {
    const W = wordsOf(h), me = ui.listen;
    const conf = L.follow(W, me ? me.finals : ""), live = me && me.interim ? L.follow(W, heard()) : conf;
    return { W, conf, live };
  }
  const marra = (k) => (k === 1 ? "مرة واحدة" : k === 2 ? "مرتين" : k <= 10 ? `${num(k)} مرات` : `${num(k)} مرة`);
  const folCls = (r) => (i) => {
    const c = r.conf.st[i], l = r.live.st[i], me = ui.listen;
    let k;
    if (l !== c && (l === "ok" || l === "fixed")) k = l + " live";   // being said now, not yet confirmed
    else if (c !== "wait") k = c;                                    // ok, miss, or fixed (forgiven, kept for review)
    else k = me && me.hints.has(i) ? "hint" : ui.peek ? "peek" : "wait";
    return k + (me && me.on && i === r.live.pos ? " cur" : "");
  };

  function memorise(h, n, status) {
    const rr = st.h[n], mode = ui.mode || (rr && rr.mem ? "recite" : "practice");
    const state = rr && rr.mem ? `<div class="statusline"><span class="chip">${STATE_AR[status]}</span>
        <span class="small">مراجعات سليمة ${num(Math.min(rr.ok, 2))} من ${num(2)} · المراجعة القادمة: ${rr.next <= L.today() ? "اليوم" : esc(fmt(rr.next))}</span></div>` : "";
    const modes = `<div class="modes"><button data-act="mode" data-m="practice" class="${mode === "practice" ? "on" : ""}">تدرّب</button><button data-act="mode" data-m="recite" class="${mode === "recite" ? "on" : ""}">سمِّع بصوتك</button></div>`;
    if (mode === "practice") {
      const lv = ui.level ?? 1, m = L.mask(wordsOf(h).length, lv, h.cut), shown = ui.shown || new Set();
      return `${state}${modes}<div class="level"><span>الدرجة ${num(lv)} من ${num(4)}: ${HIDE[lv]}</span></div>
        ${textOf(h, (i) => (shown.has(i) ? "shown" : m[i]))}
        <p class="small">اقرأ بصوتك، والمس الكلمة المخفية لتكشفها.</p>
        <div class="btns">${lv < 4 ? `<button class="btn" data-act="level" data-d="1">أخفِ أكثر</button>` : `<button class="btn" data-act="mode" data-m="recite">إلى التسميع</button>`}
        ${lv > 0 ? `<button class="btn ghost" data-act="level" data-d="-1">أظهر أكثر</button>` : ""}</div>`;
    }
    const verdict = (good) => `<div class="verdict">${good
      ? `<button class="btn" data-act="recite" data-ok="1">سليم</button><button class="btn ghost" data-act="recite" data-ok="0">فيه خطأ</button>`
      : `<button class="btn" data-act="recite" data-ok="0">فيه خطأ</button><button class="btn ghost" data-act="recite" data-ok="1">سليم</button>`}</div>`;
    const rd = reading(h), total = rd.W.length;
    if (ui.verdict) return `${state}${modes}${textOf(h, ui.listen ? folCls(rd) : () => "show")}<p class="note-ok">${esc(ui.verdict)}</p>${ui.after || ""}`;
    if (!SR()) {   // no speech service in this browser: recite aloud, then reveal and judge
      return `${state}${modes}${voiceOff ? `<p class="note-ok">${esc(voiceOff)}</p>` : ""}
        <p class="muted">سمِّع الحديث بصوت مسموع، لنفسك أو لصاحب يمسك الهاتف، ثم اكشف النص واحكم بنفسك.${voiceOff ? "" : " (التسميع بالصوت يعمل في كروم وإيدج على الجوال والحاسوب، وفي سفاري.)"}</p>
        ${textOf(h, (i) => (ui.reveal || i < h.cut ? "show" : "wait"))}
        ${ui.reveal ? verdict(true) : `<div class="btns"><button class="btn" data-act="reveal">اكشف النص</button></div>`}`;
    }
    const L2 = ui.listen, peekBtn = `<button class="btn ghost small" data-act="peek">${ui.peek ? "أخفِ النص" : "أظهر النص باهتًا"}</button>`;
    const bar = `<div class="folbar" aria-hidden="true"><i id="fol-bar" style="width:${Math.round((100 * rd.live.ok) / total)}%"></i></div>`;
    let ctl;
    if (L2 && L2.done) {
      const c = rd.conf, pct = Math.round((100 * c.ok) / total), good = c.done && !c.miss && !L2.hints.size;
      const pick = (s) => c.st.map((x, k) => (x === s ? rd.W[k] : null)).filter(Boolean), missed = pick("miss"), forgiven = pick("fixed");
      ctl = `<div class="result"><div class="pct num">${pct}٪</div><div><b>${!c.done ? "توقف التسميع قبل آخر الحديث." : good && c.fixed ? "أتممت الحديث، وصحّحت ما فاتك." : good ? "أتممت الحديث دون خطأ." : "أتممت الحديث."}</b>
          <div class="small">${c.miss ? `فاتتك ${kalima(c.miss)}` : "لم تفتك كلمة"}${L2.hints.size ? ` · استعنت بالتلميح ${marra(L2.hints.size)}` : ""}${c.fixed ? ` · صحّحت ${kalima(c.fixed)}` : ""}${c.passes > 1 ? ` · سمّعته ${marra(c.passes)}` : ""}</div></div></div>
        ${missed.length ? `<div class="missed"><b>بقيت خطأً:</b>${missed.map((w) => `<span>${esc(w)}</span>`).join("")}</div>` : ""}
        ${forgiven.length ? `<div class="missed fixed"><b>صحّحتها، فراجعها:</b>${forgiven.map((w) => `<span>${esc(w)}</span>`).join("")}</div>` : ""}
        <p class="small">التعرف على الصوت قد يخطئ، والحكم لك.</p>${verdict(good)}<div class="btns"><button class="btn ghost small" data-act="listen">أعد التسميع</button></div>`;
    } else if (L2 && L2.on) ctl = `<div class="listening"><span class="dot"></span>يستمع… <span class="small" id="fol-count">${num(rd.live.ok)} من ${num(total)}</span></div><p class="small" id="fol-note"></p>
        <div class="btns"><button class="btn" data-act="stopListen">انتهيت</button><button class="btn ghost small" data-act="hint">ما الكلمة التالية؟</button>${peekBtn}</div>`;
    else ctl = `<div class="btns"><button class="btn" data-act="listen">ابدأ التسميع</button>${peekBtn}</div>
        <p class="small">سمِّع من أول الحديث، فتظهر كل كلمة حين تقولها، وتُعلَّم الكلمة الفائتة بالأحمر. ولك أن تعيد عبارة أو الحديث كله، فيتابعك الموقع: ما صحّحته يُغفر ويبقى بالأصفر لتراجعه، وما أخطأته ثانية يبقى أحمر. وإن تعثّرت فاضغط «ما الكلمة التالية؟». يحوّل المتصفح صوتك إلى نص بخدمته (Google في كروم وإيدج، وApple في سفاري)، فيصل الصوت إليها أثناء التسميع فقط، ولا يحفظ النادي منه شيئًا.</p>`;
    return `${state}${modes}${bar}${textOf(h, folCls(rd))}${L2 && L2.err ? `<p class="note-ok">${esc(L2.err)}</p>` : ""}${ctl}`;
  }

  function hadith(n, stage) {
    const h = H[n - 1]; if (!h) return notFound();
    if (st.level && n > st.level) return `${top()}<a class="back" href="#/list">→ الأحاديث</a><h1>الحديث ${num(n)}</h1>
      <p class="muted" style="margin-top:12px">هذا الحديث خارج ${esc(lvName())}، وهو يضم الأحاديث من ${num(1)} إلى ${num(st.level)}.</p>
      <div class="btns"><a class="btn" href="#/level">غيّر المستوى</a></div>`;
    const r = st.h[n] || { stage: 0 }, status = L.status(st, n), memd = status === "mem" || status === "firm";
    if (stage == null || isNaN(stage)) stage = memd ? L.LAST : r.stage;
    const cur = Math.max(0, Math.min(L.LAST, stage));
    const stages = L.STAGES.map((s, i) => `<button data-act="stage" data-s="${i}" class="${i === cur ? "cur" : i < r.stage || memd ? "done" : ""}" ${i === cur ? 'aria-current="step"' : ""}>${s}</button>`).join("");
    const meta = `<div class="meta"><span>${esc(h.attr)}</span>${h.grade ? `<span>${esc(h.grade)}</span>` : ""}</div>`;
    let body;
    if (cur === 0) {
      body = `${textOf(h, () => "show")}${meta}<div class="btns"><button class="btn" data-act="advance" data-s="1">قرأته، إلى الفهم</button></div>`;
    } else if (cur === 1) {
      const paras = h.expl.split(/\n+/).filter(Boolean);
      body = `<h2>الشرح</h2><div class="expl ${ui.fullExpl || paras.length <= 2 ? "" : "cut"}">${paras.map((p) => `<p>${esc(p)}</p>`).join("")}</div>
        ${paras.length > 2 && !ui.fullExpl ? `<button class="btn ghost small" data-act="fullExpl">أكمل الشرح</button>` : ""}
        ${h.hints.length ? `<h2>من فوائد الحديث</h2><ul class="hints">${h.hints.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : ""}
        <h2>تأمَّل</h2><label class="small" for="note">كيف أعمل به اليوم؟ يبقى ما تكتبه على جهازك.</label>
        <textarea id="note" data-n="${n}">${esc(st.notes[n] || "")}</textarea>
        <div class="btns"><button class="btn" data-act="advance" data-s="2">فهمته، إلى الحفظ</button></div>`;
    } else {
      body = memorise(h, n, status);
    }
    const prev = n > 1 ? `<a class="btn ghost small" href="#/h/${n - 1}">الحديث ${num(n - 1)}</a>` : "";
    const next = n < N() ? `<a class="btn ghost small" href="#/h/${n + 1}">الحديث ${num(n + 1)}</a>` : "";
    return `${top()}<a class="back" href="#/list">→ الأحاديث</a>
      <div class="head">${waw(ui.animFrom || L.status(st, n), STATE_AR[status])}<div><h1>الحديث ${num(n)}</h1><div class="muted">${esc(h.who)}${h.rajab ? " · من زيادات ابن رجب" : ""}</div></div></div>
      <div class="stages" role="list">${stages}</div>${body}
      <div class="btns" style="justify-content:space-between;margin-top:30px">${prev}${next}</div>${credit(h)}`;
  }

  // Speech: start, follow live (without re-rendering the page), stop.
  function stopRec() { if (ui.listen && ui.listen.rec) { ui.listen.on = false; try { ui.listen.rec.abort(); } catch (e) { /* already stopped */ } } }
  function liveUpdate() {
    const h = H[+route().a - 1], me = ui.listen; if (!h || !me) return;
    const rd = reading(h), cls = folCls(rd), total = rd.W.length;
    $app.querySelectorAll(".text .w[data-i]").forEach((el) => { el.className = "w " + cls(+el.dataset.i); });
    const c = document.getElementById("fol-count"); if (c) c.innerHTML = `${num(rd.live.ok)} من ${num(total)}`;
    const b = document.getElementById("fol-bar"); if (b) b.style.width = Math.round((100 * rd.live.ok) / total) + "%";
    if (rd.conf.miss > me.lastMiss && navigator.vibrate) navigator.vibrate(40);   // a short buzz on a missed word (phones)
    me.lastMiss = rd.conf.miss;
    const cur = $app.querySelector(".text .w.cur");   // keep the reader's place on screen in long hadith
    if (cur) { const r = cur.getBoundingClientRect(); if (r.top < 90 || r.bottom > innerHeight - 150) cur.scrollIntoView({ block: "center", behavior: "smooth" }); }
    // Stop by itself only after a clean recitation; with mistakes left, keep listening so the reciter can repeat.
    const note = document.getElementById("fol-note");
    if (note) note.textContent = rd.conf.done && rd.conf.miss ? `وصلت إلى آخر الحديث، وبقيت ${rd.conf.miss === 1 ? "كلمة واحدة" : rd.conf.miss === 2 ? "كلمتان" : rd.conf.miss + " كلمات"} بالأحمر. أعد ما فاتك أو الحديث كله، والموقع يتابعك، أو اضغط «انتهيت».` : "";
    if (rd.conf.done && !rd.conf.miss && me.on) act.stopListen();
  }

  // ---------- list ----------
  function list() {
    if (!st.level) return chooser();
    const nx = nextN();
    return `${top()}<h1>الأحاديث</h1><p class="sub">${esc(lvName())}: ${many(N())} بترتيب الكتاب. <a href="#/level">غيّر المستوى</a></p><div style="margin-top:14px">
      ${mine().map((h) => `<a class="li" href="#/h/${h.n}">${waw(L.status(st, h.n))}<span class="no num ${h.n === nx ? "next" : ""}">${h.n}</span>
        <span class="grow"><span class="open">${esc(h.open)}</span><br><span class="who">${esc(h.who)} · ${STATE_AR[L.status(st, h.n)]}</span></span></a>`).join("")}</div>${credit()}`;
  }

  // ---------- activities ----------
  const ACTS = [["num", "بالرقم", "رقم حديث، فتذكر أوله وراويه"], ["open", "بالطَّرَف", "أول الحديث، فتذكر رقمه"],
    ["who", "من الراوي؟", "أربعة اختيارات"], ["order", "رتّب الحديث", "مقاطع مبعثرة تعيد ترتيبها"],
    ["fill", "أكمل الكلمة", "كلمة محذوفة باختيارات"], ["reflect", "تأمَّل", "فائدة وسطر تكتبه لنفسك"]];
  const KIND = Object.fromEntries(ACTS.map(([k, t]) => [k, t]));
  function pool() {
    const M = mine(), mem = M.filter((h) => ["mem", "firm"].includes(L.status(st, h.n))), seen = M.filter((h) => L.status(st, h.n) !== "none");
    return mem.length >= 3 ? mem : seen.length >= 3 ? seen : M.slice(0, 3);
  }
  function currentQ() {
    if (ui.practice) return { q: ui.practice, label: `تدريب: ${KIND[ui.practice.type]}` };
    const day = L.today();
    if (!st.daily || st.daily.day !== day || st.daily.level !== N()) { st.daily = L.daily(st, mine(), day); save(); }
    const d = st.daily;
    if (d.i >= d.qs.length) return { done: true, label: "تحدي اليوم" };
    return { q: d.qs[d.i], label: `تحدي اليوم · سؤال ${num(d.i + 1)} من ${num(d.qs.length)}` };
  }
  function qView(q) {
    const h = H[q.n - 1], a = ui.ans, nextBtn = `<div class="btns"><button class="btn" data-act="qnext">التالي</button></div>`;
    const reveal = `<p class="open">${esc(h.open)}…</p><p class="small">الحديث ${num(h.n)} · ${esc(h.who)} · <a href="#/h/${h.n}">افتح الحديث</a></p>`;
    if (q.type === "num") return `<div class="big num">${q.n}</div><p>اذكر أول الحديث وراويه، ثم اكشف.</p>
      ${a ? `${reveal}<div class="verdict"><button class="btn" data-act="qscore" data-ok="1">عرفته</button><button class="btn ghost" data-act="qscore" data-ok="0">لم أعرفه</button></div>`
          : `<div class="btns"><button class="btn" data-act="qreveal">اكشف</button></div>`}`;
    if (q.type === "open" || q.type === "who") {
      const right = q.type === "open" ? q.n : h.who;
      return `<p class="open">${esc(h.open)}…</p><p>${q.type === "open" ? "ما رقم هذا الحديث؟" : "من راوي هذا الحديث؟"}</p>
        <div class="opts">${q.opts.map((o, i) => `<button data-act="qpick" data-i="${i}" ${a ? "disabled" : ""} class="${a ? (o === right ? "right" : a.pick === i ? "wrong" : "") : ""}">${q.type === "open" ? num(o) : esc(o)}</button>`).join("")}</div>
        ${a ? `<p class="small" style="margin-top:12px">الحديث ${num(h.n)} · ${esc(h.who)} · <a href="#/h/${h.n}">افتح الحديث</a></p>${nextBtn}` : ""}`;
    }
    if (q.type === "fill") {
      const w = L.bodyWords(h);
      const line = w.slice(q.from, q.to).map((x, k) => (q.from + k === q.idx ? (a ? `<b>${esc(x)}</b>` : "……") : esc(x))).join(" ");
      return `<p class="open">${q.from > 0 ? "… " : ""}${line}${q.to < w.length ? " …" : ""}</p><p>أكمل الكلمة.</p>
        <div class="opts">${q.opts.map((o, i) => `<button data-act="qpick" data-i="${i}" ${a ? "disabled" : ""} class="${a ? (o === q.ans ? "right" : a.pick === i ? "wrong" : "") : ""}">${esc(o)}</button>`).join("")}</div>
        ${a ? `<p class="small" style="margin-top:12px">الحديث ${num(h.n)} · <a href="#/h/${h.n}">افتح الحديث</a></p>${nextBtn}` : ""}`;
    }
    if (q.type === "order") {
      const built = ui.built || [], full = built.length === q.parts.length, ok = full && built.every((v, i) => v === i);
      return `<p>رتّب أول الحديث ${num(h.n)} بلمس المقاطع بترتيبها.</p><div class="built card">${built.map((i) => esc(q.parts[i])).join(" ") || '<span class="small">…</span>'}</div>
        <div class="chips">${q.order.map((i) => `<button data-act="chip" data-i="${i}" ${built.includes(i) ? 'class="used" disabled' : ""}>${esc(q.parts[i])}</button>`).join("")}</div>
        ${full ? `<p class="note-ok" style="margin-top:12px">${ok ? "ترتيب صحيح." : "في الترتيب خطأ."}</p><div class="btns">${ok ? "" : `<button class="btn ghost" data-act="rebuild">أعد</button>`}<button class="btn" data-act="qscore" data-ok="${ok ? 1 : 0}">التالي</button></div>` : ""}`;
    }
    // reflect
    return `<p class="open">${esc(q.hint || h.open)}</p><p class="small">من فوائد الحديث ${num(h.n)} (${esc(h.who)})</p>
      <label class="small" for="note">كيف أعمل به اليوم؟</label><textarea id="note" data-n="${h.n}">${esc(st.notes[h.n] || "")}</textarea>
      <div class="btns"><button class="btn" data-act="qscore" data-ok="1">حفظت تأملي</button></div>`;
  }
  function activities() {
    if (!st.level) return chooser();
    const c = currentQ();
    const card = c.done
      ? `<div class="card q"><div class="kind">${c.label}</div><p style="margin-top:8px">أتممت تحدي اليوم: ${num(st.daily.score)} من ${num(st.daily.qs.length)}. يتجدد غدًا.</p></div>`
      : `<div class="card q" id="qcard"><div class="kind">${c.label}${ui.practice ? "" : ` · ${KIND[c.q.type]}`}</div>${qView(c.q)}
         ${ui.practice ? `<div class="btns"><button class="btn ghost small" data-act="qclose">إلى تحدي اليوم</button></div>` : ""}</div>`;
    const sessions = C.sessions.length
      ? C.sessions.map((s) => `<div class="lvl"><div>${esc(s.day)} · ${num(esc(s.time))}</div><div class="small">${esc(s.place)} · ${esc(s.track)}</div></div>`).join("")
      : `<p class="muted">يعلن النادي مواعيدها وأماكنها هنا.</p>`;
    return `${top()}<h1>الأنشطة</h1><p class="sub">أسئلة من أحاديث ${esc(lvName())} مما بلغتَه، كما تسأل لجنة التسميع.</p>${card}
      <h2>تدرّب</h2><div class="acts">${ACTS.map(([k, t, d]) => `<button data-act="practice" data-t="${k}"><b>${t}</b><span>${d}</span></button>`).join("")}</div>
      <h2>مجالس التسميع</h2>${sessions}`;
  }

  // ---------- competition ----------
  function comp() {
    const day = L.today();
    const lv = C.levels.map((l) => { let k = 0; for (let n = 1; n <= l.n; n++) if (["mem", "firm"].includes(L.status(st, n))) k++; return { ...l, k }; });
    return `${top()}<h1>${esc(C.name || "المسابقة")}</h1>
      <p class="sub">تنظّمها <span class="org">${esc(C.organizer)}</span>. تسميع حضوري أمام ${esc(C.tracks.join(" و"))}، والموقع للتحضير.</p>
      <dl class="facts" style="margin-top:20px"><dt>الموعد</dt><dd>${C.date ? `${esc(fmt(C.date))} · الأيام الباقية: ${num(Math.max(0, L.daysBetween(day, C.date)))}` : "يُعلن قريبًا"}</dd>
        <dt>المكان</dt><dd>${esc(C.place || "يُعلن قريبًا")}</dd><dt>الجوائز</dt><dd>${esc(C.prizes || "تُعلن قريبًا")}</dd></dl>
      <h2>المستويات</h2><p class="small">يختار كل مشارك مستواه، ويُسمَّع في أحاديثه كلها.</p>
      ${lv.map((l) => `<div class="lvl"><div class="row"><span class="grow">${esc(l.name)}: من الحديث ${num(1)} إلى ${num(l.n)}${l.n === st.level ? " · مستواك" : ""}</span><span class="small">${l.k === l.n ? "جاهز" : `حفظت ${num(l.k)} من ${num(l.n)}`}</span></div>
        <div class="bar ${l.n === st.level ? "next" : ""}" style="--bc:${LC[l.n]}"><i style="width:${Math.round((100 * l.k) / l.n)}%"></i></div></div>`).join("")}
      <div class="btns"><a class="btn ghost small" href="#/level">${st.level ? "غيّر مستواك" : "اختر مستواك"}</a></div>
      <h2>القواعد</h2>${C.rules.length ? `<ul class="hints">${C.rules.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>`
        : `<p class="muted">تُعلن قواعد اللجنة قريبًا.</p>`}
      <h2>المتن المعتمد</h2>${C.text ? `<p><a href="${esc(C.text.url)}" target="_blank" rel="noopener">${esc(C.text.name)}</a> (ملف PDF).</p>` : ""}
      <p class="small">تسمّع اللجنة بهذا المتن. وإن اختلف لفظ في الموقع عنه، فالمعتمد المتن.</p>`;
  }

  // ---------- about ----------
  function about() {
    return `${top()}<img class="lockup" src="assets/lockup-ink.png" alt="ومن أحياها"><h1>عن البرنامج</h1>
      <p>برنامج من ${esc(C.organizer)} في فريق ومن أحياها بجامعة قطر، يعين على حفظ الأربعين النووية وزيادات ابن رجب على مراحل: تقرأ الحديث، وتفهمه، وتحفظه، وتسمّعه، ثم تثبّته بالمراجعة حتى يوم المسابقة.</p>
      <h2>النص</h2><p>نص الأحاديث وتشكيلها وشرحها وفوائدها من <a href="${esc(S.url)}" target="_blank" rel="noopener">${esc(S.name)} (${esc(S.site)})</a>، كما وردت فيها دون تغيير.${C.text ? ` والمتن الذي تسمّع به لجنة المسابقة هو <a href="${esc(C.text.url)}" target="_blank" rel="noopener">${esc(C.text.name)}</a>، فإن اختلف لفظ فالمعتمد المتن.` : ""}</p>
      <p class="muted">الأربعون النووية اثنان وأربعون حديثًا، سمّاها جامعها الإمام النووي «الأربعين». ذكر ابن رجب في مقدمة «جامع العلوم والحكم» أن ابن الصلاح أملى ستة وعشرين حديثًا، فأخذها النووي وزاد عليها تمام اثنين وأربعين، ثم زاد ابن رجب ثمانية أحاديث حتى كملت خمسين. ويضم المستوى الثالث الخمسين كلها.</p>
      <h2>خصوصيتك</h2><p>يحفظ الموقع تقدمك على هذا الجهاز وحده: مستواك، ومرحلة كل حديث، وتواريخ الحفظ والمراجعة، وأيام المواظبة، وتأملاتك. لا يُرسل شيء إلى النادي ولا إلى غيره، ولا يُطلب اسم ولا بريد.</p>
      <p class="muted">وإذا اخترت «سمِّع بصوتك»، يحوّل المتصفح صوتك إلى نص بخدمته (Google في كروم وإيدج، وApple في سفاري)، فيصل الصوت إليها أثناء التسميع فقط، ولا يحفظ النادي منه شيئًا.</p>
      <h2>انقل تقدمك</h2><p class="muted">انسخ الرمز هنا، ثم الصقه في الموقع على الجهاز الآخر.</p>
      <div class="btns"><button class="btn ghost" data-act="export">انسخ رمز تقدمك</button></div>
      ${ui.code ? `<textarea class="code" readonly aria-label="رمز تقدمك">${esc(ui.code)}</textarea>` : ""}
      <label class="small" for="imp" style="display:block;margin-top:14px">ألصق رمزًا من جهاز آخر</label><textarea id="imp" class="code"></textarea>
      <div class="btns"><button class="btn ghost" data-act="import">افتح التقدم من الرمز</button></div>${ui.msg ? `<p class="note-ok">${esc(ui.msg)}</p>` : ""}
      <h2>ابدأ من جديد</h2><div class="btns"><button class="btn ghost" data-act="reset">امحُ تقدمي على هذا الجهاز</button></div>
      ${credit()}`;
  }

  const notFound = () => `${top()}<h1>الصفحة غير موجودة</h1><p><a href="#/">إلى الرئيسة</a></p>`;

  // ---------- router ----------
  function route() { const p = (location.hash.replace(/^#\/?/, "") || "").split("/"); return { page: p[0] || "home", a: p[1], b: p[2] }; }
  function render() {
    const r = route();
    const view = { home, list, act: activities, comp, about, level: chooser }[r.page];
    document.body.dataset.level = st.level || "";
    $app.innerHTML = r.page === "h" ? hadith(+r.a, r.b === undefined ? null : +r.b) : view ? view() : notFound();
    const tab = { home: "home", level: "home", list: "list", h: "list", act: "act", comp: "comp" }[r.page];
    $nav.querySelectorAll("a").forEach((a) => a.classList.toggle("on", a.dataset.tab === tab));
    if (ui.animTo) {   // the waw fills: the one revival moment
      const w = $app.querySelector(".head .waw"), to = ui.animTo; ui.animFrom = ui.animTo = null;
      requestAnimationFrame(() => requestAnimationFrame(() => w && w.setAttribute("class", "waw " + to)));
    }
  }
  window.addEventListener("hashchange", () => { stopRec(); ui = {}; render(); scrollTo(0, 0); });

  // ---------- events ----------
  const go = (hash) => { location.hash = hash; };
  const act = {
    setLevel(b) { const n = +b.dataset.n; if (L.LEVELS.includes(n)) { st.level = n; st.daily = null; save(); ui = {}; if (location.hash === "#/" || location.hash === "") render(); else go("#/"); } },
    stage(b) { const n = +route().a; ui = {}; go(`#/h/${n}/${b.dataset.s}`); },
    advance(b) { const n = +route().a; L.setStage(st, n, +b.dataset.s, L.today()); save(); ui = {}; go(`#/h/${n}/${b.dataset.s}`); },
    fullExpl() { ui.fullExpl = true; render(); },
    level(b) { ui.level = Math.max(0, Math.min(4, (ui.level ?? 1) + +b.dataset.d)); ui.shown = null; render(); },
    show(b) { (ui.shown ||= new Set()).add(+b.dataset.i); render(); },
    reveal() { ui.reveal = true; render(); },
    mode(b) { stopRec(); ui = { mode: b.dataset.m, level: ui.level }; render(); },
    peek() { ui.peek = !ui.peek; render(); },
    hint() { const me = ui.listen, h = H[+route().a - 1]; if (!me || !h) return; const rd = reading(h); if (rd.live.pos < rd.W.length) me.hints.add(rd.live.pos); liveUpdate(); },
    listen() {
      stopRec();
      const Rec = SR(); if (!Rec) return;
      const rec = new Rec(); rec.lang = "ar-SA"; rec.continuous = true; rec.interimResults = true; rec.maxAlternatives = 5;
      const W = wordsOf(H[+route().a - 1]);
      const me = (ui.listen = { rec, on: true, done: false, finals: "", interim: "", err: "", hints: new Set(), lastMiss: 0 }); ui.verdict = null;
      rec.onresult = (e) => {
        if (ui.listen !== me) return;
        let inter = "";
        for (let i = e.resultIndex; i < e.results.length; i++) {
          const res = e.results[i];
          if (!res.isFinal) { inter += " " + res[0].transcript; continue; }
          const alts = Array.from({ length: res.length }, (_, k) => res[k].transcript);   // pick the reading that follows the text
          me.finals += " " + (alts.length > 1 ? L.best(W, me.finals, alts) : alts[0]);
        }
        me.interim = inter; me.on ? liveUpdate() : render();
      };
      rec.onerror = (e) => {
        if (ui.listen !== me || e.error === "no-speech" || e.error === "aborted") return;
        me.on = false;
        if (e.error === "not-allowed") me.err = "لم يُسمح باستعمال الميكروفون. اسمح به من إعدادات المتصفح ثم أعد المحاولة.";
        else {   // the service itself is missing or unreachable: fall back to reciting and revealing by hand
          voiceOff = e.error === "network" && !navigator.onLine ? "لا اتصال بالإنترنت، والتسميع بالصوت يحتاجه. سمِّع واكشف النص بنفسك حتى يعود الاتصال."
            : "التسميع بالصوت لا يعمل في هذا المتصفح. افتح الموقع في كروم أو إيدج أو سفاري، أو سمِّع واكشف النص بنفسك هنا.";
          ui.listen = null;
        }
        render();
      };
      rec.onend = () => { if (ui.listen === me && me.on) { me.interim = ""; try { rec.start(); } catch (err) { me.on = false; render(); } } };   // the service stops after silences
      try { rec.start(); } catch (err) { me.on = false; me.err = "تعذّر بدء التسميع."; }
      render();
    },
    stopListen() { const me = ui.listen; if (!me) return; me.on = false; me.done = true; try { me.rec.stop(); } catch (e) { /* stopped */ } render(); },
    recite(b) {
      const n = +route().a, before = L.status(st, n), res = L.recite(st, n, b.dataset.ok === "1", L.today()); save();
      const rr = st.h[n], when = rr.next ? fmt(rr.next) : "";
      ui.verdict = { memorised: `حُفظ الحديث. موعد مراجعته ${when}.`, reviewed: `أحسنت. المراجعة القادمة ${when}.`, firm: "ثبت الحديث. راجِعه متى شئت.",
        early: `تسميع إضافي، وموعد مراجعته ${when}.`, practise: "لا بأس. عُد إلى الحفظ قليلًا ثم سمِّع.", again: `سيعود إليك للمراجعة ${when}.` }[res];
      if (ui.listen) { stopRec(); }
      ui.after = res === "practise" ? `<div class="btns"><button class="btn" data-act="mode" data-m="practice">إلى التدريب</button><button class="btn ghost" data-act="listen">أعد التسميع</button></div>`
        : `<div class="btns"><a class="btn ghost" href="#/">إلى الرئيسة</a>${n < N() ? `<a class="btn" href="#/h/${n + 1}">الحديث ${num(n + 1)}</a>` : ""}</div>`;
      const after = L.status(st, n);
      if (after !== before) { ui.animFrom = before; ui.animTo = after; }
      render();
    },
    practice(b) { const r = L.rng(String(Date.now())), p = pool(); ui = { practice: L.question(b.dataset.t, p[Math.floor(r() * p.length)], mine(), r) }; render(); scrollTo(0, 0); },
    qclose() { ui = {}; render(); },
    qreveal() { ui.ans = { shown: true }; render(); },
    qpick(b) {
      const q = currentQ().q, o = q.opts[+b.dataset.i], ok = q.type === "open" ? o === q.n : q.type === "who" ? o === H[q.n - 1].who : o === q.ans;
      ui.ans = { pick: +b.dataset.i, ok }; if (!ui.practice) st.daily.score += ok ? 1 : 0; save(); render();
    },
    qscore(b) { if (!ui.practice) st.daily.score += b.dataset.ok === "1" ? 1 : 0; act.qnext(); },
    qnext() { if (ui.practice) { act.practice({ dataset: { t: ui.practice.type } }); return; } st.daily.i += 1; L.touch(st, L.today()); save(); ui = {}; render(); },
    chip(b) { (ui.built ||= []).push(+b.dataset.i); render(); },
    rebuild() { ui.built = []; render(); },
    export() { ui.code = L.encode(st); render(); navigator.clipboard?.writeText(ui.code).then(() => { ui.msg = "نُسخ الرمز."; render(); }, () => {}); },
    import() { const s = L.decode(document.getElementById("imp").value); if (s) { st = s; save(); ui = { msg: "فُتح التقدم من الرمز." }; } else ui = { msg: "الرمز غير صحيح." }; render(); },
    reset() { if (confirm("سيُمحى تقدمك على هذا الجهاز. هل أنت متأكد؟")) { st = L.newState(); save(); ui = { msg: "بدأت من جديد." }; render(); } },
  };
  document.addEventListener("click", (e) => { const b = e.target.closest("[data-act]"); if (b && act[b.dataset.act]) { e.preventDefault(); act[b.dataset.act](b); } });
  document.addEventListener("keydown", (e) => { const b = e.target.closest?.('[role="button"][data-act]'); if (b && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); act[b.dataset.act](b); } });
  document.addEventListener("input", (e) => { if (e.target.id === "note") { const n = e.target.dataset.n; st.notes[n] = e.target.value.slice(0, 600); save(); } });

  render();
})();
