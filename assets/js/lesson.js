/* منصة رادار — صفحة الوحدة: الدرس، والأنشطة التفاعلية، والاختبار، والملخص */
(function () {
  "use strict";
  var R = window.Radar, D = R.data, ar = R.ar;
  var root = document.getElementById("lesson-root");
  var course = D.course(R.param("course"));
  var unitId = parseInt(R.param("unit"), 10);
  var unit = null, uIndex = -1;
  if (course) {
    for (var i = 0; i < course.units.length; i++) if (course.units[i].id === unitId) { unit = course.units[i]; uIndex = i; }
  }
  if (!course || !unit) {
    document.title = "الوحدة غير موجودة — منصة رادار";
    root.innerHTML = '<div class="empty-state" style="margin-top:2rem"><h1 style="font-size:1.4rem">لم نجد هذه الوحدة</h1><p>ربما الرابط غير صحيح.</p><a class="btn" href="courses.html">تصفّح الدورات</a></div>';
    return;
  }
  document.title = unit.title + " — " + course.title + " — منصة رادار";
  var KEYS = ["أ", "ب", "ج", "د"];

  /* وسوم الأهداف التي تخدمها الوحدة: تُظهر للمتعلم والمصحح الربط بين الهدف والنشاط والتقويم */
  function objTags(prefix) {
    var list = unit.serves || [];
    if (!list.length) return "";
    return '<p class="serves">' + prefix + " " + list.map(function (k) {
      return '<span class="objective-tag" title="' + D.OBJECTIVES[k].text + '">' + D.OBJECTIVES[k].tag + "</span>" + '<span class="serves-name">' + D.OBJECTIVES[k].name + "</span>";
    }).join(" ") + "</p>";
  }

  /* نص شرط الإكمال المعتمد لهذه الوحدة */
  function ruleText() {
    if (R.hasObjectives(unit)) {
      var per = R.objectiveBreakdown(unit);
      return "تحقيق معيار الإتقان (" + ar(Math.round(R.MASTERY * 100)) + "٪) في كل هدف على حدة، لا في المجموع فقط: " +
        Object.keys(per).map(function (k) { return D.OBJECTIVES[k].tag + " (" + ar(per[k].need) + " من " + ar(per[k].total) + ")"; }).join("، ") + "." +
        // تُضاف الجملة التوضيحية حسب الأعداد الفعلية: هل يسمح المعيار بخطأ في كل هدف أم يشترط كل الإجابات؟
        (Object.keys(per).every(function (k) { return per[k].need === per[k].total; })
          ? " لأن عدد أسئلة كل هدف قليل، يعني معيار ٨٠٪ هنا الإجابة الصحيحة عن كل أسئلة الهدف."
          : Object.keys(per).every(function (k) { return per[k].total - per[k].need === 1; })
            ? " أي يُسمح بخطأ واحد في كل هدف."
            : "");
    }
    return "الإجابة الصحيحة عن " + ar(R.need(unit.quiz.length, D.PASS_RATIO)) + " من " + ar(unit.quiz.length) + " على الأقل.";
  }

  function shuffle(arr) {
    var a = arr.slice();
    for (var x = a.length - 1; x > 0; x--) { var y = Math.floor(Math.random() * (x + 1)); var t = a[x]; a[x] = a[y]; a[y] = t; }
    return a;
  }

  /* ---------- الهيكل ---------- */
  function sidebar() {
    var p = R.courseProgress(course);
    return '<aside class="lesson-side" aria-labelledby="side-title">' +
      '<h2 id="side-title"><a href="course.html?id=' + course.id + '" style="text-decoration:none;color:inherit">' + course.title + "</a></h2>" +
      R.progressBar(p.pct, "نسبة إنجاز الدورة") +
      '<span style="font-size:.86rem;color:var(--muted)" id="side-progress">أنجزت ' + ar(p.done) + " من " + ar(p.total) + " وحدات (" + ar(p.pct) + "٪)</span>" +
      '<details class="side-units"' + (sideOpen() ? " open" : "") + '><summary>وحدات الدورة <span class="side-count">(الوحدة ' + ar(uIndex + 1) + " من " + ar(course.units.length) + ")</span></summary>" +
      '<nav aria-label="وحدات الدورة"><ol>' + course.units.map(function (u, idx) {
        var s = R.unitStatus(course.id, u);
        return '<li class="' + s + '"><a href="lesson.html?course=' + course.id + "&unit=" + u.id + '"' + (u.id === unit.id ? ' aria-current="page"' : "") + ">" +
          '<span class="dot" aria-hidden="true">' + (s === "done" ? "✓" : ar(idx + 1)) + "</span>" + u.title +
          '<span class="sr-only"> (' + R.statusLabel(s) + ")</span></a></li>";
      }).join("") + "</ol></nav></details></aside>";
  }
  // على الشاشات الصغيرة تُطوى قائمة الوحدات ليظهر الدرس أولًا، وتُحفظ حالة الفتح أثناء الصفحة
  var sideState = null;
  function sideOpen() {
    if (sideState !== null) return sideState;
    return !(window.matchMedia && window.matchMedia("(max-width: 920px)").matches);
  }
  // عند اتساع الشاشة (تدوير اللوحي أو تكبير النافذة) تُفتح القائمة تلقائيًا، وتُطوى عند الضيق
  if (window.matchMedia) {
    var narrowQ = window.matchMedia("(max-width: 920px)");
    var onWidth = function () {
      sideState = !narrowQ.matches;
      var d = root.querySelector(".side-units"); if (d) d.open = sideState;
    };
    if (narrowQ.addEventListener) narrowQ.addEventListener("change", onWidth);
    else if (narrowQ.addListener) narrowQ.addListener(onWidth);
  }

  var st = R.getUnit(course.id, unit.id);
  var prev = course.units[uIndex - 1], next = course.units[uIndex + 1];
  var nextCourse = null;
  if (!next) {
    var ci = D.COURSES.indexOf(course);
    nextCourse = D.COURSES[ci + 1] || null;
  }

  root.innerHTML =
    '<nav class="breadcrumbs" aria-label="مسار التنقل"><ol><li><a href="index.html">الرئيسة</a></li><li><a href="courses.html">الدورات</a></li>' +
    '<li><a href="course.html?id=' + course.id + '">' + course.title + '</a></li><li aria-current="page">الوحدة ' + ar(uIndex + 1) + "</li></ol></nav>" +
    '<div class="lesson-layout">' + sidebar() +
    '<div class="lesson-main">' +
      '<header style="margin-bottom:1.25rem"><span class="eyebrow">الوحدة ' + ar(uIndex + 1) + " من " + ar(course.units.length) + "، " + ar(unit.minutes) + ' دقيقة</span>' + objTags("تخدم هذه الوحدة:") +
        '<h1 style="margin-bottom:.3rem">' + unit.title + '</h1><p class="lead" style="margin:0">' + unit.intro + "</p></header>" +

      '<section class="lesson-block" aria-labelledby="lesson-h"><h2 id="lesson-h"><span class="step">١</span>الدرس</h2>' +
        '<div id="lesson-body">' + unit.lesson + "</div>" +
        '<div class="read-row"><button type="button" class="btn ghost" id="read-btn" aria-pressed="false"></button><span id="read-msg" style="color:var(--muted);font-size:.92rem"></span></div>' +
      "</section>" +

      '<section class="lesson-block" aria-labelledby="quiz-h"><h2 id="quiz-h"><span class="step">٢</span>' + (unit.final ? "الاختبار الختامي" : "اختبار الوحدة") + "</h2>" + objTags("يقيس هذا الاختبار:") +
        '<p style="color:var(--muted)">' + ar(unit.quiz.length) + " أسئلة. أجب عنها كلها ثم اضغط «تحقّق من إجاباتي» لترى نتيجتك وشرح كل إجابة.</p>" +
        '<div class="rule-box" id="rule-box"><strong>شرط إكمال الوحدة:</strong> ' + ruleText() + "</div>" +
        '<div id="quiz-area"></div>' +
      "</section>" +

      '<section class="unit-summary" aria-labelledby="sum-h"><h2 id="sum-h">ملخص الوحدة ونقاط المراجعة</h2><ul>' +
        unit.summary.map(function (s) { return "<li>" + s + "</li>"; }).join("") + "</ul></section>" +

      '<nav class="unit-nav" aria-label="التنقل بين الوحدات">' +
        (prev ? '<a class="btn ghost" href="lesson.html?course=' + course.id + "&unit=" + prev.id + '">→ الوحدة السابقة</a>' : '<a class="btn ghost" href="course.html?id=' + course.id + '">→ صفحة الدورة</a>') +
        (next ? '<a class="btn" href="lesson.html?course=' + course.id + "&unit=" + next.id + '">الوحدة التالية: ' + next.title + " ←</a>"
              : nextCourse ? '<a class="btn" href="course.html?id=' + nextCourse.id + '">الدورة التالية: ' + nextCourse.title + " ←</a>"
              : '<a class="btn" href="review.html">انتقل إلى المراجعة ←</a>') +
      "</nav>" +
    "</div></div>";

  /* ---------- زر قراءة الدرس ---------- */
  var readBtn = document.getElementById("read-btn");
  function paintRead() {
    var done = !!R.getUnit(course.id, unit.id).read;
    readBtn.textContent = done ? "✓ أنهيت قراءة الدرس" : "أنهيت قراءة الدرس";
    readBtn.classList.toggle("is-done", done);
    readBtn.setAttribute("aria-pressed", done ? "true" : "false");
    document.getElementById("read-msg").textContent = done ? "انتقل الآن إلى الاختبار أدناه." : "اضغط بعد إنهاء القراءة والأنشطة.";
  }
  readBtn.addEventListener("click", function () {
    var done = !!R.getUnit(course.id, unit.id).read;
    R.setUnit(course.id, unit.id, { read: !done });
    paintRead(); refreshSide();
    if (!done) document.getElementById("quiz-h").scrollIntoView({ behavior: R.reducedMotion() ? "auto" : "smooth", block: "start" });
  });
  paintRead();

  function refreshSide() {
    var side = root.querySelector(".lesson-side");
    var d = side.querySelector(".side-units"); if (d) sideState = d.open;
    var tmp = document.createElement("div"); tmp.innerHTML = sidebar();
    side.replaceWith(tmp.firstChild);
  }
  function markActivity() {
    if (!R.getUnit(course.id, unit.id).activity) { R.setUnit(course.id, unit.id, { activity: true }); refreshSide(); }
  }

  /* ---------- الأنشطة ---------- */
  var slot = root.querySelector("[data-activity-slot]");
  if (slot && unit.activity) {
    var t = unit.activity.type;
    slot.className = "activity";
    slot.insertAdjacentHTML("beforebegin", objTags("نشاط تطبيقي يخدم:"));
    if (t === "radar") radarActivity(slot);
    if (t === "classify") classifyActivity(slot, unit.activity);
    if (t === "scenarios") scenarioActivity(slot, unit.activity.items);
  }

  function radarActivity(el) {
    var C = D.CRITERIA, NS = "http://www.w3.org/2000/svg";
    el.innerHTML = '<div class="radar-wrap"><div>' +
      '<svg class="radar-svg" viewBox="0 0 400 400" role="img" aria-label="مخطط دائري من خمسة أجزاء: الصلة، والجهة والخبرة، والتاريخ، والمظهر، والغرض. استخدم الأزرار أسفله لعرض شرح كل معيار."></svg>' +
      '<div class="radar-chips" role="group" aria-label="اختر معيارًا لعرض شرحه"></div></div>' +
      '<div class="card radar-panel" aria-live="polite"><h3>ابدأ من أي معيار</h3><p>الحروف الخمسة هي الأحرف الأولى لكلمات إنجليزية: <b class="ltr">Relevance, Authority, Date, Appearance, Reason</b>.</p><p class="example">اختر معيارًا من الرادار أو من الأزرار.</p></div></div>';
    var svg = el.querySelector("svg"), chips = el.querySelector(".radar-chips"), panel = el.querySelector(".radar-panel");
    var cx = 200, cy = 200, Ro = 180, ri = 64, seen = {}, segs = [], btns = [];
    function pt(rad, ang) { return (cx + rad * Math.cos(ang)).toFixed(2) + "," + (cy + rad * Math.sin(ang)).toFixed(2); }
    C.forEach(function (c, i) {
      var a0 = -Math.PI / 2 + (i * 2 * Math.PI) / 5, a1 = a0 + (2 * Math.PI) / 5;
      var g = document.createElementNS(NS, "g");
      g.setAttribute("class", "seg"); g.setAttribute("aria-hidden", "true");
      var path = document.createElementNS(NS, "path");
      path.setAttribute("d", "M" + pt(Ro, a0) + " A" + Ro + " " + Ro + " 0 0 1 " + pt(Ro, a1) + " L" + pt(ri, a1) + " A" + ri + " " + ri + " 0 0 0 " + pt(ri, a0) + "Z");
      path.setAttribute("fill", c.color);
      var mid = (a0 + a1) / 2, lx = cx + ((Ro + ri) / 2) * Math.cos(mid), ly = cy + ((Ro + ri) / 2) * Math.sin(mid);
      var t1 = document.createElementNS(NS, "text");
      t1.setAttribute("x", lx); t1.setAttribute("y", ly - 4); t1.setAttribute("text-anchor", "middle"); t1.setAttribute("font-size", "30"); t1.setAttribute("direction", "ltr"); t1.textContent = c.k;
      var t2 = document.createElementNS(NS, "text");
      t2.setAttribute("x", lx); t2.setAttribute("y", ly + 24); t2.setAttribute("text-anchor", "middle"); t2.setAttribute("font-size", c.ar.length > 8 ? "14" : "17"); t2.textContent = c.ar;
      g.appendChild(path); g.appendChild(t1); g.appendChild(t2);
      g.addEventListener("click", function () { show(i); });
      svg.appendChild(g); segs.push(g);
      var b = document.createElement("button");
      b.type = "button"; b.setAttribute("aria-pressed", "false");
      b.innerHTML = '<span class="ltr">' + c.k + "</span> " + c.ar;
      b.addEventListener("click", function () { show(i); });
      b.addEventListener("keydown", function (e) {
        var n = null;
        if (e.key === "ArrowLeft") n = (i + 1) % C.length;
        if (e.key === "ArrowRight") n = (i - 1 + C.length) % C.length;
        if (n !== null) { e.preventDefault(); btns[n].focus(); show(n); }
      });
      chips.appendChild(b); btns.push(b);
    });
    var center = document.createElementNS(NS, "g");
    center.setAttribute("aria-hidden", "true");
    var circ = document.createElementNS(NS, "circle"); circ.setAttribute("cx", 200); circ.setAttribute("cy", 200); circ.setAttribute("r", 58); circ.setAttribute("fill", "#F6F4EF");
    var tt = document.createElementNS(NS, "text"); tt.setAttribute("x", 200); tt.setAttribute("y", 196); tt.setAttribute("text-anchor", "middle"); tt.setAttribute("font-size", "24"); tt.setAttribute("font-weight", "700"); tt.setAttribute("fill", "#1F3A5F"); tt.setAttribute("direction", "ltr"); tt.textContent = "RADAR";
    var cnt = document.createElementNS(NS, "text"); cnt.setAttribute("x", 200); cnt.setAttribute("y", 224); cnt.setAttribute("text-anchor", "middle"); cnt.setAttribute("font-size", "15"); cnt.setAttribute("fill", "#56667A"); cnt.textContent = "٠ من ٥";
    center.appendChild(circ); center.appendChild(tt); center.appendChild(cnt); svg.appendChild(center);
    function show(i) {
      var c = C[i]; seen[i] = true; markActivity();
      var n = Object.keys(seen).length;
      cnt.textContent = ar(n) + " من ٥";
      svg.classList.add("has-active");
      segs.forEach(function (s, j) { s.classList.toggle("active", j === i); });
      btns.forEach(function (b, j) { b.setAttribute("aria-pressed", j === i ? "true" : "false"); b.classList.toggle("seen", !!seen[j]); });
      panel.innerHTML = '<h3><span class="letter ltr" style="background:' + c.color + '" aria-hidden="true">' + c.k + "</span>" + c.ar +
        ' <small style="color:var(--muted);font-weight:400;margin-inline-start:.4rem" class="ltr">' + c.en + "</small></h3>" +
        "<p><strong>السؤال:</strong> " + c.q + "</p><strong>ابحث عن:</strong><ul>" + c.look.map(function (l) { return "<li>" + l + "</li>"; }).join("") + "</ul>" +
        '<p class="example"><strong>مثال:</strong> ' + c.ex + "</p>" +
        '<p style="margin:1rem 0 0;font-size:.92rem;color:var(--muted)">استعرضت ' + ar(n) + " من ٥ معايير." + (n === 5 ? ' <strong style="color:var(--ok-ink)">✓ أنهيت المعايير الخمسة.</strong>' : "") + "</p>";
    }
  }

  function classifyActivity(el, act) {
    function build() {
      var answered = 0, right = 0, items = shuffle(act.items);
      el.innerHTML = '<div class="cls-list"></div><div class="card summary-box" tabindex="-1" hidden></div>';
      var list = el.querySelector(".cls-list"), sum = el.querySelector(".summary-box");
      items.forEach(function (it, idx) {
        var d = document.createElement("div");
        d.className = "sort-item";
        var pid = "cls-" + unit.id + "-" + idx;
        d.innerHTML = '<p id="' + pid + '"><strong>' + ar(idx + 1) + ".</strong> " + it.t + "</p>" +
          '<div class="choice-row" role="group" aria-labelledby="' + pid + '">' + Object.keys(act.options).map(function (k) {
            return '<button type="button" class="choice-btn" data-k="' + k + '">' + act.options[k] + "</button>";
          }).join("") + '</div><div class="fb" aria-live="polite"></div>';
        d.querySelectorAll("button").forEach(function (b) {
          b.addEventListener("click", function () {
            if (d.dataset.done) return;
            d.dataset.done = "1"; markActivity();
            var ok = b.dataset.k === it.a;
            b.classList.add("picked");
            d.classList.add(ok ? "is-correct" : "is-wrong");
            d.querySelectorAll("button").forEach(function (x) { x.disabled = true; });
            var fb = d.querySelector(".fb");
            fb.className = "fb " + (ok ? "ok" : "no");
            fb.innerHTML = (ok ? "<strong>✓ صحيح.</strong> " : "<strong>✗ الإجابة الصحيحة: «" + act.options[it.a] + "».</strong> ") + it.why;
            fb.setAttribute("tabindex", "-1"); if (answered + 1 < items.length) fb.focus({ preventScroll: true });
            answered++; if (ok) right++;
            if (answered === items.length) {
              sum.hidden = false;
              sum.innerHTML = "<h3>نتيجتك في النشاط: " + ar(right) + " من " + ar(items.length) + "</h3>" +
                "<p>" + (right / items.length >= 0.8 ? "ممتاز، أنت جاهز لاختبار الوحدة." : "راجع الشرح أعلاه ثم أعد النشاط.") + "</p>" +
                '<button type="button" class="btn ghost sm">أعد النشاط بترتيب جديد</button>';
              sum.querySelector("button").addEventListener("click", function () { build(); el.querySelector(".choice-btn").focus(); });
              sum.focus();
            }
          });
        });
        list.appendChild(d);
      });
    }
    build();
  }

  function scenarioActivity(el, idxs) {
    var S = idxs.map(function (k) { return D.SCENARIOS[k]; });
    var CRIT = [
      { id: "r1", label: "R — الصلة", q: "هل يجيب المصدر عن سؤال الواجب؟" },
      { id: "a1", label: "A — الجهة والخبرة", q: "هل الكاتب أو الناشر معروف ومؤهل؟" },
      { id: "d",  label: "D — التاريخ", q: "هل التاريخ مذكور ومناسب لسؤال الواجب؟" },
      { id: "a2", label: "A — المظهر", q: "هل العرض مهني ويوثّق معلوماته؟" },
      { id: "r2", label: "R — الغرض", q: "هل غرضه الإعلام لا البيع أو الدعاية؟" }
    ];
    var VERDICT = { use: "استخدمه", caution: "استخدمه بحذر", reject: "اتركه" };
    var TOTAL = CRIT.length + 1, results = {}, cur = 0;
    var uid = "sc" + unit.id;
    el.innerHTML = (S.length > 1 ? '<nav aria-label="مصادر النشاط"><ol class="stepper"></ol></nav>' : "") +
      '<div class="grid grid-2" style="align-items:start"><div><div class="task-box"></div><article class="source-card" aria-label="بطاقة المصدر"></article></div>' +
      '<form novalidate><div class="crit"></div>' +
      '<fieldset class="criterion vbox"><legend>حكمك النهائي</legend><div class="choice-row">' +
        Object.keys(VERDICT).map(function (k) { return '<label><input type="radio" name="' + uid + '-verdict" value="' + k + '"> ' + VERDICT[k] + "</label>"; }).join("") +
      '</div><div class="fb"></div></fieldset>' +
      '<p class="form-msg" role="alert"></p>' +
      '<div class="btn-row" style="margin-top:0"><button type="submit" class="btn">تحقّق من إجاباتي</button><button type="button" class="btn ghost retry" hidden>أعد المحاولة</button><button type="button" class="btn ghost next" hidden>المصدر التالي ←</button></div>' +
      '<div class="score-line" tabindex="-1" hidden></div></form></div>';
    var form = el.querySelector("form"), stepper = el.querySelector(".stepper");
    var checkBtn = form.querySelector('button[type="submit"]'), retry = form.querySelector(".retry"), nextB = form.querySelector(".next"), scoreBox = form.querySelector(".score-line");

    function paintStepper() {
      if (!stepper) return;
      stepper.innerHTML = "";
      S.forEach(function (s, i) {
        var li = document.createElement("li"), b = document.createElement("button");
        b.type = "button"; if (i === cur) b.setAttribute("aria-current", "step");
        var has = results[i] !== undefined;
        b.innerHTML = s.tab + (has ? ' <span class="st">' + ar(results[i]) + "/" + ar(TOTAL) + "</span>" : "") + '<span class="sr-only">' + (has ? " (تمت المحاولة)" : " (لم يبدأ)") + "</span>";
        b.addEventListener("click", function () { render(i); });
        li.appendChild(b); stepper.appendChild(li);
      });
    }
    function render(i) {
      cur = i; var s = S[i]; paintStepper();
      el.querySelector(".task-box").innerHTML = "<b>سؤال الواجب" + (S.length > 1 ? " (" + ar(i + 1) + " من " + ar(S.length) + ")" : "") + ":</b> " + s.task;
      el.querySelector(".source-card").innerHTML = '<div class="browser" aria-hidden="true"><span class="dot"></span><span class="dot"></span><span class="dot"></span><span class="url fake-url">' + s.url + "</span></div>" +
        '<p class="fake-note"><span aria-hidden="true">⚠</span> <span><strong>الرابط والجهة افتراضيان للتدريب:</strong> النطاق <span class="ltr">.example</span> محجوز للأمثلة ولا يقود إلى موقع حقيقي، فلا تبحث عنه ولا تستشهد به. قوّم العلامات الظاهرة في البطاقة فقط.</span></p>' +
        '<p class="sr-only">عنوان المصدر الافتراضي: ' + s.url + '</p><div class="body">' + s.html + "</div>";
      form.querySelector(".crit").innerHTML = CRIT.map(function (c) {
        return '<fieldset class="criterion" data-id="' + c.id + '"><legend>' + c.label + '</legend><div class="q" id="' + uid + "-q-" + c.id + '">' + c.q + "</div>" +
          '<div class="choice-row"><label><input type="radio" name="' + uid + "-" + c.id + '" value="y" aria-describedby="' + uid + "-q-" + c.id + '"> نعم، قوي</label>' +
          '<label><input type="radio" name="' + uid + "-" + c.id + '" value="n" aria-describedby="' + uid + "-q-" + c.id + '"> لا، ضعيف</label></div><div class="fb"></div></fieldset>';
      }).join("");
      var vb = form.querySelector(".vbox"); vb.classList.remove("is-correct", "is-wrong");
      var vfb = vb.querySelector(".fb"); vfb.className = "fb"; vfb.innerHTML = "";
      vb.querySelectorAll("input").forEach(function (r) { r.checked = false; r.disabled = false; });
      form.querySelector(".form-msg").textContent = "";
      checkBtn.hidden = false; retry.hidden = true; nextB.hidden = true; scoreBox.hidden = true;
    }
    function firstUnfinished() {
      for (var k = 1; k <= S.length; k++) { var idx = (cur + k) % S.length; if (results[idx] === undefined) return idx; }
      return -1;
    }
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var s = S[cur], fd = new FormData(form), missing = [], right = 0;
      CRIT.forEach(function (c) { if (!fd.get(uid + "-" + c.id)) missing.push(c.label.split("—")[1].trim()); });
      if (!fd.get(uid + "-verdict")) missing.push("الحكم النهائي");
      if (missing.length) {
        form.querySelector(".form-msg").textContent = "أكمل الاختيارات قبل التحقق. بقي: " + missing.join("، ") + ".";
        var sets = form.querySelectorAll("fieldset");
        for (var f = 0; f < sets.length; f++) if (!sets[f].querySelector("input:checked")) { sets[f].querySelector("input").focus(); break; }
        return;
      }
      form.querySelector(".form-msg").textContent = "";
      markActivity();
      CRIT.forEach(function (c) {
        var box = form.querySelector('.criterion[data-id="' + c.id + '"]');
        var ok = fd.get(uid + "-" + c.id) === s.key[c.id]; if (ok) right++;
        box.classList.add(ok ? "is-correct" : "is-wrong");
        var fb = box.querySelector(".fb"); fb.className = "fb " + (ok ? "ok" : "no");
        fb.innerHTML = (ok ? "<strong>✓ صحيح.</strong> " : "<strong>✗ الأنسب: «" + (s.key[c.id] === "y" ? "قوي" : "ضعيف") + "».</strong> ") + s.fb[c.id];
      });
      var vb = form.querySelector(".vbox"), vok = fd.get(uid + "-verdict") === s.verdict; if (vok) right++;
      vb.classList.add(vok ? "is-correct" : "is-wrong");
      var vfb = vb.querySelector(".fb"); vfb.className = "fb " + (vok ? "ok" : "no");
      vfb.innerHTML = "<strong>" + (vok ? "✓ حكم صحيح: «" : "✗ الحكم الأنسب: «") + VERDICT[s.verdict] + "».</strong> " + s.vfb;
      form.querySelectorAll("input").forEach(function (inp) { inp.disabled = true; });
      results[cur] = right; paintStepper();
      scoreBox.hidden = false;
      scoreBox.innerHTML = "<span>نتيجتك في " + s.tab + ": <b>" + ar(right) + " من " + ar(TOTAL) + "</b></span>" +
        '<span class="pill ' + (right >= 5 ? "ok" : "no") + '">' + (right >= 5 ? "أداء متقن" : "راجع التغذية الراجعة أعلاه") + "</span>";
      checkBtn.hidden = true; retry.hidden = false;
      var n = firstUnfinished();
      nextB.hidden = n === -1;
      scoreBox.focus();
    });
    retry.addEventListener("click", function () { render(cur); form.querySelector("input").focus(); });
    nextB.addEventListener("click", function () { var n = firstUnfinished(); if (n !== -1) { render(n); el.querySelector(".task-box").scrollIntoView({ block: "start" }); form.querySelector("input").focus({ preventScroll: true }); } });
    render(0);
  }

  /* ---------- الاختبار ---------- */
  var quizArea = document.getElementById("quiz-area");
  var Q = unit.quiz;

  function prevAttemptBox() {
    var s = R.getUnit(course.id, unit.id);
    if (s.last === undefined) return "";
    var done = R.unitStatus(course.id, unit) === "done";
    return '<div class="callout" style="margin-top:0"><strong>محاولتك السابقة:</strong> ' + ar(s.last) + " من " + ar(Q.length) +
      (s.best !== undefined ? "، أفضل نتيجة: " + ar(s.best) + " من " + ar(Q.length) : "") + "، عدد المحاولات: " + ar(s.attempts || 1) +
      "<br><strong>حالة الوحدة:</strong> " + (done ? '<span class="pill ok">مكتملة ✓</span>' : '<span class="pill no">غير مكتملة</span> لم يتحقق شرط الإكمال بعد.') +
      (s.answers ? ' <button type="button" class="link-btn" id="review-prev">راجع إجاباتك السابقة</button>' : "") + "</div>";
  }

  function renderQuiz() {
    quizArea.innerHTML = prevAttemptBox() +
      '<form class="quiz-form" novalidate>' + Q.map(function (item, qi) {
        var name = "q" + qi;
        return '<div class="quiz-q"><div class="num">السؤال ' + ar(qi + 1) + " من " + ar(Q.length) +
          (item.o ? '، <span class="objective-tag">' + D.OBJECTIVES[item.o].tag + '</span><span class="sr-only">' + D.OBJECTIVES[item.o].name + "</span>" : "") + "</div>" +
          "<fieldset><legend>" + item.q + "</legend>" + item.a.map(function (t, j) {
            return '<label class="opt"><input type="radio" name="' + name + '" value="' + j + '"><span><b aria-hidden="true">' + KEYS[j] + ")</b> " + t + "</span></label>";
          }).join("") + '</fieldset><div class="fb" tabindex="-1"></div></div>';
      }).join("") +
      '<p class="form-msg" role="alert"></p>' +
      '<div class="btn-row" style="margin-top:0"><button type="submit" class="btn">تحقّق من إجاباتي</button></div></form>';
    var form = quizArea.querySelector("form");
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var fd = new FormData(form), answers = [], missing = [];
      Q.forEach(function (item, qi) { var v = fd.get("q" + qi); if (v === null) missing.push(qi); answers.push(v === null ? null : +v); });
      if (missing.length) {
        form.querySelector(".form-msg").textContent = "أجب عن كل الأسئلة قبل التصحيح. بقيت الأسئلة: " + missing.map(function (m) { return ar(m + 1); }).join("، ") + ".";
        var first = form.querySelector('input[name="q' + missing[0] + '"]');
        if (first) first.focus();
        return;
      }
      grade(answers, true);
    });
    var rp = document.getElementById("review-prev");
    if (rp) rp.addEventListener("click", function () { grade(R.getUnit(course.id, unit.id).answers, false); });
  }

  function objectiveLink(k) {
    return { 1: "course.html?id=radar-basics", 2: "lesson.html?course=misinformation&unit=1", 3: "lesson.html?course=misinformation&unit=3" }[k] || "courses.html";
  }

  function grade(answers, save) {
    var ev = R.evaluate(unit, answers);
    var score = ev.score;
    if (save) {
      var s = R.getUnit(course.id, unit.id);
      R.setUnit(course.id, unit.id, {
        last: score, best: Math.max(score, s.best || 0), answers: answers,
        attempts: (s.attempts || 0) + 1,
        passed: s.passed === true || ev.passed   // يبقى الإكمال بعد تحققه مرة، ولا يُمنح دون تحقق الشرط
      });
      refreshSide();
    }
    var s2 = R.getUnit(course.id, unit.id);
    var unitDone = R.unitStatus(course.id, unit) === "done";

    // ١) نتيجة هذه المحاولة
    var attemptLine = ev.passed
      ? "✓ حققت هذه المحاولة شرط الإكمال."
      : ev.per
        ? "✗ لم تحقق هذه المحاولة شرط الإكمال: يجب تحقيق معيار الإتقان في كل هدف."
        : "✗ لم تحقق هذه المحاولة شرط الإكمال (" + ar(ev.needed) + " من " + ar(ev.total) + " على الأقل).";
    // ٢) حالة الوحدة (قد تكون مكتملة من محاولة سابقة)
    var statusLine = unitDone
      ? (ev.passed || !save ? "حالة الوحدة: مكتملة ✓." : "حالة الوحدة: مكتملة ✓ (من محاولة سابقة حققت الشرط).")
      : "حالة الوحدة: غير مكتملة. راجع الشرح أدناه ثم أعد الاختبار.";
    // ٣) تحقق كل هدف على حدة
    var perHtml = "";
    if (ev.per) {
      perHtml = '<h3 style="margin:1.2rem 0 .4rem;font-size:1.05rem">تحقق الأهداف التعليمية (معيار الإتقان ' + ar(Math.round(R.MASTERY * 100)) + '٪ لكل هدف)</h3>' +
        '<div class="obj-result" style="margin-top:0">' + Object.keys(ev.per).map(function (k) {
          var pr = ev.per[k];
          return '<div class="row"><b>' + D.OBJECTIVES[k].tag + ": " + D.OBJECTIVES[k].name + "</b><span>" +
            ar(pr.right) + " من " + ar(pr.total) + ' <small style="color:var(--muted)">(المطلوب ' + ar(pr.need) + ")</small> " +
            (pr.mastered ? '<span class="pill ok">تحقّق ✓</span>' : '<span class="pill no">لم يتحقق</span> <a href="' + objectiveLink(k) + '">راجع الدرس</a>') + "</span></div>";
        }).join("") + "</div>";
    }
    quizArea.innerHTML =
      '<div class="quiz-result ' + (ev.passed ? "pass" : "fail") + '" tabindex="-1" id="quiz-result">' +
        (save ? "" : '<p style="margin:0 0 .3rem;font-weight:600">مراجعة محاولتك السابقة</p>') +
        '<span style="font-size:.9rem;color:var(--muted)">نتيجة المحاولة</span>' +
        '<b class="big">' + ar(score) + " من " + ar(Q.length) + "</b>" +
        '<p style="margin:.3rem 0 0;font-weight:600">' + attemptLine + "</p>" +
        '<p style="margin:.2rem 0 0">' + statusLine + (s2.best !== undefined ? " أفضل نتيجة: " + ar(s2.best) + " من " + ar(Q.length) + "." : "") + "</p>" +
        perHtml +
      "</div>" +
      '<h3 style="margin-top:0">مراجعة الإجابات</h3>' +
      Q.map(function (item, qi) {
        var chosen = answers[qi], ok = chosen === item.c;
        return '<div class="quiz-q ' + (ok ? "is-correct" : "is-wrong") + '"><div class="num">السؤال ' + ar(qi + 1) + (item.o ? '، <span class="objective-tag">' + D.OBJECTIVES[item.o].tag + "</span>" : "") + "</div>" +
          '<p style="font-weight:600;margin-bottom:.6rem">' + item.q + "</p>" +
          item.a.map(function (t, j) {
            var cls = j === item.c ? " right" : j === chosen ? " wrong" : "";
            var mark = j === item.c ? "الإجابة الصحيحة ✓" : j === chosen ? "اختيارك ✗" : "";
            return '<div class="opt' + cls + '" style="cursor:default"><span><b aria-hidden="true">' + KEYS[j] + ")</b> " + t + "</span>" + (mark ? '<span class="mark">' + mark + "</span>" : "") + "</div>";
          }).join("") +
          '<div class="fb ' + (ok ? "ok" : "no") + '">' + (ok ? "<strong>✓ إجابتك صحيحة.</strong> " + item.fb
            : "<strong>✗ لماذا اختيارك (" + KEYS[chosen] + ") غير صحيح؟</strong> " + (item.w && item.w[chosen] ? item.w[chosen] : "") + "<br><strong>الصحيحة (" + KEYS[item.c] + "):</strong> " + item.fb) + "</div></div>";
      }).join("") +
      '<div class="btn-row"><button type="button" class="btn" id="retake">أعد الاختبار</button>' +
        (next ? '<a class="btn ghost" href="lesson.html?course=' + course.id + "&unit=" + next.id + '">الوحدة التالية ←</a>' : '<a class="btn ghost" href="course.html?id=' + course.id + '">العودة إلى صفحة الدورة</a>') + "</div>";
    document.getElementById("retake").addEventListener("click", function () {
      renderQuiz();
      quizArea.querySelector("input").focus();
    });
    var res = document.getElementById("quiz-result");
    res.focus({ preventScroll: true });
    res.scrollIntoView({ behavior: R.reducedMotion() ? "auto" : "smooth", block: "center" });
  }

  renderQuiz();
  R.reveal(root);
})();
