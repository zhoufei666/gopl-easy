/* ===== 站点交互：主题 / 侧边栏 / 搜索 / 复制 / 已读进度 / 目录高亮 ===== */
(function () {
  "use strict";

  var root = document.documentElement;
  var toastTimer = null;

  function showToast(msg) {
    var el = document.getElementById("toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove("show"); }, 1800);
  }

  /* ---------- 主题切换（记忆偏好，首次跟随系统） ---------- */
  var themeBtn = document.getElementById("themeBtn");
  try {
    var saved = localStorage.getItem("gopl-theme");
    if (saved === "dark" || saved === "light") {
      root.setAttribute("data-theme", saved);
    } else if (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) {
      root.setAttribute("data-theme", "dark");
    }
  } catch (e) {}
  function syncThemeLabel() {
    var dark = root.getAttribute("data-theme") === "dark";
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", dark ? "#151920" : "#00add8");
    if (!themeBtn) return;
    themeBtn.textContent = dark ? "浅色" : "深色";
    themeBtn.setAttribute("aria-label", dark ? "切换到浅色主题" : "切换到深色主题");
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
  var backdrop = document.getElementById("sidebarBackdrop");
  function setSidebar(open) {
    if (!sidebar || !menuBtn) return;
    sidebar.classList.toggle("open", open);
    menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
    if (backdrop) backdrop.classList.toggle("show", open);
    document.body.classList.toggle("sidebar-open", open);
  }
  if (menuBtn && sidebar) {
    menuBtn.addEventListener("click", function () { setSidebar(!sidebar.classList.contains("open")); });
    sidebar.addEventListener("click", function (e) {
      if (e.target.closest && e.target.closest("a")) setSidebar(false);
    });
    if (backdrop) backdrop.addEventListener("click", function () { setSidebar(false); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") setSidebar(false);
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

  /* ---------- 标题锚点：点击复制链接 ---------- */
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest(".anchor");
    if (!a) return;
    var url = location.href.split("#")[0] + a.getAttribute("href");
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(function () { showToast("章节链接已复制"); }).catch(function () {});
    }
  });

  /* ---------- 已读进度（localStorage） ---------- */
  var READ_KEY = "gopl-read-v1";
  function loadRead() {
    try {
      var arr = JSON.parse(localStorage.getItem(READ_KEY) || "[]");
      return Object.prototype.toString.call(arr) === "[object Array]" ? arr : [];
    } catch (e) { return []; }
  }
  function saveRead(arr) {
    try { localStorage.setItem(READ_KEY, JSON.stringify(arr)); } catch (e) {}
  }
  function syncReadUI() {
    var read = loadRead();
    var chapters = read.filter(function (k) { return /^ch\d\d$/.test(k); });
    var each = function (list, fn) { for (var i = 0; i < list.length; i++) fn(list[i]); };
    each(document.querySelectorAll("[data-read-link]"), function (el) {
      var done = read.indexOf(el.getAttribute("data-read-link")) !== -1;
      el.classList.toggle("done", done);
    });
    each(document.querySelectorAll("[data-read-status]"), function (el) {
      var done = read.indexOf(el.getAttribute("data-read-status")) !== -1;
      el.textContent = done ? "已读 ✓" : "未读";
      el.classList.toggle("is-done", done);
    });
    each(document.querySelectorAll("[data-read-toggle]"), function (btn) {
      var done = read.indexOf(btn.getAttribute("data-read-toggle")) !== -1;
      btn.textContent = done ? "✓ 已读（点击取消）" : "标记本章已读";
      btn.classList.toggle("done", done);
      btn.setAttribute("aria-pressed", done ? "true" : "false");
    });
    var cnt = document.querySelector("[data-progress-count]");
    var fill = document.querySelector("[data-progress-fill]");
    if (cnt) cnt.textContent = String(chapters.length);
    if (fill) fill.style.width = (chapters.length / 13 * 100) + "%";
  }
  document.addEventListener("click", function (e) {
    var btn = e.target.closest && e.target.closest("[data-read-toggle]");
    if (!btn) return;
    var key = btn.getAttribute("data-read-toggle");
    var read = loadRead();
    var i = read.indexOf(key);
    if (i >= 0) read.splice(i, 1); else read.push(key);
    saveRead(read);
    syncReadUI();
    showToast(i >= 0 ? "已取消已读标记" : "已标记本章已读，继续加油");
  });
  syncReadUI();

  /* ---------- 搜索（按空白分词，匹配节标题 + 整节正文） ---------- */
  var input = document.getElementById("searchInput");
  var results = document.getElementById("searchResults");
  var index = window.SITE_SEARCH_INDEX || [];
  var debounce = null;
  var activeIdx = -1;

  function escHtml(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }
  function escReg(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }
  function tokenize(q) {
    var parts = String(q).toLowerCase().split(/\s+/);
    var out = [];
    for (var i = 0; i < parts.length; i++) if (parts[i]) out.push(parts[i]);
    return out;
  }
  function highlight(text, tokens) {
    var s = String(text);
    if (!tokens.length) return escHtml(s);
    var re = new RegExp("(" + tokens.map(escReg).join("|") + ")", "ig");
    var out = "", last = 0, m;
    while ((m = re.exec(s)) !== null) {
      if (!m[0]) { re.lastIndex++; continue; }
      out += escHtml(s.slice(last, m.index)) + "<mark>" + escHtml(m[0]) + "</mark>";
      last = m.index + m[0].length;
    }
    return out + escHtml(s.slice(last));
  }
  function excerpt(text, tokens) {
    var low = text.toLowerCase(), pos = -1;
    tokens.forEach(function (t) {
      var i = low.indexOf(t);
      if (i >= 0 && (pos < 0 || i < pos)) pos = i;
    });
    if (pos < 0) pos = 0;
    var start = Math.max(0, pos - 30), end = Math.min(text.length, pos + 86);
    return (start > 0 ? "…" : "") + text.slice(start, end) + (end < text.length ? "…" : "");
  }
  function collect(q) {
    var tokens = tokenize(q);
    var hits = [];
    if (!tokens.length) return { hits: hits, total: 0, tokens: tokens };
    index.forEach(function (page) {
      var pTitle = (page.t || "").toLowerCase();
      var pDesc = (page.d || "").toLowerCase();
      var pageOk = tokens.every(function (t) { return pTitle.indexOf(t) !== -1 || pDesc.indexOf(t) !== -1; });
      if (pageOk) {
        hits.push({
          f: page.f, id: "", cat: "章节", title: page.t, gist: page.d || "",
          body: page.d || "", score: 8 + tokens.length * 2
        });
      }
      (page.s || []).forEach(function (s) {
        var title = (s.t || "").toLowerCase();
        var bodyText = (s.b || s.d || "");
        var body = bodyText.toLowerCase();
        var gist = (s.d || "").toLowerCase();
        var ok = true, score = 0;
        for (var i = 0; i < tokens.length; i++) {
          var t = tokens[i];
          var inTitle = title.indexOf(t) !== -1;
          var inBody = body.indexOf(t) !== -1 || gist.indexOf(t) !== -1;
          if (!inTitle && !inBody) { ok = false; break; }
          score += inTitle ? 6 : 1;
        }
        if (ok) {
          hits.push({
            f: page.f, id: s.id, cat: page.t, title: s.t, body: bodyText, gist: s.d || "",
            score: score + (title.indexOf(tokens[0]) === 0 ? 2 : 0)
          });
        }
      });
    });
    hits.sort(function (a, b) { return b.score - a.score; });
    return { hits: hits.slice(0, 40), total: hits.length, tokens: tokens };
  }

  function render(q) {
    q = q.trim();
    if (!q) { results.classList.remove("show"); results.innerHTML = ""; activeIdx = -1; return; }
    var res = collect(q);
    var tokens = res.tokens;
    if (!res.hits.length) {
      results.innerHTML = '<div class="sr-empty">没有找到与“' + escHtml(q) + '”相关的内容。<br>换个关键词，或者只输入一个词试试。</div>';
    } else {
      var html = '<div class="sr-head">找到 ' + res.total + ' 条结果' + (res.total > res.hits.length ? '（显示前 ' + res.hits.length + ' 条）' : '') + '</div>';
      html += res.hits.map(function (h) {
        var href = h.f + (h.id ? "#" + h.id : "");
        var ex = excerpt(h.body || h.gist || "", tokens);
        return '<a href="' + href + '"><span class="sr-cat">' + escHtml(h.cat) + '</span>' +
          '<span class="sr-title">' + highlight(h.title, tokens) + '</span>' +
          (ex ? '<span class="sr-desc">' + highlight(ex, tokens) + '</span>' : '') + '</a>';
      }).join("");
      html += '<div class="sr-foot"><kbd>↑</kbd><kbd>↓</kbd> 选择 · <kbd>Enter</kbd> 打开 · <kbd>Esc</kbd> 关闭</div>';
      results.innerHTML = html;
    }
    activeIdx = -1;
    results.classList.add("show");
  }

  function setActive(n) {
    var links = results.querySelectorAll("a");
    if (!links.length) return;
    activeIdx = (n + links.length) % links.length;
    for (var i = 0; i < links.length; i++) links[i].classList.toggle("active", i === activeIdx);
    links[activeIdx].scrollIntoView({ block: "nearest" });
  }

  if (input && results) {
    input.addEventListener("input", function () {
      clearTimeout(debounce);
      debounce = setTimeout(function () { render(input.value); }, 110);
    });
    input.addEventListener("focus", function () { if (input.value.trim()) render(input.value); });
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
