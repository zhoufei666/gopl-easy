/* =========================================================
   Go 语言圣经 · 通俗版（v2）交互脚本
   主题 / 字号 / 搜索面板 / 学习进度 / 图示放大 / 目录与滚动
   ========================================================= */
(function () {
  "use strict";

  var DATA = window.GOPL_DATA || { book: { chapters: 0, sections: 0 }, parts: [], chapters: {} };
  var root = document.documentElement;
  var body = document.body;
  var toastTimer = null;

  function $(sel, ctx) { return (ctx || document).querySelector(sel); }
  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }
  function each(list, fn) { for (var i = 0; i < list.length; i++) fn(list[i], i); }

  function showToast(msg) {
    var el = $("#toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove("show"); }, 2000);
  }

  /* ---------- 主题 ---------- */
  var themeBtn = $("#themeBtn");
  function applyTheme(theme, persist) {
    root.setAttribute("data-theme", theme);
    var dark = theme === "dark";
    if (themeBtn) {
      var use = $("use", themeBtn);
      if (use) use.setAttribute("href", dark ? "#i-sun" : "#i-moon");
      themeBtn.setAttribute("aria-label", dark ? "切换到浅色主题" : "切换到深色主题");
      themeBtn.setAttribute("title", dark ? "切换到浅色主题" : "切换到深色主题");
    }
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", dark ? "#0d1219" : "#0e7490");
    if (persist) { try { localStorage.setItem("gopl2-theme", theme); } catch (e) {} }
  }
  try {
    var savedTheme = localStorage.getItem("gopl2-theme");
    if (savedTheme === "dark" || savedTheme === "light") {
      applyTheme(savedTheme, false);
    } else if (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) {
      applyTheme("dark", false);
    } else {
      applyTheme("light", false);
    }
  } catch (e) { applyTheme("light", false); }
  if (themeBtn) {
    themeBtn.addEventListener("click", function () {
      applyTheme(root.getAttribute("data-theme") === "dark" ? "light" : "dark", true);
    });
  }
  if (window.matchMedia) {
    var mq = window.matchMedia("(prefers-color-scheme: dark)");
    var onMQ = function (e) {
      var saved = null;
      try { saved = localStorage.getItem("gopl2-theme"); } catch (err) {}
      if (!saved) applyTheme(e.matches ? "dark" : "light", false);
    };
    if (mq.addEventListener) mq.addEventListener("change", onMQ);
  }

  /* ---------- 字号 ---------- */
  var fontBtn = $("#fontBtn");
  var FONTS = ["md", "lg", "xl"];
  var FONT_NAMES = { md: "标准", lg: "大", xl: "特大" };
  try {
    var savedFont = localStorage.getItem("gopl2-font");
    if (FONTS.indexOf(savedFont) !== -1) root.setAttribute("data-font", savedFont);
  } catch (e) {}
  if (fontBtn) {
    fontBtn.addEventListener("click", function () {
      var cur = root.getAttribute("data-font") || "md";
      var next = FONTS[(FONTS.indexOf(cur) + 1) % FONTS.length];
      root.setAttribute("data-font", next);
      try { localStorage.setItem("gopl2-font", next); } catch (e) {}
      showToast("正文字号：" + FONT_NAMES[next]);
    });
  }

  /* ---------- 移动端侧栏 ---------- */
  var menuBtn = $("#menuBtn");
  var sidebar = $("#sidebar");
  var backdrop = $("#sidebarBackdrop");
  function setSidebar(open) {
    if (!sidebar || !menuBtn) return;
    sidebar.classList.toggle("open", open);
    menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
    if (backdrop) backdrop.classList.toggle("show", open);
    body.classList.toggle("sidebar-open", open);
  }
  if (menuBtn && sidebar) {
    menuBtn.addEventListener("click", function () { setSidebar(!sidebar.classList.contains("open")); });
    sidebar.addEventListener("click", function (e) {
      var a = e.target.closest && e.target.closest("a");
      if (a && !a.getAttribute("href").startsWith("#")) setSidebar(false);
    });
    if (backdrop) backdrop.addEventListener("click", function () { setSidebar(false); });
  }

  /* ---------- 复制代码 / 复制章节链接 ---------- */
  document.addEventListener("click", function (e) {
    var btn = e.target.closest && e.target.closest(".code-head .copy");
    if (!btn) return;
    var code = btn.closest(".code-block").querySelector("code");
    if (!code) return;
    var text = code.innerText;
    var done = function () {
      var old = btn.textContent;
      btn.textContent = "已复制 ✓";
      setTimeout(function () { btn.textContent = old; }, 1600);
    };
    var fallback = function () {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand("copy"); done(); } catch (err) {}
      document.body.removeChild(ta);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(fallback);
    } else fallback();
  });
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest(".anchor");
    if (!a) return;
    var url = location.href.split("#")[0] + a.getAttribute("href");
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(function () { showToast("章节链接已复制"); }).catch(function () {});
    }
  });

  /* ---------- 图示放大 ---------- */
  var dlg = $("#diagramDialog");
  if (dlg && typeof dlg.showModal === "function") {
    document.addEventListener("click", function (e) {
      var btn = e.target.closest && e.target.closest(".diagram-zoom");
      if (!btn) return;
      var fig = btn.closest("figure.diagram");
      if (!fig) return;
      var clone = fig.cloneNode(true);
      var dbody = $("#diagramDialogBody");
      dbody.innerHTML = "";
      dbody.appendChild(clone);
      var cap = fig.querySelector("figcaption");
      $("#diagramDialogTitle").textContent = cap ? cap.textContent : "图示预览";
      if (typeof dlg.showModal === "function") dlg.showModal();
      else dlg.setAttribute("open", "open");
    });
    var dlgClose = $("#diagramDialogClose");
    if (dlgClose) dlgClose.addEventListener("click", function () { dlg.close(); });
    dlg.addEventListener("click", function (e) {
      if (e.target === dlg) dlg.close();
    });
  }

  /* ---------- 搜索面板（懒加载索引） ---------- */
  var overlay = $("#searchOverlay");
  var searchInput = $("#searchInput");
  var searchResults = $("#searchResults");
  var searchTrigger = $("#searchTrigger");
  var searchIndex = window.SITE_SEARCH_INDEX || null;
  var indexLoading = false;
  var indexCallbacks = [];
  var activeIdx = -1;
  var lastFocus = null;
  var SEARCH_TIPS = ["goroutine", "channel", "接口", "slice", "defer", "反射", "unsafe"];

  function loadIndex(cb) {
    if (searchIndex) { cb(); return; }
    indexCallbacks.push(cb);
    if (indexLoading) return;
    indexLoading = true;
    var s = document.createElement("script");
    s.src = "assets/search-index.js";
    s.onload = function () {
      searchIndex = window.SITE_SEARCH_INDEX || [];
      indexLoading = false;
      var cbs = indexCallbacks; indexCallbacks = [];
      cbs.forEach(function (f) { f(); });
    };
    s.onerror = function () {
      searchIndex = [];
      indexLoading = false;
      var cbs = indexCallbacks; indexCallbacks = [];
      cbs.forEach(function (f) { f(); });
    };
    document.head.appendChild(s);
  }
  function escHtml(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }
  function escReg(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }
  function tokenize(q) {
    var parts = String(q).toLowerCase().split(/\s+/), out = [];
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
    var start = Math.max(0, pos - 28), end = Math.min(text.length, pos + 92);
    return (start > 0 ? "…" : "") + text.slice(start, end) + (end < text.length ? "…" : "");
  }
  function collect(query) {
    var tokens = tokenize(query);
    var hits = [];
    if (!tokens.length || !searchIndex) return { hits: hits, total: 0, tokens: tokens };
    searchIndex.forEach(function (page) {
      var pTitle = (page.t || "").toLowerCase(), pDesc = (page.d || "").toLowerCase();
      if (tokens.every(function (t) { return pTitle.indexOf(t) !== -1 || pDesc.indexOf(t) !== -1; })) {
        hits.push({ f: page.f, id: "", part: page.p || "", chapter: page.t, title: page.t, body: page.d || "", score: 8 + tokens.length * 2 });
      }
      (page.s || []).forEach(function (s) {
        var title = (s.t || "").toLowerCase(), bodyText = s.b || s.d || "", bodyl = bodyText.toLowerCase(), gist = (s.d || "").toLowerCase();
        var ok = true, score = 0;
        for (var i = 0; i < tokens.length; i++) {
          var t = tokens[i], inT = title.indexOf(t) !== -1, inB = bodyl.indexOf(t) !== -1 || gist.indexOf(t) !== -1;
          if (!inT && !inB) { ok = false; break; }
          score += inT ? 6 : 1;
        }
        if (ok) {
          hits.push({ f: page.f, id: s.id, part: page.p || "", chapter: page.t, title: s.t, body: bodyText, score: score + (title.indexOf(tokens[0]) === 0 ? 2 : 0) });
        }
      });
    });
    hits.sort(function (a, b) { return b.score - a.score; });
    return { hits: hits.slice(0, 36), total: hits.length, tokens: tokens };
  }
  function renderDefault() {
    if (!searchResults) return;
    var chips = SEARCH_TIPS.map(function (t) { return '<button type="button" class="sr-chip" data-q="' + escHtml(t) + '">' + escHtml(t) + '</button>'; }).join("");
    var html = '<div class="sr-tips"><h4>试试搜索这些主题</h4><div class="sr-chips">' + chips + '</div>';
    html += '<h4>支持多个关键词，用空格分开</h4><div class="sr-chips">' +
      '<button type="button" class="sr-chip" data-q="channel 缓冲">channel 缓冲</button>' +
      '<button type="button" class="sr-chip" data-q="接口 nil">接口 nil</button>' +
      '<button type="button" class="sr-chip" data-q="结构体 标签">结构体 标签</button>' +
      '<button type="button" class="sr-chip" data-q="unsafe.Pointer uintptr">unsafe.Pointer uintptr</button></div></div>';
    searchResults.innerHTML = html;
  }
  function renderSearch(query) {
    if (!searchResults) return;
    query =query.trim();
    if (!query) { renderDefault(); activeIdx = -1; return; }
    if (!searchIndex) {
      searchResults.innerHTML = '<div class="sr-empty">正在加载搜索索引…</div>';
      loadIndex(function () { renderSearch(searchInput.value); });
      return;
    }
    var res = collect(query), tokens = res.tokens;
    if (!res.hits.length) {
      searchResults.innerHTML = '<div class="sr-empty">没有找到与“' + escHtml(query) + '”相关的内容。<br>换个关键词，或者只输入一个词试试。</div>';
    } else {
      var html = '<div class="sr-head">找到 ' + res.total + ' 条结果' + (res.total > res.hits.length ? '（显示前 ' + res.hits.length + ' 条）' : '') + '</div>';
      html += res.hits.map(function (h) {
        var href = h.f + (h.id ? "#" + h.id : "");
        var ex = excerpt(h.body || "", tokens);
        return '<a class="sr-item" href="' + href + '" role="option"><span class="sr-meta"><span class="sr-part">' + escHtml(h.part) + '</span><span>·</span><span>' + escHtml(h.chapter) + '</span></span>' +
          '<span class="sr-title">' + highlight(h.title, tokens) + '</span>' +
          (ex ? '<span class="sr-desc">' + highlight(ex, tokens) + '</span>' : '') + '</a>';
      }).join("");
      searchResults.innerHTML = html;
    }
    activeIdx = -1;
  }
  function setActive(n) {
    var items = $$("a.sr-item", searchResults);
    if (!items.length) return;
    activeIdx = (n + items.length) % items.length;
    each(items, function (a, i) { a.classList.toggle("active", i === activeIdx); });
    items[activeIdx].scrollIntoView({ block: "nearest" });
  }
  function openSearch() {
    if (!overlay) return;
    lastFocus = document.activeElement;
    overlay.hidden = false;
    body.classList.add("search-open");
    if (searchInput) {
      searchInput.value = "";
      renderDefault();
      setTimeout(function () { searchInput.focus(); }, 20);
    }
    loadIndex(function () {});
  }
  function closeSearch() {
    if (!overlay || overlay.hidden) return;
    overlay.hidden = true;
    body.classList.remove("search-open");
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  if (overlay) {
    if (searchTrigger) searchTrigger.addEventListener("click", openSearch);
    var searchClose = $("#searchClose");
    if (searchClose) searchClose.addEventListener("click", closeSearch);
    overlay.addEventListener("mousedown", function (e) { if (e.target === overlay) closeSearch(); });
    var debounce = null;
    if (searchInput) {
      searchInput.addEventListener("input", function () {
        clearTimeout(debounce);
        debounce = setTimeout(function () { renderSearch(searchInput.value); }, 90);
      });
      searchInput.addEventListener("keydown", function (e) {
        if (e.key === "ArrowDown") { e.preventDefault(); setActive(activeIdx + 1); }
        else if (e.key === "ArrowUp") { e.preventDefault(); setActive(activeIdx - 1); }
        else if (e.key === "Enter") {
          var items = $$("a.sr-item", searchResults);
          var target = activeIdx >= 0 ? items[activeIdx] : items[0];
          if (target) { window.location.href = target.getAttribute("href"); closeSearch(); }
        }
      });
      searchResults.addEventListener("click", function (e) {
        var chip = e.target.closest && e.target.closest(".sr-chip");
        if (!chip) return;
        searchInput.value = chip.getAttribute("data-q");
        searchInput.focus();
        renderSearch(searchInput.value);
      });
    }
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") {
        if (!overlay.hidden) { closeSearch(); return; }
        setSidebar(false);
      }
      var tag = (document.activeElement && document.activeElement.tagName) || "";
      var typing = tag === "INPUT" || tag === "TEXTAREA" || (document.activeElement && document.activeElement.isContentEditable);
      if (!typing && (e.key === "/" || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k"))) {
        e.preventDefault();
        openSearch();
      }
    });
  }

  /* ---------- 学习进度（按节自动记录 + 章节已读） ---------- */
  var STORE_KEY = "gopl2-progress-v1";
  var currentChapter = body.getAttribute("data-chapter") || "";
  var secNodes = $$(".prose h2[data-sec]");
  var validIds = secNodes.map(function (h) { return h.id; });

  function loadStore() {
    try {
      var o = JSON.parse(localStorage.getItem(STORE_KEY) || "{}");
      if (!o || typeof o !== "object") o = {};
      if (!o.chapters || typeof o.chapters !== "object") o.chapters = {};
      return o;
    } catch (e) { return { chapters: {} }; }
  }
  function saveStore(s) { try { localStorage.setItem(STORE_KEY, JSON.stringify(s)); } catch (e) {} }
  function chapterState(store, key) {
    var c = store.chapters[key] || {};
    var total = (DATA.chapters[key] && DATA.chapters[key].sections) || 0;
    var visited = c.visited || [];
    if (c.done) visited = null;
    var count = c.done ? total : Math.min(total, visited.length);
    return { done: !!c.done, count: count, total: total, visited: visited };
  }
  function allChapterKeys() { return Object.keys(DATA.chapters || {}); }

  function updateProgressUI() {
    var store = loadStore();
    var curState = currentChapter ? chapterState(store, currentChapter) : null;
    var curVisited = null;
    if (currentChapter) {
      if (curState.done) curVisited = validIds.slice();
      else {
        curVisited = (store.chapters[currentChapter] && store.chapters[currentChapter].visited) || [];
      }
    }
    /* 侧栏 */
    each($$("[data-chapter-link]"), function (a) {
      var key = a.getAttribute("data-chapter-link");
      var st = chapterState(store, key);
      var pct = st.total ? Math.round(st.count / st.total * 100) : 0;
      var bar = $(".sl-progress i", a);
      if (bar) bar.style.width = pct + "%";
      a.classList.toggle("done", st.done);
      a.classList.toggle("started", st.count > 0);
    });
    /* 当前页 chip / 目录 / 进度文字 */
    each($$("[data-chapter-chip]"), function (el) {
      var key = el.getAttribute("data-chapter-chip");
      var st = chapterState(store, key);
      el.textContent = st.done ? "已读完 ✓" : "已学 " + st.count + " / " + st.total + " 节";
      el.classList.toggle("is-done", st.done);
    });
    if (currentChapter) {
      var visitedSet = {};
      (curVisited || []).forEach(function (id) { visitedSet[id] = true; });
      each($$("[data-toc-id]"), function (a) {
        a.classList.toggle("visited", !!visitedSet[a.getAttribute("data-toc-id")]);
      });
      var tp = $("[data-toc-progress]");
      if (tp && curState) tp.textContent = curState.done ? curState.total + "/" + curState.total : curState.count + "/" + curState.total;
      var toggle = $("[data-read-toggle]");
      if (toggle && curState) {
        toggle.classList.toggle("done", curState.done);
        toggle.setAttribute("aria-pressed", curState.done ? "true" : "false");
        toggle.textContent = curState.done ? "✓ 已读完（点击取消）" : "标记本章已读";
      }
    }
    /* 首页：总进度 / 分篇 / 卡片 / 继续学习 */
    var doneChapters = 0, visitedSum = 0, totalSections = DATA.book.sections || 0, keys = allChapterKeys();
    keys.forEach(function (k) {
      var st = chapterState(store, k);
      if (st.done) doneChapters++;
      visitedSum += st.count;
    });
    var homePct = totalSections ? Math.round(visitedSum / totalSections * 100) : 0;
    var hp = $("[data-home-percent]");
    if (hp) hp.textContent = homePct + "%";
    var hf = $("[data-home-fill]");
    if (hf) hf.style.width = homePct + "%";
    var hs = $("[data-home-status]");
    if (hs) {
      hs.textContent = visitedSum === 0
        ? "从第 1 章开始，学习进度会自动保存在这台设备上。"
        : "已读完 " + doneChapters + " / " + DATA.book.chapters + " 章 · 已学 " + visitedSum + " / " + totalSections + " 节";
    }
    if (DATA.parts) {
      DATA.parts.forEach(function (part) {
        var done = 0;
        part.chapters.forEach(function (k) { if (chapterState(store, k).done) done++; });
        var pct = part.chapters.length ? Math.round(done / part.chapters.length * 100) : 0;
        each($$('[data-part-fill="' + part.id + '"]'), function (el) { el.style.width = pct + "%"; });
        each($$('[data-part-text="' + part.id + '"]'), function (el) {
          el.textContent = done === part.chapters.length ? "已读完 " + done + " 章" : done + " / " + part.chapters.length + " 章";
        });
      });
    }
    each($$("[data-chapter-card]"), function (card) {
      var key = card.getAttribute("data-chapter-card");
      var st = chapterState(store, key);
      var pct = st.total ? Math.round(st.count / st.total * 100) : 0;
      var bar = $(".cc-bar i", card);
      if (bar) bar.style.width = pct + "%";
      var status = $(".cc-status", card);
      if (status) status.textContent = st.done ? "已读完 ✓" : (st.count > 0 ? "已学 " + st.count + " / " + st.total + " 节" : "未开始");
      card.classList.toggle("done", st.done);
      card.classList.toggle("started", st.count > 0);
    });
    var resumeBtn = $("#resumeBtn"), resumeLabel = $("#resumeLabel");
    if (resumeBtn && store.last && store.last.file) {
      var last = store.last;
      resumeBtn.setAttribute("href", last.file + (last.id ? "#" + last.id : ""));
      if (resumeLabel) {
        var secText = last.secTitle ? " · " + last.secTitle : "";
        var label = "继续学习：" + (last.short || last.title || "") + secText;
        resumeLabel.textContent = label.length > 24 ? label.slice(0, 23) + "…" : label;
      }
      resumeBtn.setAttribute("title", "上次读到：" + last.title + (last.secTitle ? " · " + last.secTitle : ""));
    }
  }

  function saveLast(sectionId, sectionTitle) {
    if (!currentChapter) return;
    var store = loadStore();
    var ch = DATA.chapters[currentChapter] || {};
    var last = store.last || {};
    if (last.key === currentChapter && last.id === sectionId && last.secTitle === sectionTitle) return;
    store.last = {
      key: currentChapter,
      file: (ch.file || currentChapter + ".html"),
      title: ch.title || "",
      short: ch.short || ch.title || "",
      id: sectionId || "",
      secTitle: sectionTitle || "",
      ts: Date.now()
    };
    saveStore(store);
  }

  function markVisitedFromScroll() {
    if (!currentChapter) return;
    var store = loadStore();
    var c = store.chapters[currentChapter] || {};
    if (!c.visited) c.visited = [];
    if (c.done) { saveLast("", ""); return; }
    var changed = false;
    var vh = window.innerHeight || 800;
    var line = vh * 0.72;
    var currentSec = null;
    for (var i = 0; i < secNodes.length; i++) {
      var h = secNodes[i], top = h.getBoundingClientRect().top;
      if (top <= 130) currentSec = h;
      if (top <= line && c.visited.indexOf(h.id) === -1) {
        c.visited.push(h.id);
        changed = true;
      }
    }
    var total = validIds.length;
    if (c.visited.length > total) {
      c.visited = c.visited.filter(function (id) { return validIds.indexOf(id) !== -1; });
    }
    var becameDone = false;
    if (!c.done && total > 0 && c.visited.length >= total) {
      /* 全部小节都看过且滚到章末时自动标记已读 */
      var nearBottom = (window.innerHeight + window.scrollY) >= (document.documentElement.scrollHeight - 80);
      if (nearBottom) { c.done = true; becameDone = true; showToast("本章已学完，自动标记为已读"); }
    }
    if (changed || becameDone) { store.chapters[currentChapter] = c; saveStore(store); }
    if (currentSec) saveLast(currentSec.id, currentSec.textContent.replace(/#\s*$/, "").trim());
    else if (secNodes.length) saveLast("", "");
    if (changed || becameDone) updateProgressUI();
  }

  document.addEventListener("click", function (e) {
    var btn = e.target.closest && e.target.closest("[data-read-toggle]");
    if (!btn) return;
    var key = btn.getAttribute("data-read-toggle");
    var store = loadStore();
    var c = store.chapters[key] || {};
    c.done = !c.done;
    if (c.done) c.visited = validIds.slice();
    store.chapters[key] = c;
    saveStore(store);
    updateProgressUI();
    showToast(c.done ? "已标记本章已读" : "已取消已读标记");
  });

  /* 章节页：进入时记录上次位置 */
  if (currentChapter) {
    saveLast("", "");
    updateProgressUI();
    var tickingProg = false;
    var progTick = function () {
      tickingProg = false;
      markVisitedFromScroll();
    };
    window.addEventListener("scroll", function () {
      if (!tickingProg) { tickingProg = true; window.requestAnimationFrame(progTick); }
    }, { passive: true });
    window.addEventListener("resize", progTick);
    markVisitedFromScroll();
  } else {
    updateProgressUI();
  }

  /* ---------- 目录高亮 + 阅读进度条 + 回到顶部 ---------- */
  var tocLinks = $$(".toc-link, .side-subs a, .toc-inline-list a");
  var heads = $$(".prose h2[id], .prose h3[id]");
  var progressBar = $("#progressBar");
  var toTop = $("#toTop");
  var ticking = false;

  function onScroll() {
    ticking = false;
    var y = window.scrollY || window.pageYOffset || 0;
    if (progressBar) {
      var max = document.documentElement.scrollHeight - window.innerHeight;
      progressBar.style.width = (max > 0 ? Math.min(100, y / max * 100) : 0) + "%";
    }
    if (toTop) toTop.classList.toggle("show", y > 640);
    var currentId = "";
    for (var i = 0; i < heads.length; i++) {
      if (heads[i].getBoundingClientRect().top <= 130) currentId = heads[i].id;
      else break;
    }
    each(tocLinks, function (a) {
      var href = a.getAttribute("href") || "";
      var on = currentId && href === "#" + currentId;
      a.classList.toggle("on", !!on);
      if (on) {
        var box = a.closest(".toc");
        if (box) {
          var r = a.getBoundingClientRect(), br = box.getBoundingClientRect();
          if (r.top < br.top + 46 || r.bottom > br.bottom - 24) a.scrollIntoView({ block: "nearest" });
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
  if (toTop) toTop.addEventListener("click", function () { window.scrollTo({ top: 0, behavior: "smooth" }); });
})();
