/* 版本切换器：切到另一版时保留当前章节锚点（两版旧锚点完全一致） */
(function () {
  "use strict";
  var hash = window.location.hash || "";
  if (!hash) return;
  var links = document.querySelectorAll(".ver-switch a[data-ver]");
  for (var i = 0; i < links.length; i++) {
    var a = links[i];
    var href = a.getAttribute("href") || "";
    if (href && href.indexOf("#") === -1) a.setAttribute("href", href + hash);
  }
})();
