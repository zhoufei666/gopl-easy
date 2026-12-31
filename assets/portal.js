/* 门户首页：读取两版各自的 localStorage 进度，在卡片上给出“继续阅读”入口 */
(function () {
  "use strict";

  function readJSON(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      if (!raw) return fallback;
      var v = JSON.parse(raw);
      return v == null ? fallback : v;
    } catch (e) {
      return fallback;
    }
  }
  function each(list, fn) { for (var i = 0; i < list.length; i++) fn(list[i], i); }

  // 通俗版：gopl-read-v1 是已读章节 key 数组
  var v1Read = readJSON("gopl-read-v1", []);
  if (Object.prototype.toString.call(v1Read) === "[object Array]") {
    var v1Done = v1Read.filter(function (k) { return /^ch\d\d$/.test(k); }).length;
    var v1Box = document.querySelector("[data-v1-memory]");
    if (v1Done > 0 && v1Box) {
      v1Box.hidden = false;
      var v1Text = document.querySelector("[data-v1-text]");
      var v1Bar = document.querySelector("[data-v1-bar]");
      if (v1Text) v1Text.textContent = v1Done >= 13 ? "已读完全部 13 章" : "已读 " + v1Done + " / 13 章";
      if (v1Bar) v1Bar.style.width = Math.round(v1Done / 13 * 100) + "%";
    }
  }

  // 精读版：gopl2-progress-v1 记录章节已读与最后阅读位置
  var store = readJSON("gopl2-progress-v1", {});
  var v2Box = document.querySelector("[data-v2-memory]");
  if (v2Box && store && typeof store === "object") {
    var chs = store.chapters || {};
    var v2Done = 0;
    Object.keys(chs).forEach(function (k) {
      if (/^ch\d\d$/.test(k) && chs[k] && chs[k].done) v2Done++;
    });
    var last = store.last;
    if (last && last.file) {
      v2Box.hidden = false;
      var link = document.querySelector("[data-v2-link]");
      if (link) {
        link.href = "v2/" + last.file + (last.id ? "#" + last.id : "");
        var name = last.short || last.title || "上次位置";
        var sec = last.secTitle ? " · " + last.secTitle : "";
        var label = "继续精读：" + name + sec;
        link.textContent = label.length > 28 ? label.slice(0, 27) + "…" : label;
        link.title = "上次读到：" + (last.title || "") + sec;
      }
    } else if (v2Done > 0) {
      v2Box.hidden = false;
      var link2 = document.querySelector("[data-v2-link]");
      if (link2) {
        link2.textContent = "已读完 " + v2Done + " / 13 章，继续精读 →";
        link2.href = "v2/index.html";
      }
    }
  }
})();
