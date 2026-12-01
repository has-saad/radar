/* منصة رادار — مكوّنات واجهة مشتركة (بطاقات الدورات) */
(function () {
  "use strict";
  var R = window.Radar, D = R.data;
  // حلقات الرادار: العنصر البصري المميّز للمنصة (SVG خفيف، دون صور خارجية)
  var RINGS = '<svg class="rings" viewBox="0 0 200 200" focusable="false"><g fill="none" stroke="currentColor" stroke-width="1.5">' +
    '<circle cx="100" cy="100" r="30"/><circle cx="100" cy="100" r="58"/><circle cx="100" cy="100" r="86"/><path d="M100 100 L100 14"/></g>' +
    '<path d="M100 100 L100 14 A86 86 0 0 1 174 57 Z" fill="currentColor" opacity=".18"/><circle cx="138" cy="62" r="5" fill="#F2C14E"/></svg>';

  R.courseCard = function (c, opts) {
    opts = opts || {};
    var p = R.courseProgress(c);
    var cat = D.CATEGORIES[c.category], lvl = D.LEVELS[c.level];
    var status = p.complete ? '<span class="badge st-done">مكتملة ✓</span>' : p.started ? '<span class="badge st-progress">قيد التقدّم</span>' : "";
    var h = opts.headingLevel || 3;
    return '<article class="course-card">' +
      '<div class="cover cover-' + c.category + '" aria-hidden="true">' + RINGS + '<span class="glyph">' + c.icon + '</span><span class="units">' + R.ar(c.units.length) + " وحدات، " + R.ar(c.minutes) + " دقيقة</span></div>" +
      '<div class="body">' +
        '<div class="meta"><span class="badge cat">' + cat.label + '</span><span class="badge lvl-' + c.level + '">المستوى: ' + lvl.label + "</span>" + status + "</div>" +
        "<h" + h + '><a href="course.html?id=' + c.id + '">' + c.title + "</a></h" + h + ">" +
        "<p>" + c.short + "</p>" +
        '<div class="foot"><span>المدة: ' + R.ar(c.minutes) + " دقيقة تقريبًا، " + R.ar(c.units.length) + " وحدات</span>" +
          (p.started ? R.progressBar(p.pct, "نسبة إنجاز " + c.title) + "<span>أنجزت " + R.ar(p.done) + " من " + R.ar(p.total) + " وحدات (" + R.ar(p.pct) + "٪)</span>" : "<span>لم تبدأ بعد</span>") +
        "</div>" +
      "</div></article>";
  };
})();
