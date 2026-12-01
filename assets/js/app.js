/* رادار — سلوك مشترك لكل الصفحات
   - تخزين آمن للتقدّم (يعمل حتى لو كان التخزين معطّلًا أو في التصفح الخاص)
   - قائمة التنقل على الشاشات الصغيرة
   - شريط التقدّم وعلامات الإنجاز
   - احترام إعداد «تقليل الحركة»
   لا يجمع الموقع أي بيانات شخصية، ولا يرسل شيئًا إلى أي خدمة خارجية. */
(function () {
  "use strict";

  var KEY = "radar-progress-v2";
  var STATIONS = [
    { id: "topic1",   label: "معايير RADAR" },
    { id: "topic2",   label: "المعلومات المضللة" },
    { id: "activity", label: "النشاط التطبيقي" },
    { id: "quiz",     label: "التقويم" }
  ];

  /* ---------- التخزين الآمن ---------- */
  var memory = {};
  var persistent = false;
  var store = null;
  try {
    store = window.localStorage;
    var probe = "__radar_probe__";
    store.setItem(probe, "1");
    store.removeItem(probe);
    persistent = true;
  } catch (e) {
    store = null;
    persistent = false;
  }

  function read() {
    if (!persistent) return memory;
    try {
      var raw = store.getItem(KEY);
      var parsed = raw ? JSON.parse(raw) : {};
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch (e) {
      return memory;
    }
  }
  function write(state) {
    memory = state;
    if (!persistent) return;
    try { store.setItem(KEY, JSON.stringify(state)); }
    catch (e) { persistent = false; showStorageNote(); }
  }

  function toArabicDigits(n) {
    return String(n).replace(/\d/g, function (d) { return "٠١٢٣٤٥٦٧٨٩"[+d]; });
  }

  var reduceMotionQuery = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;

  window.Radar = {
    ar: toArabicDigits,
    get: function (key) { return read()[key]; },
    state: read,
    set: function (key, value) {
      var s = read();
      s[key] = value === undefined ? true : value;
      write(s);
      renderProgress();
    },
    remove: function (key) {
      var s = read(); delete s[key]; write(s); renderProgress();
    },
    complete: function (station) { window.Radar.set("done-" + station, true); },
    isDone: function (station) { return !!read()["done-" + station]; },
    reset: function () { write({}); },
    persistent: function () { return persistent; },
    reducedMotion: function () { return !!(reduceMotionQuery && reduceMotionQuery.matches); },
    stations: STATIONS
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

  /* ---------- التقدّم ---------- */
  function showStorageNote() {
    var note = document.getElementById("storage-note");
    if (note) {
      note.hidden = false;
      note.textContent = "تنبيه: متصفحك لا يسمح بالحفظ، فسيضيع تقدّمك عند إغلاق الصفحة.";
    }
  }

  function renderProgress() {
    var s = read(), done = 0;
    STATIONS.forEach(function (st) {
      var ok = !!s["done-" + st.id];
      if (ok) done++;
      document.querySelectorAll('[data-station="' + st.id + '"]').forEach(function (el) {
        el.classList.toggle("done", ok);
        var sr = el.querySelector(".sr-status");
        if (sr) sr.textContent = ok ? " (مكتمل)" : "";
      });
    });
    var pct = Math.round((done / STATIONS.length) * 100);
    var bar = document.querySelector(".progress-bar");
    if (bar) {
      bar.querySelector("span").style.width = pct + "%";
      bar.setAttribute("aria-valuenow", String(pct));
      bar.setAttribute("aria-valuetext", "أنجزت " + toArabicDigits(done) + " من " + toArabicDigits(STATIONS.length) + " محطات");
    }
    var label = document.getElementById("progress-text");
    if (label) label.textContent = "أنجزت " + toArabicDigits(done) + " من " + toArabicDigits(STATIONS.length) + " محطات";
  }

  /* ---------- زر «أنهيت هذا الدرس» ---------- */
  document.querySelectorAll("[data-complete]").forEach(function (btn) {
    var station = btn.getAttribute("data-complete");
    var msg = document.getElementById(btn.getAttribute("aria-describedby") || "");
    function paint() {
      var ok = window.Radar.isDone(station);
      btn.classList.toggle("is-done", ok);
      btn.setAttribute("aria-pressed", ok ? "true" : "false");
      btn.textContent = ok ? "✓ سُجّل إنهاؤك لهذا الدرس" : "أنهيت هذا الدرس";
      if (msg) msg.hidden = !ok;
    }
    btn.addEventListener("click", function () {
      if (window.Radar.isDone(station)) window.Radar.remove("done-" + station);
      else window.Radar.complete(station);
      paint();
    });
    paint();
  });

  /* ---------- إعادة الضبط ---------- */
  var resetBtn = document.getElementById("reset-progress");
  if (resetBtn) {
    resetBtn.addEventListener("click", function () {
      if (window.confirm("هل تريد مسح تقدّمك والبدء من جديد؟")) { window.Radar.reset(); window.location.reload(); }
    });
  }

  /* ---------- الحركة ---------- */
  function applyMotionPreference() {
    var reduce = window.Radar.reducedMotion();
    document.querySelectorAll("svg[data-animated]").forEach(function (svg) {
      if (typeof svg.pauseAnimations !== "function") return;
      if (reduce) { svg.pauseAnimations(); svg.setCurrentTime(1.2); }
      else svg.unpauseAnimations();
    });
  }
  if (reduceMotionQuery) {
    if (reduceMotionQuery.addEventListener) reduceMotionQuery.addEventListener("change", applyMotionPreference);
    else if (reduceMotionQuery.addListener) reduceMotionQuery.addListener(applyMotionPreference);
  }

  function reveal() {
    var els = document.querySelectorAll(".reveal");
    if (window.Radar.reducedMotion() || !("IntersectionObserver" in window)) {
      els.forEach(function (e) { e.classList.add("in"); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
      });
    }, { threshold: 0.08, rootMargin: "0px 0px -40px 0px" });
    els.forEach(function (e) { io.observe(e); });
    // ضمان: لا يبقى أي محتوى مخفيًا لأكثر من ثانيتين
    setTimeout(function () { els.forEach(function (e) { e.classList.add("in"); }); }, 2000);
  }

  if (!persistent) showStorageNote();
  renderProgress();
  applyMotionPreference();
  reveal();
})();
