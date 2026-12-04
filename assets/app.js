/* ===== 站点交互：主题 / 侧边栏 / 搜索 / 代码复制 ===== */
(function () {
  "use strict";

  /* ---------- 主题切换（记忆偏好） ---------- */
  var root = document.documentElement;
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
    menuBtn.addEventListener("click", function () {
      sidebar.classList.toggle("open");
    });
    // 点击链接或页面空白处收起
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

  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }

  function render(q) {
    q = q.trim().toLowerCase();
    if (!q) { results.classList.remove("show"); results.innerHTML = ""; return; }
    var hits = [];
    index.forEach(function (page) {
      if (page.t.toLowerCase().indexOf(q) !== -1) {
        hits.push({ f: page.f, id: "", cat: page.t, text: page.t });
      }
      (page.s || []).forEach(function (s) {
        if (s.t.toLowerCase().indexOf(q) !== -1) {
          hits.push({ f: page.f, id: s.id, cat: page.t, text: s.t });
        }
      });
    });
    if (!hits.length) {
      results.innerHTML = '<div class="sr-empty">没有匹配的章节</div>';
    } else {
      results.innerHTML = hits.slice(0, 30).map(function (h) {
        return '<a href="' + h.f + (h.id ? "#" + h.id : "") + '">' +
          '<span class="sr-cat">' + esc(h.cat) + '</span>' + esc(h.text) + "</a>";
      }).join("");
    }
    results.classList.add("show");
  }

  if (input && results) {
    input.addEventListener("input", function () {
      clearTimeout(debounce);
      debounce = setTimeout(function () { render(input.value); }, 120);
    });
    input.addEventListener("keydown", function (e) {
      if (e.key === "Escape") { results.classList.remove("show"); input.blur(); }
    });
    document.addEventListener("click", function (e) {
      if (!e.target.closest || !e.target.closest(".search-box")) {
        results.classList.remove("show");
      }
    });
  }

  /* ---------- 滚动高亮目录 ---------- */
  var tocLinks = document.querySelectorAll(".toc a[href^='#']");
  if (tocLinks.length && "IntersectionObserver" in window) {
    var obs = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          var id = en.target.id;
          tocLinks.forEach(function (a) {
            var on = a.getAttribute("href") === "#" + id;
            a.style.color = on ? "var(--accent-dark)" : "";
            a.style.fontWeight = on ? "600" : "";
          });
        }
      });
    }, { rootMargin: "-70px 0px -75% 0px" });
    document.querySelectorAll(".article h2[id], .article h3[id]").forEach(function (h) {
      obs.observe(h);
    });
  }
})();
