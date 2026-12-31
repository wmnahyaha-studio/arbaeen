// الأربعون النووية | ومن أحياها: screens and events. Progress stays in this browser (localStorage); nothing is sent anywhere.
(function () {
  const H = window.HADITH, C = window.COMP, S = window.SOURCE, KEY = "arbaeen-nawawi.v1";
  const DEMO = /[?&]demo\b/.test(location.search);   // sample progress for review screenshots, never saved
  const $app = document.getElementById("app"), $nav = document.getElementById("tabs");
  const $head = document.getElementById("head"), $side = document.getElementById("headside");

  // ---------- state ----------
  function load() {
    if (DEMO) { const d = L.demoState(L.today()); d.theme = /[?&]dark\b/.test(location.search) ? "dark" : "light"; return d; }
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
  let ui = {}, prevStage = null;
  function applyTheme() {
    const t = st.theme === "dark" ? "dark" : "light";
    document.documentElement.dataset.theme = t;
    const m = document.querySelector('meta[name="theme-color"]'); if (m) m.content = t === "dark" ? "#170D2C" : "#FBF8F4";
  }

  // ---------- helpers ----------
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const num = (x) => `<span class="num">${x}</span>`;
  const fmt = (iso) => new Intl.DateTimeFormat("ar-u-nu-latn", { weekday: "long", day: "numeric", month: "long" }).format(new Date(iso + "T12:00"));
  const kalima = (k) => (k === 1 ? "كلمة واحدة" : k === 2 ? "كلمتان" : k <= 10 ? `${num(k)} كلمات` : `${num(k)} كلمة`);
  const marra = (k) => (k === 1 ? "مرة واحدة" : k === 2 ? "مرتين" : k <= 10 ? `${num(k)} مرات` : `${num(k)} مرة`);
  const N = () => st.level || 50, mine = () => H.slice(0, N());          // the person's level: the first 10, 30 or 50
  const lvName = (n = N()) => (C.levels.find((l) => l.n === n) || {}).name || "";
  const LC = { 10: "#00AAA4", 30: "#3BB4E2", 50: "#6A32C3" };            // level colours from the brand book (teal, sky, violet)
  const STATE_AR = { none: "لم يُحفظ", started: "بدأته", mem: "محفوظ", firm: "متقَن" };
  const isMem = (n) => ["mem", "firm"].includes(L.status(st, n));
  const nextN = () => { for (let n = 1; n <= N(); n++) if (!isMem(n)) return n; return null; };
  const waw = (cls) => `<svg class="waw ${cls}" viewBox="0 0 539 904" aria-hidden="true"><use href="#waw"/></svg>`;
  const P = {
    mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/>',
    stop: '<rect x="6.5" y="6.5" width="11" height="11" rx="2.5"/>',
    bulb: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>',
    eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>',
    check: '<path d="M5 12.5l4.2 4.2L19 7"/>',
    star: '<path d="M12 4l2.3 4.8 5.2.7-3.8 3.6.9 5.2L12 15.8l-4.6 2.5.9-5.2-3.8-3.6 5.2-.7z"/>',
    back: '<path d="M9 6l6 6-6 6"/>',
    hash: '<path d="M9 4L7 20M17 4l-2 16M4.5 9h16M3.5 15h16"/>',
    quote: '<path d="M10 7H6.5A1.5 1.5 0 0 0 5 8.5V12h5zM10 12c0 3-1.5 5-4 5.5M19 7h-3.5A1.5 1.5 0 0 0 14 8.5V12h5zM19 12c0 3-1.5 5-4 5.5"/>',
    user: '<circle cx="12" cy="8" r="3.6"/><path d="M4.5 20c1.2-3.8 4-5.6 7.5-5.6s6.3 1.8 7.5 5.6"/>',
    order: '<path d="M4 6h11M4 12h7M4 18h13M18 9l2.5-3L23 9"/>',
    fill: '<rect x="3" y="9" width="18" height="6" rx="2"/><path d="M8 12h.01M12 12h4"/>',
    open: '<path d="M10 6H6.5A1.5 1.5 0 0 0 5 7.5v10A1.5 1.5 0 0 0 6.5 19h10a1.5 1.5 0 0 0 1.5-1.5V14M13 4h7v7M20 4l-9 9"/>',
  };
  const ico = (k, sw = 1.9) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[k]}</svg>`;

  // A short, soft tone: a missed word glides down, a right answer glides up. With a light buzz on phones.
  let actx = null;
  const audio = () => { try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === "suspended") actx.resume(); } catch (e) { actx = null; } return actx; };
  function tone(kind) {
    const a = audio(); if (!a) return;
    const t = a.currentTime, [f0, f1] = kind === "good" ? [620, 930] : [880, 440];
    const voice = (type, mul, peak, len) => {
      const o = a.createOscillator(), g = a.createGain(), f = a.createBiquadFilter();
      o.type = type; f.type = "lowpass"; f.frequency.value = 2600;
      o.frequency.setValueAtTime(f0 * mul, t); o.frequency.exponentialRampToValueAtTime(f1 * mul, t + 0.15);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + 0.018); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
      o.connect(f).connect(g).connect(a.destination); o.start(t); o.stop(t + len + 0.02);
    };
    voice("sine", 1, 0.13, 0.24); voice("triangle", 1.5, 0.03, 0.18);
  }
  const buzz = (ms) => { if (navigator.vibrate) navigator.vibrate(ms); };

  // ---------- install (home-screen app) ----------
  // Android/Chrome offers a real install prompt we can trigger; iPhone has none for websites, so we show the steps.
  let installEvt = null;
  addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); installEvt = e; if (document.querySelector(".toast, #install")) { document.getElementById("sheet").innerHTML = ""; render(); } });
  addEventListener("appinstalled", () => { installEvt = null; st.installSeen = true; save(); render(); });
  const standalone = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
  const isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const shareIco = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-label="زر المشاركة" style="width:20px;height:20px;vertical-align:-4px"><path d="M12 15V3.5M7.5 7.5 12 3l4.5 4.5"/><path d="M8 10.5H6.5A1.5 1.5 0 0 0 5 12v7.5A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5V12a1.5 1.5 0 0 0-1.5-1.5H16"/></svg>';
  function installHow() {
    if (standalone()) return `<p class="note-ok">التطبيق مثبّت على جهازك، وأنت تستعمله الآن من أيقونته.</p>`;
    if (installEvt) return `<p class="muted">ثبّته بضغطة واحدة، فيظهر بين تطبيقاتك ويفتح بملء الشاشة ويعمل دون إنترنت.</p>
      <div class="btns"><button class="btn block" data-act="install">${ico("check", 2.4)}ثبّت الآن</button></div>`;
    if (isIOS()) return `<ol class="steps"><li>اضغط زر المشاركة ${shareIco} في شريط المتصفح.</li><li>اختر «إضافة إلى الشاشة الرئيسية».</li><li>افتح التطبيق من أيقونته، فيظهر بملء الشاشة.</li></ol>`;
    return `<ol class="steps"><li>افتح قائمة المتصفح (⋮).</li><li>اختر «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».</li><li>افتح التطبيق من أيقونته، فيظهر بملء الشاشة.</li></ol>`;
  }
  // A small, quiet card above the tab bar (no backdrop, nothing blocked): on phones only, on the home screen, two
  // seconds after arriving, in at most two visits; «لاحقًا» hides it for good. The same steps stay in Settings.
  let installShownThisLoad = false;
  const isPhone = () => matchMedia("(pointer: coarse)").matches || /Android|iPhone|iPad/.test(navigator.userAgent);
  function installCard() {
    const forced = DEMO && /[?&]install\b/.test(location.search);
    if (!forced && (DEMO || st.installSeen || standalone() || !st.level || !isPhone() || (st.installShown || 0) >= 2)) return "";
    if (!installShownThisLoad && !forced) { installShownThisLoad = true; st.installShown = (st.installShown || 0) + 1; save(); }
    const action = installEvt ? `<button class="btn small" data-act="install">ثبّت</button>`
      : `<button class="btn small" data-act="installHow">كيف؟</button>`;
    return `<div class="toast" role="status"><div class="row"><img src="assets/icon-192.png" alt=""><div class="grow"><b>أضِف التطبيق إلى شاشتك</b>
      <span>ليفتح بملء الشاشة ويعمل دون إنترنت.</span></div>${ui.installHow ? "" : action}<button class="x" data-act="installLater" aria-label="لاحقًا">لاحقًا</button></div>
      ${ui.installHow ? installHow() : ""}</div>`;
  }

  // ---------- level choice ----------
  function levelPicks() {
    return C.levels.map((l, k) => `<button class="lvlpick rise ${st.level === l.n ? "on" : ""}" style="--i:${k}" data-act="setLevel" data-n="${l.n}">
      <span class="badge num" style="background:${LC[l.n]}">${l.n}</span><span class="grow"><b>${esc(l.name)}</b>
      <span class="d">الأحاديث ${num(1)} إلى ${num(l.n)} · حفظت منها ${num(L.memCount(st, l.n))}</span></span></button>`).join("");
  }
  const chooser = () => `<section class="page"><h1>اختر مستواك</h1><p class="sub">تحفظ أحاديث مستواك وحدها، ولك أن تغيّره متى شئت دون أن يضيع تقدمك.</p>
    <div style="margin-top:18px">${levelPicks()}</div></section>`;

  // ---------- home ----------
  function home() {
    if (!st.level) return chooser();
    const day = L.today(), n = N(), nx = nextN(), due = L.due(st, day, n).filter((k) => k !== nx);
    const tasks = [
      ...(nx ? [{ n: nx, kind: st.h[nx] ? `من حيث وقفت · ${L.STAGES[st.h[nx].stage]}` : "الحديث التالي", stage: st.h[nx] ? st.h[nx].stage : 0, go: st.h[nx] ? "تابِع" : "ابدأ" }] : []),
      ...due.map((k) => ({ n: k, kind: "حان موعد مراجعته", stage: L.LAST, go: "راجِع" })),
    ];
    const list = tasks.length
      ? `<div class="card rise" style="--i:3">${tasks.map((t) => { const h = H[t.n - 1];
          return `<a class="task" href="#/h/${t.n}/${t.stage}"><span class="no num">${t.n}</span><span class="grow"><span class="open">${esc(h.open)}</span><span class="kind">${esc(t.kind)}</span></span><span class="go">${t.go}</span></a>`; }).join("")}</div>`
      : `<p class="muted">حفظت أحاديث مستواك كلها. راجعها حتى يوم المسابقة.</p>`;
    const mark = (s) => (s === "mem" ? ico("check", 2.6) : s === "firm" ? ico("star", 2.2) : "");
    return `<section class="page">
      <h1>الأربعون النووية</h1>
      <div class="stats">
        <div class="tile main rise" style="--i:0"><div class="big num">${L.memCount(st, n)}</div><div class="lbl">محفوظ من ${num(n)}</div></div>
        <div class="tile rise" style="--i:1"><div class="big num">${L.firmCount(st, n)}</div><div class="lbl">متقَن</div></div>
        <div class="tile rise" style="--i:2"><div class="big num">${L.streak(st, day)}</div><div class="lbl">أيام متتالية</div></div>
      </div>
      <h2>تابِع</h2>${list}
      <h2>أحاديث مستواك</h2>
      <div class="tiles" style="--cols:${n === 10 ? 5 : n === 30 ? 6 : 7}">${mine().map((h, k) => { const s = L.status(st, h.n);
        return `<a class="ht rise ${s} ${h.n === nx ? "next" : ""}" style="--i:${k}" href="#/h/${h.n}" aria-label="الحديث ${h.n}: ${STATE_AR[s]}"><span class="mark">${mark(s)}</span>${waw(s)}<span class="n num">${h.n}</span></a>`; }).join("")}</div>
      <div class="legend"><span><i class="l0"></i>لم يُحفظ</span><span><i class="l1"></i>محفوظ</span><span><i class="l2"></i>متقَن</span></div>
    </section>`;
  }

  // ---------- hadith list ----------
  function list() {
    if (!st.level) return chooser();
    return `<section class="page"><h1>الأحاديث</h1><p class="sub">${esc(lvName())}</p><div class="hlist">
      ${mine().map((h, k) => { const s = L.status(st, h.n);
        return `<a class="hrow rise ${s}" style="--i:${k}" href="#/h/${h.n}"><span class="badge num">${h.n}</span>
          <span class="grow"><span class="open">${esc(h.open)}</span><span class="who">${esc(h.who)}</span></span>
          <span class="state">${STATE_AR[s]}</span><span class="chev" aria-hidden="true">‹</span></a>`; }).join("")}</div></section>`;
  }

  // ---------- one hadith ----------
  const HIDE = ["كلمة من ثلاث", "كلمة وكلمة", "كلمتان من ثلاث"];
  const SR = () => (voiceOff ? null : window.SpeechRecognition || window.webkitSpeechRecognition);
  let voiceOff = "";   // set when this browser has the API but no working speech service (e.g. an app's built-in browser)
  const wordsOf = (h) => h.text.split(/\s+/);
  // The text in two blocks: the narrator line, then the hadith. cls(i) gives each word's state.
  function textOf(h, cls) {
    const W = wordsOf(h);
    const span = (i) => {
      const w = W[i], c = cls(i);
      if (c === "hide") return `<span class="w hide" data-act="show" data-i="${i}" role="button" tabindex="0" aria-label="اكشف الكلمة">${esc(w)}</span>`;
      return `<span class="w ${c}" data-i="${i}">${esc(w)}</span>`;
    };
    const run = (a, b) => Array.from({ length: b - a }, (_, k) => span(a + k)).join(" ");
    return `<div class="text"><p class="isnad">${run(0, h.cut)}</p><p class="matn">${run(h.cut, W.length)}</p></div>`;
  }
  // Segmented control; its thumb slides from the last value shown under the same name.
  const segMem = {};
  function seg(name, items, on, act, extra = "") {
    const from = name in segMem ? segMem[name] : on; segMem[name] = on;
    return `<div class="seg ${extra}" style="--n:${items.length};--i:${from}" data-to="${on}"><span class="thumb"></span>
      ${items.map((t, k) => `<button class="${k === on ? "on" : ""} ${t.done ? "done" : ""}" data-act="${act}" data-v="${k}">${t.label || t}</button>`).join("")}</div>`;
  }

  // Recitation: what the speech service heard so far. "conf" uses final results only and marks mistakes; "live" adds what
  // is still being heard and shows words early in a lighter tone, so nothing turns red while the service is deciding.
  const heard = () => (ui.listen ? ui.listen.finals + " " + ui.listen.interim : "");
  function reading(h) {
    const W = wordsOf(h), me = ui.listen;
    const conf = L.follow(W, me ? me.finals : ""), live = me && me.interim ? L.follow(W, heard()) : conf;
    return { W, conf, live };
  }
  const folCls = (r) => (i) => {
    const c = r.conf.st[i], l = r.live.st[i], me = ui.listen;
    let k;
    if (l !== c && (l === "ok" || l === "fixed")) k = l + " live";
    else if (c !== "wait") k = c;
    else k = me && me.hints.has(i) ? "hint" : ui.peek ? "peek" : "wait";
    return k + (me && me.on && i === r.live.pos ? " cur" : "");
  };

  function memorise(h, n, status) {
    const rr = st.h[n], mode = ui.mode || (rr && rr.mem ? "recite" : "practice");
    const state = rr && rr.mem ? `<p class="small" style="margin:12px 0 0">${STATE_AR[status]} · المراجعة القادمة: ${rr.next <= L.today() ? "اليوم" : esc(fmt(rr.next))}</p>` : "";
    const modes = seg("mode", ["تدرّب", "سمِّع بصوتك"], mode === "practice" ? 0 : 1, "mode", "dark");
    if (mode === "practice") {
      const lv = ui.level ?? 1, m = L.mask(wordsOf(h).length, lv, h.cut), shown = ui.shown || new Set();
      return `${state}${modes}${seg("hide", HIDE, lv - 1, "level")}
        ${textOf(h, (i) => (shown.has(i) ? "shown" : m[i]))}
        <p class="tip">اقرأ بصوتك، والمس الكلمة المخفية لتكشفها.</p>
        <div class="btns"><button class="btn block" data-act="mode" data-v="1">${ico("mic")}إلى التسميع</button></div>`;
    }
    const verdict = (good) => `<div class="btns two">${good
      ? `<button class="btn level" data-act="recite" data-ok="1">${ico("check", 2.4)}سليم</button><button class="btn soft" data-act="recite" data-ok="0">فيه خطأ</button>`
      : `<button class="btn" data-act="recite" data-ok="0">فيه خطأ</button><button class="btn soft" data-act="recite" data-ok="1">سليم</button>`}</div>`;
    const rd = reading(h), total = rd.W.length;
    if (ui.verdict) return `${state}${modes}${textOf(h, ui.listen ? folCls(rd) : () => "show")}<p class="note-ok" style="margin-top:14px">${esc(ui.verdict)}</p>${ui.after || ""}`;
    if (!SR()) {   // no speech service in this browser: recite aloud, then reveal and judge
      return `${state}${modes}${voiceOff ? `<p class="alert">${esc(voiceOff)}</p>` : ""}
        <p class="muted" style="margin-top:12px">سمِّع الحديث بصوت مسموع، لنفسك أو لصاحب يمسك الهاتف، ثم اكشف النص واحكم بنفسك.${voiceOff ? "" : " (التسميع بالصوت يعمل في كروم وإيدج على الجوال والحاسوب، وفي سفاري.)"}</p>
        ${textOf(h, (i) => (ui.reveal || i < h.cut ? "show" : "wait"))}
        ${ui.reveal ? verdict(true) : `<div class="btns"><button class="btn block" data-act="reveal">${ico("eye")}اكشف النص</button></div>`}`;
    }
    const L2 = ui.listen;
    const bar = `<div class="folbar" aria-hidden="true"><i id="fol-bar" style="width:${Math.round((100 * rd.live.ok) / total)}%"></i></div>`;
    let ctl;
    if (L2 && L2.done) {
      const c = rd.conf, pct = Math.round((100 * c.ok) / total), good = c.done && !c.miss && !L2.hints.size;
      const pick = (s) => c.st.map((x, k) => (x === s ? rd.W[k] : null)).filter(Boolean), missed = pick("miss"), forgiven = pick("fixed");
      ctl = `<div class="result"><div class="pct num">${pct}٪</div><div><b>${!c.done ? "توقف التسميع قبل آخر الحديث." : good && c.fixed ? "أتممت الحديث، وصحّحت ما فاتك." : good ? "أتممت الحديث دون خطأ." : "أتممت الحديث."}</b>
          <div class="small">${c.miss ? `فاتتك ${kalima(c.miss)}` : "لم تفتك كلمة"}${L2.hints.size ? ` · استعنت بالتلميح ${marra(L2.hints.size)}` : ""}${c.fixed ? ` · صحّحت ${kalima(c.fixed)}` : ""}${c.passes > 1 ? ` · سمّعته ${marra(c.passes)}` : ""}</div></div></div>
        ${missed.length ? `<div class="missed"><b>بقيت خطأً:</b>${missed.map((w) => `<span>${esc(w)}</span>`).join("")}</div>` : ""}
        ${forgiven.length ? `<div class="missed fixed"><b>صحّحتها، فراجعها:</b>${forgiven.map((w) => `<span>${esc(w)}</span>`).join("")}</div>` : ""}
        <p class="small" style="margin-top:10px">التعرف على الصوت قد يخطئ، والحكم لك.</p>${verdict(good)}
        <div class="btns"><button class="btn soft block" data-act="listen">${ico("mic")}أعد التسميع</button></div>`;
    } else if (L2 && L2.on) ctl = `<div class="listening"><span class="dot"></span>يستمع… <span class="small" id="fol-count">${num(rd.live.ok)} من ${num(total)}</span></div>
        <div class="recbar"><button class="btn" data-act="stopListen">${ico("stop")}انتهيت</button>
        <button class="iconbtn" data-act="hint" aria-label="ما الكلمة التالية؟" title="ما الكلمة التالية؟">${ico("bulb")}</button>
        <button class="iconbtn ${ui.peek ? "on" : ""}" data-act="peek" aria-label="أظهر النص باهتًا" title="أظهر النص باهتًا">${ico("eye")}</button></div>`;
    else ctl = `<div class="recbar"><button class="btn" data-act="listen">${ico("mic")}ابدأ التسميع</button>
        <button class="iconbtn ${ui.peek ? "on" : ""}" data-act="peek" aria-label="أظهر النص باهتًا" title="أظهر النص باهتًا">${ico("eye")}</button></div>
        <p class="tip">سمِّع من أول الحديث، فتظهر كل كلمة حين تقولها. ولك أن تعيد عبارة أو الحديث كله، فيتابعك الموقع: ما صحّحته يُغفر ويبقى بالأصفر لتراجعه، وما أخطأته يبقى أحمر. وعند آخر الحديث تظهر النتيجة. يحوّل المتصفح صوتك إلى نص بخدمته (Google في كروم وإيدج، وApple في سفاري) أثناء التسميع فقط.</p>`;
    return `${state}${modes}${bar}${textOf(h, folCls(rd))}${L2 && L2.err ? `<p class="alert">${esc(L2.err)}</p>` : ""}${ctl}`;
  }

  function hadith(n, stage) {
    const h = H[n - 1]; if (!h) return notFound();
    if (st.level && n > st.level) return `<section class="page"><a class="back" href="#/list">→ الأحاديث</a><h1>الحديث ${num(n)}</h1>
      <p class="muted" style="margin-top:12px">هذا الحديث خارج ${esc(lvName())}.</p>
      <div class="btns"><a class="btn" href="#/settings">غيّر المستوى</a></div></section>`;
    const r = st.h[n] || { stage: 0 }, status = L.status(st, n), memd = status === "mem" || status === "firm";
    if (stage == null || isNaN(stage)) stage = memd ? L.LAST : r.stage;
    const cur = Math.max(0, Math.min(L.LAST, stage));
    const stages = seg("stage" + n, L.STAGES.map((s, i) => ({ label: s, done: i < r.stage || memd })), cur, "stage");
    let body;
    if (cur === 0) {
      body = `${textOf(h, () => "show")}<div class="meta"><span>${esc(h.attr)}</span>${h.grade ? `<span>${esc(h.grade)}</span>` : ""}</div>
        <div class="btns"><button class="btn block" data-act="advance" data-s="1">إلى الفهم</button></div>`;
    } else if (cur === 1) {
      // Short and whole: complete sentences from the start of the source's explanation (h.brief, verbatim), and its first
      // three benefits. The full explanation stays at the source, one tap away from the source line.
      const src = `<a class="srclink" href="${esc(h.url)}" target="_blank" rel="noopener">المصدر: ${esc(S.name)} ${ico("open", 2)}</a>`;
      body = `<div class="expl"><h3>المعنى باختصار</h3><p>${esc(h.brief)}</p>${src}</div>
        ${h.hints.length ? `<div class="expl"><h3>من فوائد الحديث</h3><ul>${h.hints.slice(0, 3).map((x) => `<li>${esc(x)}</li>`).join("")}</ul>${src}</div>` : ""}
        <div class="btns"><button class="btn block" data-act="advance" data-s="2">إلى الحفظ</button></div>`;
    } else {
      body = memorise(h, n, status);
    }
    const from = prevStage && prevStage.n === n ? prevStage.s : cur;
    prevStage = { n, s: cur };
    return `<section class="${from === cur ? "page" : ""}"><a class="back" href="#/list">→ الأحاديث</a>
      <div class="hhead"><h1>الحديث ${num(n)}</h1><div class="who">${esc(h.who)}${h.rajab ? " · من زيادات ابن رجب" : ""}</div></div>
      ${stages}<div class="page">${body}</div></section>`;
  }

  // Speech: start, follow live (without re-rendering the page), stop.
  function stopRec() { if (ui.listen && ui.listen.rec) { ui.listen.on = false; try { ui.listen.rec.abort(); } catch (e) { /* already stopped */ } } }
  function liveUpdate() {
    const h = H[+route().a - 1], me = ui.listen; if (!h || !me) return;
    const rd = reading(h), cls = folCls(rd), total = rd.W.length;
    $app.querySelectorAll(".text .w[data-i]").forEach((el) => { el.className = "w " + cls(+el.dataset.i); });
    const c = document.getElementById("fol-count"); if (c) c.innerHTML = `${num(rd.live.ok)} من ${num(total)}`;
    const b = document.getElementById("fol-bar"); if (b) b.style.width = Math.round((100 * rd.live.ok) / total) + "%";
    if (rd.conf.miss > me.lastMiss) { tone("miss"); buzz(45); }   // a soft tone and a buzz the moment a word is missed
    me.lastMiss = rd.conf.miss;
    const cur = $app.querySelector(".text .w.cur");   // keep the reader's place on screen in long hadith
    if (cur) { const r = cur.getBoundingClientRect(); if (r.top < 90 || r.bottom > innerHeight - 160) cur.scrollIntoView({ block: "center", behavior: "smooth" }); }
    if (rd.conf.done && me.on) act.stopListen();   // the end of the hadith: stop and show the result
  }

  // ---------- activities ----------
  const ACTS = [
    ["num", "بالرقم", "نعطيك رقم حديث، فتذكّر أوله وراويه"],
    ["open", "بالطَّرَف", "نعطيك أول الحديث، فاختر رقمه"],
    ["who", "من الراوي؟", "نعطيك أول الحديث، فاختر راويه"],
    ["order", "رتّب الحديث", "ابنِ أول الحديث من مقاطعه"],
    ["fill", "أكمل الكلمة", "اختر الكلمة الناقصة"],
  ];
  const KIND = Object.fromEntries(ACTS.map(([k, t]) => [k, t]));
  const ICO = { num: "hash", open: "quote", who: "user", order: "order", fill: "fill" };
  const HOW = {
    num: "نعطيك رقم حديث من مستواك. تذكّر في نفسك أوله وراويه، ثم اكشف الجواب وقيّم نفسك بصدق.",
    open: "نعطيك أول الحديث، فاختر رقمه كما في الكتاب.",
    who: "نعطيك أول الحديث، فاختر الصحابي الذي رواه.",
    order: "المس المقاطع بترتيبها الصحيح لتبني أول الحديث.",
    fill: "في الحديث كلمة ناقصة، فاختر الصحيحة.",
  };
  function pool() {
    const M = mine(), mem = M.filter((h) => isMem(h.n)), seen = M.filter((h) => L.status(st, h.n) !== "none");
    return mem.length >= 3 ? mem : seen.length >= 3 ? seen : M.slice(0, 3);
  }
  function currentQ() {
    if (ui.practice) return { q: ui.practice };
    const day = L.today();
    if (!st.daily || st.daily.day !== day || st.daily.level !== N()) { st.daily = L.daily(st, mine(), day); save(); }
    st.daily.res ||= [];
    return st.daily.i >= st.daily.qs.length ? { done: true } : { q: st.daily.qs[st.daily.i] };
  }
  function qView(q) {
    const h = H[q.n - 1], a = ui.ans;
    const openBtn = `<a class="btn soft block" href="#/h/${h.n}">${ico("open")}افتح الحديث ${num(h.n)}</a>`;
    const answer = `<div class="answer"><div class="open">${esc(h.open)}…</div><div class="who">الحديث ${num(h.n)} · ${esc(h.who)}</div></div>`;
    const nextBtn = `<div class="btns two"><button class="btn" data-act="qnext">التالي</button>${openBtn}</div>`;
    if (q.type === "num") return `<div class="qbig num">${q.n}</div>
      ${a ? `${answer}<div class="btns two"><button class="btn level" data-act="qscore" data-ok="1">${ico("check", 2.4)}عرفته</button><button class="btn soft" data-act="qscore" data-ok="0">لم أعرفه</button></div><div class="btns">${openBtn}</div>`
          : `<div class="btns"><button class="btn block" data-act="qreveal">${ico("eye")}اكشف الجواب</button></div>`}`;
    if (q.type === "open" || q.type === "who") {
      const right = q.type === "open" ? q.n : h.who;
      return `<div class="qopen">${esc(h.open)}…</div>
        <div class="opts">${q.opts.map((o, i) => `<button data-act="qpick" data-i="${i}" ${a ? "disabled" : ""} class="${a ? (o === right ? "right" : a.pick === i ? "wrong" : "") : ""}">${q.type === "open" ? num(o) : esc(o)}</button>`).join("")}</div>
        ${a ? `<p class="note-ok" style="margin-top:12px">${a.ok ? "أحسنت." : "الصواب معلَّم باللون."}</p>${nextBtn}` : ""}`;
    }
    if (q.type === "fill") {
      const w = L.bodyWords(h);
      const line = w.slice(q.from, q.to).map((x, k) => (q.from + k === q.idx ? (a ? `<b>${esc(x)}</b>` : "……") : esc(x))).join(" ");
      return `<div class="qopen">${q.from > 0 ? "… " : ""}${line}${q.to < w.length ? " …" : ""}</div>
        <div class="opts">${q.opts.map((o, i) => `<button data-act="qpick" data-i="${i}" ${a ? "disabled" : ""} class="${a ? (o === q.ans ? "right" : a.pick === i ? "wrong" : "") : ""}">${esc(o)}</button>`).join("")}</div>
        ${a ? `<p class="note-ok" style="margin-top:12px">${a.ok ? "أحسنت." : "الصواب معلَّم باللون."}</p>${nextBtn}` : ""}`;
    }
    // order
    const built = ui.built || [], full = built.length === q.parts.length, ok = full && built.every((v, i) => v === i);
    return `<p class="small" style="margin-top:8px">الحديث ${num(h.n)} · ${esc(h.who)}</p><div class="built">${built.map((i) => esc(q.parts[i])).join(" ") || '<span class="small">…</span>'}</div>
      <div class="chips">${q.order.map((i) => `<button data-act="chip" data-i="${i}" ${built.includes(i) ? 'class="used" disabled' : ""}>${esc(q.parts[i])}</button>`).join("")}</div>
      ${full ? `<p class="note-ok" style="margin-top:12px">${ok ? "ترتيب صحيح، أحسنت." : "في الترتيب خطأ."}</p><div class="btns two">${ok ? "" : `<button class="btn soft" data-act="rebuild">أعد الترتيب</button>`}<button class="btn" data-act="qscore" data-ok="${ok ? 1 : 0}">التالي</button></div>` : ""}`;
  }
  function activities() {
    if (!st.level) return chooser();
    const c = currentQ(), d = st.daily;
    const dots = ui.practice ? "" : `<span class="dots">${d.qs.map((_, k) => `<i class="${k < d.res.length ? (d.res[k] ? "good" : "bad") : k === d.i ? "cur" : ""}"></i>`).join("")}</span>`;
    let card;
    if (c.done) {
      const s = d.res.filter(Boolean).length;
      card = `<div class="card qcard rise"><div class="qtop"><b>تحدي اليوم</b>${dots}</div><div class="cheer"><div class="score num">${s} / ${d.qs.length}</div>
        <p class="muted">${s >= 4 ? "أحسنت! عُد غدًا لتحدٍّ جديد." : "أتممت تحدي اليوم. عُد غدًا لتحدٍّ جديد."}</p></div></div>`;
    } else {
      const t = c.q.type;
      card = `<div class="card qcard rise"><div class="qtop"><b>${ui.practice ? "تدريب" : "تحدي اليوم"}</b>${dots}</div>
        <div class="qtype c-${t}"><span class="ico">${ico(ICO[t])}</span><b>${KIND[t]}</b></div><p class="how">${HOW[t]}</p>
        ${qView(c.q)}${ui.practice ? `<div class="btns"><button class="btn soft small" data-act="qclose">عودة إلى تحدي اليوم</button></div>` : ""}</div>`;
    }
    return `<section class="page"><h1>الأنشطة</h1><p class="sub">أسئلة من أحاديث ${esc(lvName())}، كما تسأل لجنة التسميع.</p>${card}
      <h2>تدرّب على نوع واحد</h2><div class="acts">${ACTS.map(([k, t, dd], i) => `<button class="rise c-${k}" style="--i:${i}" data-act="practice" data-t="${k}"><span class="ico">${ico(ICO[k])}</span><b>${t}</b><span>${dd}</span></button>`).join("")}</div></section>`;
  }

  // ---------- settings ----------
  function settings() {
    return `<section class="page"><h1>الإعدادات</h1>
      <div class="group" id="level"><h2>المستوى</h2>${levelPicks()}</div>
      <div class="group" id="install"><h2>التطبيق على جوالك</h2>${installHow()}</div>
      <div class="group"><h2>المظهر</h2>${seg("theme", ["فاتح", "داكن"], st.theme === "dark" ? 1 : 0, "theme")}</div>
      <div class="group"><h2>المصادر</h2><div class="srcs">
        <div class="src-item"><b>نص الأحاديث وتشكيلها، والشرح، وفوائد الحديث</b><span>${esc(S.name)} (${esc(S.site)})، كما وردت فيها دون تغيير، وفق شروط استعمالها. ويُعرض من الشرح أوله بجمل كاملة، والشرح كاملًا في الموسوعة.</span>
          <a class="btn soft small" href="${esc(S.url)}" target="_blank" rel="noopener">${ico("open")}زيارة الموسوعة</a></div>
        ${C.text ? `<div class="src-item"><b>المتن الذي تسمّع به لجنة المسابقة</b><span>${esc(C.text.name)}. يختلف لفظه في بعض الأحاديث عن لفظ التطبيق، فالمعتمد في المسابقة لفظ كتاب الوزارة، فراجعه قبل التسميع أمام اللجنة.</span>
          <a class="btn soft small" href="${esc(C.text.url)}" target="_blank" rel="noopener">${ico("open")}فتح المتن (PDF)</a></div>` : ""}
        <div class="src-item"><b>عدد الأحاديث</b><span>الأربعون النووية اثنان وأربعون حديثًا، سمّاها جامعها الإمام النووي «الأربعين»، وزاد عليها ابن رجب الحنبلي ثمانية أحاديث في «جامع العلوم والحكم» فصارت خمسين (مقدمة جامع العلوم والحكم).</span></div>
        <div class="src-item"><b>الخط</b><span>IBM Plex Sans Arabic، برخصة SIL Open Font License 1.1.</span></div>
      </div></div>
      <div class="group"><h2>الخصوصية</h2><p class="muted">لا حسابات ولا خادم. يُحفظ تقدمك على هذا الجهاز وحده: مستواك، ومرحلة كل حديث، وتواريخ الحفظ والمراجعة، والأيام المتتالية. لا يُرسل شيء إلى الفريق ولا إلى غيره، ولا يُطلب اسم ولا بريد. وإذا اخترت «سمِّع بصوتك»، يحوّل المتصفح صوتك إلى نص بخدمته (Google في كروم وإيدج، وApple في سفاري) أثناء التسميع فقط.</p></div>
      <div class="group"><h2>نقل التقدم إلى جهاز آخر</h2><p class="muted">انسخ الرمز هنا، ثم الصقه في التطبيق على الجهاز الآخر.</p>
        <div class="btns"><button class="btn soft" data-act="export">انسخ رمز تقدمك</button></div>
        ${ui.code ? `<textarea class="code" readonly aria-label="رمز تقدمك" style="margin-top:10px">${esc(ui.code)}</textarea>` : ""}
        <label class="small" for="imp" style="display:block;margin-top:14px">ألصق رمزًا من جهاز آخر</label><textarea id="imp" class="code"></textarea>
        <div class="btns"><button class="btn soft" data-act="import">افتح التقدم من الرمز</button></div>${ui.msg ? `<p class="note-ok" style="margin-top:10px">${esc(ui.msg)}</p>` : ""}</div>
      <div class="group"><h2>ابدأ من جديد</h2><div class="btns"><button class="btn soft" data-act="reset">امحُ تقدمي على هذا الجهاز</button></div></div>
      <div class="group"><h2>إخلاء المسؤولية</h2><div class="src-item"><span>
        هذا التطبيق وسيلة تطوعية من فريق ومن أحياها للمساعدة على حفظ الأحاديث ومراجعتها، ويُقدَّم كما هو دون أي ضمان.<br>
        • نصوص الأحاديث وشروحها منقولة من مصدرها كما وردت فيه، والمعتمد في المسابقة متن اللجنة المطبوع.<br>
        • التعرف على الصوت تقوم به خدمة المتصفح وقد يخطئ، والحكم الأخير للمستخدم وللجنة التحكيم.<br>
        • التقدم محفوظ على جهاز المستخدم وحده، وقد يضيع بمسح بيانات المتصفح أو تغيير الجهاز، فليحتفظ المستخدم برمز النقل.<br>
        • لا يتحمل الفريق مسؤولية أي ضرر مباشر أو غير مباشر، ولا فقدان للبيانات، ولا أي مشكلة تنشأ عن استعمال التطبيق أو تعذّر استعماله، والاستعمال على مسؤولية المستخدم.
      </span></div></div>
      <footer class="legal"><img src="assets/${st.theme === "dark" ? "lockup-bone" : "lockup-ink"}.png" alt="ومن أحياها">
        © 2026 ومن أحياها، لجنة الموارد البشرية، جامعة قطر. جميع الحقوق محفوظة.<br>الإصدار 1.0</footer></section>`;
  }

  const notFound = () => `<section class="page"><h1>الصفحة غير موجودة</h1><div class="btns"><a class="btn" href="#/">إلى الرئيسة</a></div></section>`;

  // ---------- router ----------
  function route() { const p = (location.hash.replace(/^#\/?/, "") || "").split("/"); return { page: p[0] || "home", a: p[1], b: p[2] }; }
  function placeNotch() {
    const wrap = $nav.querySelector(".wrap"), on = $nav.querySelector("a.on"), bub = $nav.querySelector(".bubble");
    if (!on) { wrap.style.setProperty("--x", "-90px"); return; }
    wrap.style.setProperty("--x", on.offsetLeft + on.offsetWidth / 2 + "px");
    if (bub.dataset.tab !== on.dataset.tab) { bub.innerHTML = on.querySelector("svg").outerHTML; bub.dataset.tab = on.dataset.tab; }
    if (!wrap.classList.contains("ready")) requestAnimationFrame(() => wrap.classList.add("ready"));
  }
  function render() {
    applyTheme();
    const r = route();
    document.body.dataset.level = st.level || "";
    const view = { home, list, act: activities, settings, about: settings, level: settings, comp: home }[r.page];
    $app.innerHTML = r.page === "h" ? hadith(+r.a, r.b === undefined ? null : +r.b) : view ? view() : notFound();
    $side.innerHTML = st.level ? `<button class="lvlchip" data-act="goLevel">${esc(lvName())}</button>` : "";
    const sh = document.getElementById("sheet"), card = r.page === "home" ? installCard() : "";
    if (!card) sh.innerHTML = ""; else if (!sh.firstElementChild || ui.installHow) sh.innerHTML = card;
    const tab = { home: "home", list: "list", h: "list", act: "act", settings: "settings", about: "settings", level: "settings", comp: "home" }[r.page];
    $nav.querySelectorAll("a").forEach((a) => a.classList.toggle("on", a.dataset.tab === tab));
    placeNotch();
    $app.querySelectorAll(".seg[data-to]").forEach((el) => requestAnimationFrame(() => requestAnimationFrame(() => el.style.setProperty("--i", el.dataset.to))));
  }
  window.addEventListener("hashchange", () => { stopRec(); ui = {}; render(); scrollTo(0, 0); });
  addEventListener("resize", placeNotch);
  addEventListener("scroll", () => $head.classList.toggle("scrolled", scrollY > 4), { passive: true });

  // ---------- events ----------
  const go = (hash) => { location.hash = hash; };
  const act = {
    setLevel(b) { const n = +b.dataset.n; if (L.LEVELS.includes(n)) { st.level = n; st.daily = null; save(); ui = {}; if (route().page === "settings") render(); else if (location.hash === "#/" || location.hash === "") render(); else go("#/"); } },
    goLevel() { go("#/settings"); },
    install() { if (!installEvt) return; installEvt.prompt(); installEvt.userChoice.finally(() => { installEvt = null; st.installSeen = true; save(); render(); }); },
    installHow() { ui.installHow = true; render(); },
    installLater() { st.installSeen = true; save(); const sh = document.getElementById("sheet"); sh.classList.add("closing"); setTimeout(() => { sh.classList.remove("closing"); sh.innerHTML = ""; }, 260); },
    theme(b) { st.theme = b.dataset.v === "1" ? "dark" : "light"; save(); render(); },
    stage(b) { const n = +route().a; go(`#/h/${n}/${b.dataset.v}`); },
    advance(b) { const n = +route().a; L.setStage(st, n, +b.dataset.s, L.today()); save(); go(`#/h/${n}/${b.dataset.s}`); },

    level(b) { ui.level = Math.max(1, Math.min(3, +b.dataset.v + 1)); ui.shown = null; render(); },
    show(b) { (ui.shown ||= new Set()).add(+b.dataset.i); const el = $app.querySelector(`.w[data-i="${b.dataset.i}"]`); if (el) { el.className = "w shown"; el.removeAttribute("role"); } },
    reveal() { ui.reveal = true; render(); },
    mode(b) { stopRec(); ui = { mode: b.dataset.v === "1" ? "recite" : "practice", level: ui.level }; render(); },
    peek() { ui.peek = !ui.peek; if (ui.listen && ui.listen.on) { liveUpdate(); $app.querySelectorAll('[data-act="peek"]').forEach((x) => x.classList.toggle("on", ui.peek)); } else render(); },
    hint() { const me = ui.listen, h = H[+route().a - 1]; if (!me || !h) return; const rd = reading(h); if (rd.live.pos < rd.W.length) me.hints.add(rd.live.pos); liveUpdate(); },
    listen() {
      stopRec(); audio();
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
      const n = +route().a, res = L.recite(st, n, b.dataset.ok === "1", L.today()); save();
      const rr = st.h[n], when = rr.next ? fmt(rr.next) : "";
      if (ui.listen) stopRec();
      ui.verdict = { memorised: `حُفظ الحديث. موعد مراجعته ${when}.`, reviewed: `أحسنت. المراجعة القادمة ${when}.`, firm: "أتقنت الحديث. راجعه متى شئت.",
        early: `تسميع إضافي، وموعد مراجعته ${when}.`, practise: "لا بأس. تدرّب قليلًا ثم سمِّع.", again: `سيعود إليك للمراجعة ${when}.` }[res];
      ui.after = res === "practise"
        ? `<div class="btns two"><button class="btn" data-act="mode" data-v="0">إلى التدريب</button><button class="btn soft" data-act="listen">أعد التسميع</button></div>`
        : `<div class="btns"><a class="btn block" href="#/">إلى الرئيسة</a></div>`;
      if (res === "memorised" || res === "firm") { tone("good"); buzz(20); }
      render();
    },
    practice(b) { const r = L.rng(String(Date.now())), p = pool(); ui = { practice: L.question(b.dataset.t, p[Math.floor(r() * p.length)], mine(), r) }; render(); scrollTo({ top: 0, behavior: "smooth" }); },
    qclose() { ui = {}; render(); },
    qreveal() { ui.ans = { shown: true }; render(); },
    qpick(b) {
      const q = currentQ().q, o = q.opts[+b.dataset.i], ok = q.type === "open" ? o === q.n : q.type === "who" ? o === H[q.n - 1].who : o === q.ans;
      ui.ans = { pick: +b.dataset.i, ok }; tone(ok ? "good" : "miss"); if (!ok) buzz(35);
      if (!ui.practice) { st.daily.res.push(ok); st.daily.score += ok ? 1 : 0; } save(); render();
    },
    qscore(b) { const ok = b.dataset.ok === "1"; if (!ui.practice) { st.daily.res.push(ok); st.daily.score += ok ? 1 : 0; } if (ok) tone("good"); act.qadvance(); },
    qnext() { act.qadvance(); },
    qadvance() { if (ui.practice) { act.practice({ dataset: { t: ui.practice.type } }); return; } st.daily.i += 1; L.touch(st, L.today()); save(); ui = {}; render(); },
    chip(b) { (ui.built ||= []).push(+b.dataset.i); render(); },
    rebuild() { ui.built = []; render(); },
    export() { ui.code = L.encode(st); render(); navigator.clipboard?.writeText(ui.code).then(() => { ui.msg = "نُسخ الرمز."; render(); }, () => {}); },
    import() { const s = L.decode(document.getElementById("imp").value); if (s) { st = s; save(); ui = { msg: "فُتح التقدم من الرمز." }; } else ui = { msg: "الرمز غير صحيح." }; render(); },
    reset() { if (confirm("سيُمحى تقدمك على هذا الجهاز. هل أنت متأكد؟")) { const t = st.theme; st = L.newState(); st.theme = t; save(); ui = { msg: "بدأت من جديد." }; go("#/"); render(); } },
  };
  document.addEventListener("click", (e) => { const b = e.target.closest("[data-act]"); if (b && act[b.dataset.act]) { e.preventDefault(); act[b.dataset.act](b); } });
  document.addEventListener("keydown", (e) => { const b = e.target.closest?.('[role="button"][data-act]'); if (b && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); act[b.dataset.act](b); } });

  render();
})();
