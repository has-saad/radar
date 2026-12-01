/* منصة رادار — سلوك مشترك لكل الصفحات
   - تخزين آمن للتقدّم على الجهاز فقط (يعمل حتى لو كان التخزين معطّلًا أو في التصفح الخاص)
   - حساب حالة الوحدات ونسب إنجاز الدورات والمسارات
   - قائمة التنقل على الشاشات الصغيرة، واحترام إعداد «تقليل الحركة»
   لا تجمع المنصة أي بيانات شخصية، ولا ترسل شيئًا إلى أي خدمة خارجية. */
(function () {
  "use strict";

  var KEY = "radar-platform-v3";
  var D = window.RADAR_DATA || { COURSES: [], PATHS: [], PASS_RATIO: 2 / 3 };

  /* ---------- التخزين الآمن ---------- */
  var memory = {};
  var persistent = false;
  var store = null;
  try {
    store = window.localStorage;
    store.setItem("__radar_probe__", "1");
    store.removeItem("__radar_probe__");
    persistent = true;
  } catch (e) { store = null; persistent = false; }

  function read() {
    if (!persistent) return memory;
    try {
      var raw = store.getItem(KEY);
      var parsed = raw ? JSON.parse(raw) : {};
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch (e) { return memory; }
  }
  function write(state) {
    memory = state;
    if (!persistent) return;
    try { store.setItem(KEY, JSON.stringify(state)); }
    catch (e) { persistent = false; showStorageNote(); }
  }

  function ar(n) { return String(n).replace(/\d/g, function (d) { return "٠١٢٣٤٥٦٧٨٩"[+d]; }); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }

  /* ---------- نموذج التقدّم ---------- */
  function unitKey(c, u) { return "u:" + c + ":" + u; }
  /* تنقية بيانات الوحدة المقروءة من التخزين قبل استخدامها في الواجهة:
     الأرقام تُحوَّل إلى أعداد صحيحة، والإجابات إلى مصفوفة أعداد أو null،
     حتى لا تصل قيمة معدّلة يدويًا في localStorage إلى innerHTML نصًّا. */
  function int(v) { var n = Number(v); return isFinite(n) ? Math.max(0, Math.floor(n)) : undefined; }
  function getUnit(c, u) {
    var raw = read()[unitKey(c, u)];
    if (!raw || typeof raw !== "object") return {};
    var st = {};
    if (raw.read) st.read = true;
    if (raw.activity) st.activity = true;
    if (raw.passed === true) st.passed = true;
    else if (raw.passed === false) st.passed = false;
    ["last", "best", "attempts"].forEach(function (k) { if (raw[k] !== undefined) { var n = int(raw[k]); if (n !== undefined) st[k] = n; } });
    // الإجابة الصالحة رقم خيار صحيح من ٠ إلى ٣ فقط؛ وما عداه (مثل "" أو نص) يصبح null
    if (Array.isArray(raw.answers)) st.answers = raw.answers.map(function (a) { return (typeof a === "number" && a % 1 === 0 && a >= 0 && a <= 3) ? a : null; });
    return st;
  }
  function setUnit(c, u, patch) {
    var s = read(), k = unitKey(c, u), cur = s[k] || {};
    Object.keys(patch).forEach(function (p) { cur[p] = patch[p]; });
    s[k] = cur; write(s); renderProgress();
  }
  /* معيار الإكمال:
     - الاختبار العادي: الإجابة الصحيحة عن ثلثي الأسئلة على الأقل.
     - الاختبار المرتبط بأهداف (الختامي): تحقق معيار الإتقان (٨٠٪) في كل هدف على حدة. */
  var MASTERY = D.MASTERY_RATIO || 0.8;
  function need(total, ratio) { return Math.ceil(total * ratio - 1e-9); }
  function hasObjectives(unit) { return !!(unit.quiz && unit.quiz.some(function (q) { return q.o; })); }
  function objectiveBreakdown(unit) {
    var per = {};
    unit.quiz.forEach(function (q) { if (q.o) { per[q.o] = per[q.o] || { total: 0 }; per[q.o].total++; } });
    Object.keys(per).forEach(function (k) { per[k].need = need(per[k].total, MASTERY); });
    return per;
  }
  function evaluate(unit, answers) {
    var total = unit.quiz.length, score = 0, per = hasObjectives(unit) ? objectiveBreakdown(unit) : null;
    if (per) Object.keys(per).forEach(function (k) { per[k].right = 0; });
    unit.quiz.forEach(function (q, i) {
      var ok = answers[i] === q.c;
      if (ok) score++;
      if (per && q.o && ok) per[q.o].right++;
    });
    var passed;
    if (per) {
      passed = true;
      Object.keys(per).forEach(function (k) { per[k].mastered = per[k].right >= per[k].need; if (!per[k].mastered) passed = false; });
    } else {
      passed = score >= need(total, D.PASS_RATIO);
    }
    return { score: score, total: total, per: per, passed: passed, needed: per ? null : need(total, D.PASS_RATIO) };
  }
  function unitStatus(courseId, unit) {
    var st = getUnit(courseId, unit.id);
    if (st.passed === true) return "done";
    // توافق مع تقدّم محفوظ قبل إضافة حقل passed (الاختبارات العادية فقط)
    if (st.passed === undefined && st.best !== undefined && unit.quiz && !hasObjectives(unit) &&
        st.best >= need(unit.quiz.length, D.PASS_RATIO)) return "done";
    if (st.read || st.last !== undefined || st.activity) return "progress";
    return "todo";
  }
  function courseProgress(course) {
    var done = 0, started = false;
    course.units.forEach(function (u) {
      var s = unitStatus(course.id, u);
      if (s === "done") done++;
      if (s !== "todo") started = true;
    });
    var total = course.units.length;
    return { done: done, total: total, pct: total ? Math.round((done / total) * 100) : 0, started: started, complete: done === total };
  }
  function pathProgress(path) {
    var done = 0, total = 0;
    path.courses.forEach(function (cid) {
      var c = D.course(cid); if (!c) return;
      var p = courseProgress(c); done += p.done; total += p.total;
    });
    return { done: done, total: total, pct: total ? Math.round((done / total) * 100) : 0 };
  }
  function overall() {
    var done = 0, total = 0;
    D.COURSES.forEach(function (c) { var p = courseProgress(c); done += p.done; total += p.total; });
    return { done: done, total: total, pct: total ? Math.round((done / total) * 100) : 0 };
  }
  function statusLabel(s) { return s === "done" ? "مكتملة" : s === "progress" ? "قيد التقدّم" : "لم تبدأ"; }

  var reduceQuery = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;

  window.Radar = {
    ar: ar, esc: esc,
    data: D,
    get: function (k) { return read()[k]; },
    set: function (k, v) { var s = read(); s[k] = v; write(s); renderProgress(); },
    getUnit: getUnit, setUnit: setUnit, unitStatus: unitStatus, statusLabel: statusLabel,
    evaluate: evaluate, hasObjectives: hasObjectives, objectiveBreakdown: objectiveBreakdown, need: need, MASTERY: MASTERY,
    courseProgress: courseProgress, pathProgress: pathProgress, overall: overall,
    reset: function () { write({}); },
    persistent: function () { return persistent; },
    reducedMotion: function () { return !!(reduceQuery && reduceQuery.matches); },
    param: function (name) {
      var m = new RegExp("[?&]" + name + "=([^&#]*)").exec(window.location.search);
      return m ? decodeURIComponent(m[1].replace(/\+/g, " ")) : null;
    },
    progressBar: function (pct, label) {
      return '<div class="pbar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct + '" aria-label="' + esc(label) + '"><span style="width:' + pct + '%"></span></div>';
    }
  };

  /* ---------- قائمة التنقل ---------- */
  var toggle = document.querySelector(".nav-toggle");
  var nav = document.getElementById("main-nav");
  function setMenu(open) {
    if (!toggle || !nav) return;
    nav.classList.toggle("open", open);
    toggle.setAttribute("aria-expanded", open ? "true" : "false");
  }
  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      var open = !nav.classList.contains("open");
      setMenu(open);
      if (open) { var first = nav.querySelector("a"); if (first) first.focus(); }
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && nav.classList.contains("open")) { setMenu(false); toggle.focus(); }
    });
    document.addEventListener("click", function (e) {
      if (nav.classList.contains("open") && !nav.contains(e.target) && !toggle.contains(e.target)) setMenu(false);
    });
    window.addEventListener("resize", function () { if (window.innerWidth > 920) setMenu(false); });
  }

  /* ---------- شريط التقدّم العام ---------- */
  function showStorageNote() {
    var note = document.getElementById("storage-note");
    if (note) { note.hidden = false; note.textContent = "تنبيه: متصفحك لا يسمح بالحفظ، فسيضيع تقدّمك عند إغلاق الصفحة."; }
  }
  function renderProgress() {
    var o = overall();
    var bar = document.querySelector(".progress-strip .progress-bar");
    if (bar) {
      bar.querySelector("span").style.width = o.pct + "%";
      bar.setAttribute("aria-valuenow", String(o.pct));
      bar.setAttribute("aria-valuetext", "أنجزت " + ar(o.done) + " من " + ar(o.total) + " وحدات");
    }
    var label = document.getElementById("progress-text");
    if (label) label.textContent = "تقدّمك في المنصة: " + ar(o.done) + " من " + ar(o.total) + " وحدات (" + ar(o.pct) + "٪)";
  }

  /* ---------- إعادة الضبط ---------- */
  var resetBtn = document.getElementById("reset-progress");
  if (resetBtn) {
    resetBtn.addEventListener("click", function () {
      if (window.confirm("هل تريد مسح كل تقدّمك في الدورات والبدء من جديد؟ لا يمكن التراجع عن ذلك.")) { window.Radar.reset(); window.location.reload(); }
    });
  }

  /* ---------- الحركة ---------- */
  function applyMotionPreference() {
    var reduce = window.Radar.reducedMotion();
    document.querySelectorAll("svg[data-animated]").forEach(function (svg) {
      if (typeof svg.pauseAnimations !== "function") return;
      if (reduce) { svg.pauseAnimations(); svg.setCurrentTime(1.2); } else svg.unpauseAnimations();
    });
  }
  if (reduceQuery) {
    if (reduceQuery.addEventListener) reduceQuery.addEventListener("change", applyMotionPreference);
    else if (reduceQuery.addListener) reduceQuery.addListener(applyMotionPreference);
  }
  window.Radar.reveal = function (root) {
    var els = (root || document).querySelectorAll(".reveal:not(.in)");
    if (window.Radar.reducedMotion() || !("IntersectionObserver" in window)) { els.forEach(function (e) { e.classList.add("in"); }); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } });
    }, { threshold: 0.06, rootMargin: "0px 0px -30px 0px" });
    els.forEach(function (e) { io.observe(e); });
    setTimeout(function () { els.forEach(function (e) { e.classList.add("in"); }); }, 1800);
  };

  if (!persistent) showStorageNote();
  renderProgress();
  applyMotionPreference();
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { window.Radar.reveal(); });
  else window.Radar.reveal();
})();
