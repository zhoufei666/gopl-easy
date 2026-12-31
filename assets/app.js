/* ===== 站点交互：主题 / 侧边栏 / 搜索 / 复制 / 阅读进度 / 目录高亮 ===== */
(function () {
  "use strict";

  var root = document.documentElement;

  /* ---------- 主题切换（记忆偏好） ---------- */
  var themeBtn = document.getElementById("themeBtn");
  try {
    var saved = localStorage.getItem("gopl-theme");
    if (saved === "dark" || saved === "light") root.setAttribute("data-theme", saved);
  } catch (e) {}
  function syncThemeLabel() {
    if (!themeBtn) return;
    themeBtn.textContent = root.getAttribute("data-theme") === "dark" ? "浅色" : "深色";
  }
  syncThemeLabel();
  if (themeBtn) {
    themeBtn.addEventListener("click", function () {
      var next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
      root.setAttribute("data-theme", next);
      try { localStorage.setItem("gopl-theme", next); } catch (e) {}
      syncThemeLabel();
    });
  }

  /* ---------- 移动端侧边栏 ---------- */
  var menuBtn = document.getElementById("menuBtn");
  var sidebar = document.getElementById("sidebar");
  if (menuBtn && sidebar) {
    menuBtn.addEventListener("click", function () { sidebar.classList.toggle("open"); });
    sidebar.addEventListener("click", function (e) {
      if (e.target.tagName === "A") sidebar.classList.remove("open");
    });
    document.addEventListener("click", function (e) {
      if (sidebar.classList.contains("open") && !sidebar.contains(e.target) && e.target !== menuBtn) {
        sidebar.classList.remove("open");
      }
    });
  }

  /* ---------- 代码复制 ---------- */
  document.addEventListener("click", function (e) {
    var btn = e.target.closest && e.target.closest(".code-head .copy");
    if (!btn) return;
    var block = btn.closest(".code-block");
    var code = block && block.querySelector("code");
    if (!code) return;
    var text = code.innerText;
    var done = function () {
      var old = btn.textContent;
      btn.textContent = "已复制";
      setTimeout(function () { btn.textContent = old; }, 1500);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(fallback);
    } else {
      fallback();
    }
    function fallback() {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand("copy"); done(); } catch (err) {}
      document.body.removeChild(ta);
    }
  });

  /* ---------- 搜索 ---------- */
  var input = document.getElementById("searchInput");
  var results = document.getElementById("searchResults");
  var index = window.SITE_SEARCH_INDEX || [];
  var debounce = null;
  var activeIdx = -1;

  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }
  function mark(text, q) {
    var s = String(text);
    var i = s.toLowerCase().indexOf(q);
    if (i === -1) return esc(s);
    return esc(s.slice(0, i)) + "<mark>" + esc(s.slice(i, i + q.length)) + "</mark>" + esc(s.slice(i + q.length));
  }

  function collect(q) {
    var hits = [];
    q = q.toLowerCase();
    index.forEach(function (page) {
      var titleHit = page.t.toLowerCase().indexOf(q) !== -1;
      if (titleHit) {
        hits.push({ f: page.f, id: "", cat: page.t, text: page.t, desc: page.d || "", score: 3 });
      }
      (page.s || []).forEach(function (s) {
        var inTitle = s.t.toLowerCase().indexOf(q) !== -1;
        var inDesc = (s.d || "").toLowerCase().indexOf(q) !== -1;
        if (inTitle || inDesc) {
          hits.push({
            f: page.f, id: s.id, cat: page.t, text: s.t,
            desc: s.d || "", score: inTitle ? 2 : 1
          });
        }
      });
    });
    hits.sort(function (a, b) { return b.score - a.score; });
    return hits.slice(0, 40);
  }

  function render(q) {
    q = q.trim();
    if (!q) { results.classList.remove("show"); results.innerHTML = ""; activeIdx = -1; return; }
    var hits = collect(q);
    var ql = q.toLowerCase();
    if (!hits.length) {
      results.innerHTML = '<div class="sr-empty">没有找到相关内容，换个关键词试试</div>';
    } else {
      results.innerHTML = hits.map(function (h) {
        var href = h.f + (h.id ? "#" + h.id : "");
        var desc = "";
        if (h.desc) {
          var d = h.desc;
          var pos = d.toLowerCase().indexOf(ql);
          if (pos > 24) d = "…" + d.slice(pos - 12);
          desc = '<span class="sr-desc">' + mark(d.slice(0, 76), ql) + "</span>";
        }
        return '<a href="' + href + '"><span class="sr-cat">' + esc(h.cat) + '</span>' +
          '<span class="sr-title">' + mark(h.text, ql) + "</span>" + desc + "</a>";
      }).join("");
    }
    activeIdx = -1;
    results.classList.add("show");
  }

  function setActive(n) {
    var links = results.querySelectorAll("a");
    if (!links.length) return;
    activeIdx = (n + links.length) % links.length;
    links.forEach(function (a, i) { a.classList.toggle("active", i === activeIdx); });
    links[activeIdx].scrollIntoView({ block: "nearest" });
  }

  if (input && results) {
    input.addEventListener("input", function () {
      clearTimeout(debounce);
      debounce = setTimeout(function () { render(input.value); }, 110);
    });
    input.addEventListener("keydown", function (e) {
      if (e.key === "Escape") { results.classList.remove("show"); input.blur(); }
      else if (e.key === "ArrowDown") { e.preventDefault(); setActive(activeIdx + 1); }
      else if (e.key === "ArrowUp") { e.preventDefault(); setActive(activeIdx - 1); }
      else if (e.key === "Enter") {
        var links = results.querySelectorAll("a");
        var target = activeIdx >= 0 ? links[activeIdx] : links[0];
        if (target) { window.location.href = target.getAttribute("href"); results.classList.remove("show"); input.blur(); }
      }
    });
    document.addEventListener("click", function (e) {
      if (!e.target.closest || !e.target.closest(".search-box")) results.classList.remove("show");
    });
    document.addEventListener("keydown", function (e) {
      var tag = (document.activeElement && document.activeElement.tagName) || "";
      var typing = tag === "INPUT" || tag === "TEXTAREA" || (document.activeElement && document.activeElement.isContentEditable);
      if (!typing && (e.key === "/" || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k"))) {
        e.preventDefault();
        input.focus();
        input.select();
      }
    });
  }

  /* ---------- 滚动高亮目录 + 阅读进度 + 回到顶部 ---------- */
  var tocLinks = document.querySelectorAll(".toc a[href^='#'], .side-subs a[href^='#']");
  var heads = document.querySelectorAll(".article h2[id], .article h3[id]");
  var progressBar = document.getElementById("progressBar");
  var toTop = document.getElementById("toTop");
  var ticking = false;

  function onScroll() {
    ticking = false;
    var y = window.scrollY || window.pageYOffset;
    if (progressBar) {
      var doc = document.documentElement;
      var max = doc.scrollHeight - window.innerHeight;
      progressBar.style.width = (max > 0 ? Math.min(100, (y / max) * 100) : 0) + "%";
    }
    if (toTop) toTop.classList.toggle("show", y > 600);
    var currentId = "";
    for (var i = 0; i < heads.length; i++) {
      if (heads[i].getBoundingClientRect().top <= 110) currentId = heads[i].id;
      else break;
    }
    tocLinks.forEach(function (a) {
      var on = currentId && a.getAttribute("href") === "#" + currentId;
      a.classList.toggle("on", !!on);
      if (on) {
        var box = a.closest(".toc");
        if (box) {
          var r = a.getBoundingClientRect(), br = box.getBoundingClientRect();
          if (r.top < br.top + 40 || r.bottom > br.bottom - 20) a.scrollIntoView({ block: "nearest" });
        }
      }
    });
  }
  function requestTick() {
    if (!ticking) { ticking = true; window.requestAnimationFrame(onScroll); }
  }
  window.addEventListener("scroll", requestTick, { passive: true });
  window.addEventListener("resize", requestTick);
  onScroll();

  if (toTop) {
    toTop.addEventListener("click", function () { window.scrollTo({ top: 0, behavior: "smooth" }); });
  }
})();
