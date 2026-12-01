/* رادار — سلوك مشترك: الترويسة، التنقل، تتبع التقدم */
(function () {
  "use strict";

  var PAGES = [
    { id: "home",     href: "index.html",    label: "الرئيسة" },
    { id: "topic1",   href: "topic1.html",   label: "١. معايير RADAR" },
    { id: "topic2",   href: "topic2.html",   label: "٢. المعلومات المضللة" },
    { id: "activity", href: "activity.html", label: "النشاط التطبيقي" },
    { id: "quiz",     href: "quiz.html",     label: "التقويم" },
    { id: "review",   href: "review.html",   label: "المراجعة" }
  ];
  var KEY = "radar-progress-v1";

  function load() {
    try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; }
  }
  function save(s) {
    try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* تصفح خاص: نتجاهل */ }
  }

  window.Radar = {
    state: load,
    mark: function (key, value) {
      var s = load(); s[key] = value === undefined ? true : value; save(s); renderProgress();
    },
    reset: function () { save({}); location.reload(); }
  };

  var current = document.body.getAttribute("data-page");

  function logo() {
    return '<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="18" fill="#1F3A5F"/>' +
      '<circle cx="20" cy="20" r="12" fill="none" stroke="#7FC4C8" stroke-width="1.5"/>' +
      '<circle cx="20" cy="20" r="6" fill="none" stroke="#7FC4C8" stroke-width="1.5"/>' +
      '<path d="M20 20 L20 2 A18 18 0 0 1 35.6 11 Z" fill="#2A7F86" opacity=".85"/>' +
      '<circle cx="27" cy="12" r="2.2" fill="#F2C14E"/></svg>';
  }

  function buildHeader() {
    var header = document.createElement("header");
    header.className = "site-header";
    var items = PAGES.map(function (p) {
      var cur = p.id === current ? ' aria-current="page"' : "";
      return '<li><a href="' + p.href + '" data-id="' + p.id + '"' + cur + '>' +
        '<span class="tick" aria-hidden="true">✓</span>' + p.label + "</a></li>";
    }).join("");
    header.innerHTML =
      '<div class="wrap">' +
        '<a class="brand" href="index.html">' + logo() +
          '<span>رادار<small>دليلك لتقويم مصادر المعلومات</small></span></a>' +
        '<button class="nav-toggle" aria-expanded="false" aria-controls="main-nav">☰ القائمة</button>' +
        '<nav class="main-nav" id="main-nav" aria-label="التنقل الرئيس"><ul>' + items + "</ul></nav>" +
      "</div>";
    document.body.insertBefore(header, document.body.firstChild);

    var strip = document.createElement("div");
    strip.className = "progress-strip";
    strip.innerHTML = '<div class="wrap"><span id="progress-label">تقدّمك في المسار</span>' +
      '<div class="progress-bar" role="progressbar" aria-label="نسبة إنجاز المسار" aria-valuemin="0" aria-valuemax="100"><span></span></div>' +
      '<span id="progress-pct">٠٪</span></div>';
    header.after(strip);

    var skip = document.createElement("a");
    skip.className = "skip"; skip.href = "#main"; skip.textContent = "تخطَّ إلى المحتوى";
    document.body.insertBefore(skip, document.body.firstChild);

    var toggle = header.querySelector(".nav-toggle");
    var nav = header.querySelector(".main-nav");
    toggle.addEventListener("click", function () {
      var open = nav.classList.toggle("open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
  }

  function buildFooter() {
    var f = document.createElement("footer");
    f.className = "site-footer";
    f.innerHTML = '<div class="wrap">' +
      "<div><strong>رادار</strong> — موقع تعليمي لتنمية مهارة تقويم مصادر المعلومات الرقمية.<br>" +
      "إعداد: [اسم الطالب الأول] و[اسم الطالب الثاني] — مقرر [اسم المقرر]، ١٤٤٨هـ / ٢٠٢٦م</div>" +
      '<div><a href="review.html#refs">المراجع</a> · <a href="#" id="reset-progress">إعادة ضبط التقدّم</a></div>' +
      "</div>";
    document.body.appendChild(f);
    f.querySelector("#reset-progress").addEventListener("click", function (e) {
      e.preventDefault();
      if (confirm("هل تريد مسح تقدّمك والبدء من جديد؟")) window.Radar.reset();
    });
  }

  function toArabicDigits(n) {
    return String(n).replace(/\d/g, function (d) { return "٠١٢٣٤٥٦٧٨٩"[d]; });
  }
  window.Radar.ar = toArabicDigits;

  function renderProgress() {
    var s = load();
    var done = 0;
    PAGES.forEach(function (p) {
      var a = document.querySelector('.main-nav a[data-id="' + p.id + '"]');
      var ok = p.id === "quiz" ? !!s.quizDone : p.id === "activity" ? !!s.activityDone : !!s["visit-" + p.id];
      if (ok) done++;
      if (a) a.classList.toggle("visited", ok);
    });
    var pct = Math.round((done / PAGES.length) * 100);
    var bar = document.querySelector(".progress-bar span");
    if (bar) {
      bar.style.width = pct + "%";
      bar.parentNode.setAttribute("aria-valuenow", pct);
      document.getElementById("progress-pct").textContent = toArabicDigits(pct) + "٪";
    }
  }

  function reveal() {
    var els = document.querySelectorAll(".reveal");
    if (!("IntersectionObserver" in window)) { els.forEach(function (e) { e.classList.add("in"); }); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } });
    }, { threshold: 0.12 });
    els.forEach(function (e) { io.observe(e); });
  }

  buildHeader();
  buildFooter();
  if (current && current !== "quiz" && current !== "activity") window.Radar.mark("visit-" + current);
  renderProgress();
  reveal();
})();
