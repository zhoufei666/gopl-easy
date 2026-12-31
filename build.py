#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""构建《Go 语言圣经 · 通俗版》静态站点。

读取 src/*.md，生成根目录下的 HTML、assets/search-index.js。
只依赖 Python 标准库。用法：python build.py
"""
import html
import os
import re
import sys

ROOT = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(ROOT, "src")
SITE_NAME = "Go 语言圣经"
SITE_SUFFIX = "通俗版"
SITE_TITLE = "Go 语言圣经 · 通俗版"
SITE_URL = "https://zhoufei666.github.io/gopl-easy/"
SITE_DESC = "《Go 语言圣经》通俗版：把晦涩的长句讲直白，把跳过的细节补完整，配可运行的示例程序，按原书章节循序渐进。"
GITHUB_URL = "https://github.com/zhoufei666/gopl-easy"

# 页面顺序（与 sidebar、翻页、搜索索引一致）
ORDER = ["front", "ch01", "ch02", "ch03", "ch04", "ch05", "ch06", "ch07",
         "ch08", "ch09", "ch10", "ch11", "ch12", "ch13", "appendix"]
GROUP = {
    "front": ("开始", "序与前言"),
    "appendix": ("附录", "附录"),
}
for _i in range(1, 14):
    GROUP["ch%02d" % _i] = ("正文", None)

# ---------- 行内与代码高亮 ----------

GO_KEYWORDS = set("""break default func interface select case defer go map struct
chan else goto package switch const fallthrough if range type continue for import return var""".split())
GO_TYPES = set("""bool byte complex64 complex128 error float32 float64 int int8 int16 int32 int64
rune string uint uint8 uint16 uint32 uint64 uintptr any comparable""".split())
GO_LITERALS = {"true", "false", "nil", "iota"}
GO_BUILTINS = set("""append cap close complex copy delete imag len make new panic print println
real recover min max clear""".split())

GO_TOKEN = re.compile(r"""
    (?P<cmt>//[^\n]*|/\*[\s\S]*?\*/)
  | (?P<str>`[^`]*`|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')
  | (?P<num>0[xX][0-9a-fA-F_]+|0[bB][01_]+|0[oO][0-7_]+|(?:\d[\d_]*(?:\.[\d_]*)?|\.\d[\d_]*)(?:[eE][+-]?[\d_]+)?i?)
  | (?P<id>[A-Za-z_\u4e00-\u9fff][A-Za-z0-9_\u4e00-\u9fff]*)
  | (?P<ws>\s+)
  | (?P<other>.)
""", re.X)


def esc(s):
    return html.escape(s, quote=False)


def highlight_go(code):
    out = []
    for m in GO_TOKEN.finditer(code):
        kind = m.lastgroup
        text = m.group()
        e = esc(text)
        if kind == "cmt":
            out.append('<span class="cmt">%s</span>' % e)
        elif kind == "str":
            out.append('<span class="str">%s</span>' % e)
        elif kind == "num":
            out.append('<span class="num">%s</span>' % e)
        elif kind == "id":
            if text in GO_KEYWORDS:
                out.append('<span class="kw">%s</span>' % e)
            elif text in GO_TYPES:
                out.append('<span class="typ">%s</span>' % e)
            elif text in GO_LITERALS:
                out.append('<span class="lit">%s</span>' % e)
            elif text in GO_BUILTINS:
                out.append('<span class="bi">%s</span>' % e)
            else:
                out.append(e)
        else:
            out.append(e)
    return "".join(out)


def highlight_bash(code):
    """终端代码：只给 # 注释上色，字符串原样。"""
    out = []
    for line in code.split("\n"):
        idx = None
        in_s = None
        for k, ch in enumerate(line):
            if in_s:
                if ch == in_s:
                    in_s = None
            elif ch in "'\"":
                in_s = ch
            elif ch == "#" and (k == 0 or line[k - 1].isspace()):
                idx = k
                break
        if idx is None:
            out.append(esc(line))
        else:
            out.append(esc(line[:idx]) + '<span class="cmt">' + esc(line[idx:]) + "</span>")
    return "\n".join(out)


LANG_LABEL = {
    "go": "Go", "bash": "终端", "sh": "终端", "text": "输出", "html": "HTML",
    "json": "JSON", "sql": "SQL", "yaml": "YAML", "xml": "XML", "plain": "文本",
}


def render_code(code, lang):
    lang = (lang or "text").lower()
    code = code.rstrip("\n")
    if lang == "go":
        body = highlight_go(code)
    elif lang in ("bash", "sh"):
        body = highlight_bash(code)
    else:
        body = esc(code)
    label = LANG_LABEL.get(lang, lang.upper())
    cls = "code-block" + (" is-output" if lang == "text" else "")
    return ('<div class="%s"><div class="code-head"><span class="lang">%s</span>'
            '<button class="copy" type="button" aria-label="复制代码">复制</button></div>'
            '<pre><code class="language-%s">%s</code></pre></div>') % (cls, label, lang, body)


def inline(text):
    """行内 Markdown：`code`、**粗体**、*斜体*、[链接](url)。"""
    slots = []

    def put(html_piece):
        slots.append(html_piece)
        return "\x00%d\x00" % (len(slots) - 1)

    # 行内代码先抽出来，内部不再解析
    text = re.sub(r"`([^`]+)`", lambda m: put("<code>%s</code>" % esc(m.group(1))), text)
    # 图片
    text = re.sub(r"!\[([^\]]*)\]\(([^)\s]+)\)",
                  lambda m: put('<img src="%s" alt="%s" loading="lazy">' % (esc(m.group(2)), esc(m.group(1)))),
                  text)
    # 链接
    def link(m):
        label, url = m.group(1), m.group(2)
        ext = url.startswith("http")
        attrs = ' target="_blank" rel="noopener"' if ext else ""
        return put('<a href="%s"%s>%s</a>' % (esc(url), attrs, inline(label)))
    text = re.sub(r"\[([^\]]+)\]\(([^)\s]+)\)", link, text)
    text = esc(text)
    text = re.sub(r"\*\*([^*]+)\*\*", r"<strong>\1</strong>", text)
    text = re.sub(r"(?<![*\w])\*([^*\n]+)\*(?![*\w])", r"<em>\1</em>", text)
    # 恢复占位
    while "\x00" in text:
        text = re.sub(r"\x00(\d+)\x00", lambda m: slots[int(m.group(1))], text)
    return text


def strip_tags(s):
    s = re.sub(r"<[^>]+>", "", s)
    return html.unescape(s)


def slugify(text):
    t = strip_tags(text).strip().lower()
    t = re.sub(r"[`*]", "", t)
    t = re.sub(r"[^\w\u4e00-\u9fff\s-]", " ", t)
    t = re.sub(r"[\s_]+", "-", t).strip("-")
    t = re.sub(r"-{2,}", "-", t)
    return t or "section"


# ---------- 块级渲染 ----------

HEAD_RE = re.compile(r"^(#{1,4})\s+(.*?)\s*#*\s*$")
FENCE_RE = re.compile(r"^```([A-Za-z0-9_+-]*)\s*$")
CALLOUT_RE = re.compile(r"^:::\s*([a-zA-Z]+)(?:\s+(.*))?$")
LI_RE = re.compile(r"^(\s*)([-*+]|\d+\.)\s+(.*)$")
RAW_RE = re.compile(r"^<(div|figure|section|details|table|p|ul|ol|pre|blockquote|img|iframe|hr|aside|svg)\b", re.I)
HR_RE = re.compile(r"^(\*{3,}|-{3,}|_{3,})\s*$")

CALLOUT_DEFAULT_TITLE = {
    "tip": "小贴士",
    "note": "划重点",
    "warn": "易错点",
    "key": "核心概念",
}


class Renderer:
    def __init__(self, page_key):
        self.page_key = page_key
        self.used_ids = set()
        self.toc = []          # [(level, id, html_title, plain_title)]
        self.sections = []     # for search index: [{id, title, text}]
        self.cur = None
        self.h1 = None

    def unique_id(self, base):
        pid = base
        k = 2
        while pid in self.used_ids:
            pid = "%s-%d" % (base, k)
            k += 1
        self.used_ids.add(pid)
        return pid

    def add_text(self, text):
        if self.cur is not None:
            t = re.sub(r"\s+", " ", text).strip()
            if t:
                self.cur["text"].append(t)

    def heading(self, level, raw):
        title_html = inline(raw)
        plain = strip_tags(title_html).strip()
        if level == 1:
            self.h1 = title_html
            return '<h1 id="%s">%s</h1>' % (self.unique_id(slugify(plain)), title_html)
        hid = self.unique_id(slugify(plain))
        if level == 2:
            self.cur = {"id": hid, "title": plain, "text": []}
            self.sections.append(self.cur)
        if level in (2, 3):
            self.toc.append((level, hid, title_html, plain))
        if level == 4 and self.cur is not None:
            pass
        return ('<h%d id="%s">%s <a class="anchor" href="#%s" aria-label="锚点">#</a></h%d>'
                % (level, hid, title_html, hid, level))

    def render_blocks(self, lines):
        out = []
        i, n = 0, len(lines)
        while i < n:
            line = lines[i]
            if not line.strip():
                i += 1
                continue
            m = FENCE_RE.match(line)
            if m:
                lang = m.group(1) or "text"
                j = i + 1
                buf = []
                while j < n and not re.match(r"^```\s*$", lines[j]):
                    buf.append(lines[j])
                    j += 1
                out.append(render_code("\n".join(buf), lang))
                i = j + 1
                continue
            m = CALLOUT_RE.match(line)
            if m:
                kind = m.group(1).lower()
                title = (m.group(2) or "").strip() or CALLOUT_DEFAULT_TITLE.get(kind, kind)
                j = i + 1
                buf = []
                while j < n and lines[j].strip() != ":::":
                    buf.append(lines[j])
                    j += 1
                inner = self.render_blocks(buf)
                out.append('<div class="callout callout-%s"><div class="callout-title">%s</div>'
                           '<div class="callout-body">%s</div></div>'
                           % (kind, inline(title), inner))
                i = j + 1
                continue
            m = HEAD_RE.match(line)
            if m:
                out.append(self.heading(len(m.group(1)), m.group(2)))
                i += 1
                continue
            if HR_RE.match(line):
                out.append("<hr>")
                i += 1
                continue
            if RAW_RE.match(line):
                buf = [line]
                j = i + 1
                while j < n and lines[j].strip():
                    buf.append(lines[j])
                    j += 1
                out.append("\n".join(buf))
                i = j
                continue
            if line.startswith(">"):
                buf = []
                j = i
                while j < n and lines[j].startswith(">"):
                    buf.append(re.sub(r"^>\s?", "", lines[j]))
                    j += 1
                cm = re.match(r"^\[!(\w+)\]\s*(.*)$", buf[0].strip())
                if cm:
                    kind = cm.group(1).lower()
                    title = cm.group(2).strip() or CALLOUT_DEFAULT_TITLE.get(kind, kind)
                    inner = self.render_blocks(buf[1:])
                    out.append('<div class="callout callout-%s"><div class="callout-title">%s</div>'
                               '<div class="callout-body">%s</div></div>'
                               % (kind, inline(title), inner))
                else:
                    inner = self.render_blocks(buf)
                    out.append("<blockquote>%s</blockquote>" % inner)
                i = j
                continue
            # 表格
            if "|" in line and i + 1 < n and re.match(
                    r"^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)+\|?\s*$", lines[i + 1].strip()):
                header = [c.strip() for c in line.strip().strip("|").split("|")]
                j = i + 2
                rows = []
                while j < n and lines[j].strip() and "|" in lines[j]:
                    rows.append([c.strip() for c in lines[j].strip().strip("|").split("|")])
                    j += 1
                t = ['<div class="table-wrap"><table><thead><tr>']
                for h in header:
                    t.append("<th>%s</th>" % inline(h))
                t.append("</tr></thead><tbody>")
                for r in rows:
                    t.append("<tr>" + "".join("<td>%s</td>" % inline(c) for c in r) + "</tr>")
                    self.add_text(" ".join(strip_tags(inline(c)) for c in r))
                t.append("</tbody></table></div>")
                out.append("".join(t))
                i = j
                continue
            if LI_RE.match(line):
                html_list, j = self.render_list(lines, i)
                out.append(html_list)
                i = j
                continue
            # 段落
            buf = [line]
            j = i + 1
            while j < n and lines[j].strip() and not self.starts_block(lines, j):
                buf.append(lines[j])
                j += 1
            para_html = inline("\n".join(buf))
            self.add_text(strip_tags(para_html))
            out.append("<p>%s</p>" % para_html)
            i = j
        return "\n".join(out)

    def starts_block(self, lines, j):
        line = lines[j]
        if FENCE_RE.match(line) or CALLOUT_RE.match(line) or HEAD_RE.match(line) or HR_RE.match(line):
            return True
        if line.startswith(">") or RAW_RE.match(line) or LI_RE.match(line):
            return True
        if "|" in line and j + 1 < len(lines) and re.match(
                r"^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)+\|?\s*$", lines[j + 1].strip()):
            return True
        return False

    def render_list(self, lines, i):
        n = len(lines)
        first = LI_RE.match(lines[i])
        base = len(first.group(1))
        content_indent = base + len(first.group(2)) + 1
        ordered = first.group(2)[0].isdigit()
        items = []
        j = i
        while j < n:
            line = lines[j]
            if not line.strip():
                k = j + 1
                while k < n and not lines[k].strip():
                    k += 1
                if k < n and len(lines[k]) - len(lines[k].lstrip()) > base:
                    items[-1].append("")
                    j += 1
                    continue
                nxt = LI_RE.match(lines[k]) if k < n else None
                if nxt and len(nxt.group(1)) == base and nxt.group(2)[0].isdigit() == ordered:
                    items[-1].append("")
                    j += 1
                    continue
                break
            m = LI_RE.match(line)
            ind = len(line) - len(line.lstrip())
            if m and len(m.group(1)) == base:
                items.append([m.group(3)])
                j += 1
                continue
            if ind > base and items:
                strip = min(ind, content_indent)
                items[-1].append(line[strip:])
                j += 1
                continue
            break
        tag = "ol" if ordered else "ul"
        start = ""
        if ordered:
            num = int(re.match(r"\d+", first.group(2)).group(0))
            if num != 1:
                start = ' start="%d"' % num
        parts = ["<%s%s>" % (tag, start)]
        for item in items:
            head = item[0]
            rest = item[1:]
            if any(x.strip() for x in rest):
                inner = inline(head) + self.render_blocks(rest)
                parts.append("<li>%s</li>" % inner)
                self.add_text(strip_tags(inline(head)))
            else:
                txt = " ".join([head] + [x.strip() for x in rest if x.strip()])
                parts.append("<li>%s</li>" % inline(txt))
                self.add_text(strip_tags(inline(txt)))
        parts.append("</%s>" % tag)
        return "\n".join(parts), j

    def render(self, md):
        lines = md.replace("\r\n", "\n").split("\n")
        body = self.render_blocks(lines)
        return body


# ---------- front matter ----------

def parse_doc(text):
    meta = {}
    text = text.replace("\r\n", "\n")
    if text.startswith("---\n"):
        end = text.find("\n---\n", 4)
        if end != -1:
            block = text[4:end]
            for ln in block.split("\n"):
                if ":" in ln:
                    k, v = ln.split(":", 1)
                    meta[k.strip()] = v.strip()
            text = text[end + 5:]
    return meta, text


# ---------- 页面骨架 ----------

def page_metrics(md, body):
    """估算阅读时长（中文 500 字/分钟 + 代码 30 行/分钟）并统计小节、代码块数量。"""
    cn = len(re.findall(r"[\u4e00-\u9fff]", md))
    code_lines = 0
    for m in re.finditer(r"```[A-Za-z0-9_+-]*\n(.*?)```", md, re.S):
        code_lines += len(m.group(1).rstrip("\n").split("\n"))
    minutes = max(1, int(round(cn / 500.0 + code_lines / 30.0)))
    sections = len(re.findall(r"(?m)^## \d", md))
    if sections == 0:
        sections = len(re.findall(r"(?m)^## ", md))
    codes = body.count('class="code-block"')  # 只统计代码块，不含输出块
    return {"minutes": minutes, "sections": sections, "codes": codes}


def head_tags(doc_title, desc, rel_prefix=""):
    """各页面共用的 head 元信息：favicon、主题色、Open Graph。"""
    url = SITE_URL + (rel_prefix + ".html" if rel_prefix else "")
    return """<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="description" content="{desc}">
<meta name="theme-color" content="#00add8">
<title>{doc_title}</title>
<link rel="icon" href="assets/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="assets/style.css">
<meta property="og:type" content="website">
<meta property="og:site_name" content="{site_name} · {site_suffix}">
<meta property="og:title" content="{doc_title}">
<meta property="og:description" content="{desc}">
<meta property="og:url" content="{url}">
<meta name="twitter:card" content="summary">
<meta name="twitter:title" content="{doc_title}">
<meta name="twitter:description" content="{desc}">""".format(
        desc=esc(desc), doc_title=esc(doc_title), url=esc(url),
        site_name=SITE_NAME, site_suffix=SITE_SUFFIX)


def article_extras(meta, toc, current):
    """h1 下方的文章信息条与移动端折叠目录。"""
    parts = ['<div class="article-meta">']
    parts.append('<span>约 %d 分钟</span>' % meta["minutes"])
    parts.append('<span>%d 节</span>' % meta["sections"])
    parts.append('<span>%d 段代码</span>' % meta["codes"])
    if current.startswith("ch"):
        parts.append('<span class="meta-status" data-read-status="%s">未读</span>' % current)
    parts.append("</div>")
    toc2 = [(hid, inline(plain)) for level, hid, _, plain in toc if level == 2]
    if toc2:
        parts.append('<details class="toc-inline"><summary>本页目录</summary><div class="toc-inline-list">')
        for hid, txt in toc2:
            parts.append('<a href="#%s">%s</a>' % (hid, txt))
        parts.append("</div></details>")
    return "\n".join(parts)


def sidebar_html(current, pages, toc2):
    parts = ['<aside id="sidebar" class="sidebar" aria-label="站点目录">',
             '<div class="side-brand"><a href="index.html">%s · %s</a></div>' % (SITE_NAME, SITE_SUFFIX)]
    last_group = None
    for key in ORDER:
        p = pages[key]
        grp = GROUP[key][0]
        if grp != last_group:
            if last_group is not None:
                parts.append("</div>")
            parts.append('<div class="side-group">%s</div><div class="side-list">' % grp)
            last_group = grp
        active = " active" if key == current else ""
        aria = ' aria-current="page"' if key == current else ""
        read_attr = (' data-read-link="%s"' % key) if key.startswith("ch") else ""
        parts.append('<a class="side-link%s" href="%s"%s%s>%s</a>'
                     % (active, p["file"], aria, read_attr, esc(p["title"])))
        if key == current and toc2:
            parts.append('<div class="side-subs">')
            for hid, plain in toc2:
                parts.append('<a href="#%s">%s</a>' % (hid, inline(plain)))
            parts.append("</div>")
    parts.append("</div>")
    parts.append('<div class="side-foot"><a href="index.html">← 返回首页</a><br>'
                 '<a href="%s" target="_blank" rel="noopener">GitHub 仓库</a> · '
                 '<a href="%s" target="_blank" rel="noopener">原中文版</a></div>'
                 % (GITHUB_URL, "https://gopl-zh.github.io/"))
    parts.append("</aside>")
    return "\n".join(parts)


def page_shell(current, pages, body, toc, toc2, prev_key, next_key, meta):
    title = pages[current]["title"]
    desc = pages[current].get("desc") or SITE_DESC
    doc_title = "%s · %s" % (title, SITE_TITLE) if current != "index" else SITE_TITLE
    side = sidebar_html(current, pages, toc2)
    toc_parts = ['<aside class="toc" aria-label="本页目录"><div class="toc-title">本页目录</div>']
    for level, hid, title_html, plain in toc:
        toc_parts.append('<a class="toc-l%d" href="#%s">%s</a>' % (level, hid, title_html))
    toc_parts.append("</aside>")
    pager = ""
    if prev_key or next_key:
        pl = pages[prev_key] if prev_key else None
        nl = pages[next_key] if next_key else None
        pager = '<nav class="pager" aria-label="章节翻页"><div class="pager-inner">'
        if pl:
            pager += ('<a class="pager-prev" href="%s"><span>← 上一页</span><strong>%s</strong></a>'
                      % (pl["file"], esc(pl["title"])))
        if nl:
            pager += ('<a class="pager-next" href="%s"><span>下一页 →</span><strong>%s</strong></a>'
                      % (nl["file"], esc(nl["title"])))
        pager += "</div></nav>"
    read_bar = ""
    if current.startswith("ch"):
        read_bar = ('<div class="read-bar"><button class="read-toggle" type="button" '
                    'data-read-toggle="%s" aria-pressed="false">标记本章已读</button></div>' % current)
    return """<!DOCTYPE html>
<html lang="zh-CN" data-theme="light">
<head>
{head}
</head>
<body data-page="{current}">
<a class="skip-link" href="#content">跳到正文</a>
<header class="topbar">
  <button id="menuBtn" class="icon-btn" type="button" aria-label="打开目录" aria-expanded="false">☰</button>
  <a class="topbrand" href="index.html">{site_name} <span>· {site_suffix}</span></a>
  <div class="search-box" role="search">
    <input id="searchInput" type="search" placeholder="搜索章节、概念或函数…" autocomplete="off" aria-label="站内搜索">
    <kbd class="search-kbd" aria-hidden="true">/</kbd>
    <div id="searchResults" class="search-results" role="listbox" aria-label="搜索结果"></div>
  </div>
  <button id="themeBtn" class="icon-btn theme-btn" type="button" aria-label="切换深浅主题">深色</button>
</header>
<div class="progress" aria-hidden="true"><div id="progressBar"></div></div>
<div class="sidebar-backdrop" id="sidebarBackdrop"></div>
<div class="layout">
{sidebar}
  <main class="main" id="content">
    <article class="article">
{body}
    </article>
    {read_bar}
    {pager}
    <footer class="footer">
      <p>《Go 语言圣经》通俗版 · 依据 gopl-zh.github.io 重新整理 · 简单直白，但不把对的讲错。</p>
      <p>原书 © Alan A. A. Donovan &amp; Brian W. Kernighan；中文版由社区译者协作完成，采用 CC-BY 3.0 授权。</p>
      <p><a href="index.html">首页</a> · <a href="{github}" target="_blank" rel="noopener">GitHub 仓库</a> · <a href="https://gopl-zh.github.io/" target="_blank" rel="noopener">原中文版</a></p>
    </footer>
  </main>
{toc}
</div>
<button id="toTop" class="to-top" type="button" aria-label="回到顶部">↑</button>
<div id="toast" class="toast" role="status" aria-live="polite"></div>
<script src="assets/search-index.js"></script>
<script src="assets/app.js"></script>
</body>
</html>
""".format(head=head_tags(doc_title, desc, current), current=current,
           site_name=SITE_NAME, site_suffix=SITE_SUFFIX, sidebar=side, body=body,
           read_bar=read_bar, pager=pager, toc="\n".join(toc_parts), github=GITHUB_URL)


def index_page(pages, stats):
    cards = []
    groups = [("开始", ["front"]), ("正文", ["ch%02d" % i for i in range(1, 14)]), ("附录", ["appendix"])]
    for gname, keys in groups:
        cards.append('<h2 class="catalog-title">%s</h2><div class="catalog">' % gname)
        for k in keys:
            p = pages[k]
            read_attr = (' data-read-link="%s"' % k) if k.startswith("ch") else ""
            extra = ""
            if k.startswith("ch"):
                extra = '<span class="catalog-meta">约 %d 分钟 · %d 节</span>' % (p.get("minutes", 1), p.get("sections", 0))
            cards.append(
                '<a class="catalog-item" href="%s"%s><strong>%s</strong><span>%s</span>%s</a>'
                % (p["file"], read_attr, esc(p["title"]), esc(p.get("summary", "")), extra))
        cards.append("</div>")
    stages = [
        ("01", "语法地基", "第 1–4 章", "从 Hello World 到数组、切片、Map、结构体，先把“Go 代码长什么样”看熟。",
         "ch01.html"),
        ("02", "抽象工具", "第 5–7 章", "函数、方法、接口：学会把逻辑拆开、把类型连起来，写出像样的程序。",
         "ch05.html"),
        ("03", "并发编程", "第 8–9 章", "Goroutine、Channel、锁与内存模型，掌握 Go 最擅长的事。",
         "ch08.html"),
        ("04", "工程实践", "第 10–13 章", "包与工具、测试、反射、底层编程：从能写走向能交付。",
         "ch10.html"),
    ]
    stage_html = "".join(
        '<a class="stage" href="%s"><div class="stage-no">%s</div><div class="stage-body">'
        '<div class="stage-head"><strong>%s</strong><span>%s</span></div><p>%s</p></div></a>'
        % (href, no, name, range_, desc) for no, name, range_, desc, href in stages)
    body = """
<section class="hero">
  <div class="hero-tag">THE GO PROGRAMMING LANGUAGE · 通俗整理版</div>
  <h1>Go 语言圣经 <span>通俗版</span></h1>
  <p class="hero-lead">把晦涩的长句讲直白，把跳过的概念补完整，把断掉的上下文接起来。<br>每一节都有可运行的示例，沿着原书章节循序渐进。</p>
  <div class="hero-actions">
    <a class="btn primary" href="ch01.html">从第 1 章开始 →</a>
    <a class="btn" href="front.html">先读序与前言</a>
  </div>
  <div class="hero-stats">
    <div><strong>{n_ch}</strong><span>章</span></div>
    <div><strong>{n_sec}</strong><span>节</span></div>
    <div><strong>{n_code}</strong><span>段示例代码</span></div>
  </div>
</section>

<section class="block" id="progress-block">
  <div class="progress-card">
    <div class="progress-head">
      <div>
        <h2>学习进度</h2>
        <p class="progress-hint">读完一章，在页面底部点“标记本章已读”。进度只保存在当前浏览器。</p>
      </div>
      <div class="progress-num"><strong data-progress-count>0</strong> / 13 章</div>
    </div>
    <div class="progress-track"><div class="progress-fill" data-progress-fill></div></div>
  </div>
</section>

<section class="block">
  <h2>这一版改了什么</h2>
  <div class="feature-grid">
    <div class="feature"><h3>概念不再跳过</h3><p>每个重要概念先讲“它解决什么问题”，再讲语法和边界，最后用例子落地——不丢步骤，也不留“自己体会”。</p></div>
    <div class="feature"><h3>示例完整可运行</h3><p>核心程序给出完整代码、逐行拆解和运行输出；关键示例经过实际编译验证，读者可以照着重敲。</p></div>
    <div class="feature"><h3>上下文有衔接</h3><p>每章有导读，每节有来龙去脉：这个概念为什么出现在这里、和前一节什么关系、后面会在哪用到。</p></div>
    <div class="feature"><h3>表述直白准确</h3><p>用短句和日常类比代替译文长句，但术语、语义、边界条件以原书为准；容易想当然的地方单独标出。</p></div>
  </div>
</section>

<section class="block">
  <h2>推荐学习路线</h2>
  <p class="section-lead">四个阶段，每阶段都建立在前一阶段之上；第一次读建议按顺序来，回头查资料时再按需跳转。</p>
  <div class="stages">{stages}</div>
</section>

<section class="block" id="catalog">
  <h2>全书目录</h2>
  {cards}
</section>

<section class="block">
  <div class="notice">
    <h3>关于本站</h3>
    <p>本站依据公开的《Go 语言圣经》中文版（<a href="https://gopl-zh.github.io/" target="_blank" rel="noopener">gopl-zh.github.io</a>）重新整理，属于学习用途的通俗化改写。原书英文版由 Alan A. A. Donovan 与 Brian W. Kernighan 合著，中文版由社区协作翻译。内容采用 <a href="https://creativecommons.org/licenses/by/3.0/" target="_blank" rel="noopener">CC-BY 3.0</a> 授权，Go 示例代码遵循 Go 项目的 BSD 协议。</p>
    <p class="notice-sub">阅读建议：先读每章的“本章导读”，知道这一章要解决什么问题；遇到标注“易错点”的段落放慢速度；每段代码最好亲手敲一遍、改一改、看看报错。</p>
  </div>
</section>
""".format(n_ch=stats["chapters"], n_sec=stats["sections"], n_code=stats["code"],
           stages=stage_html, cards="\n".join(cards))
    toc = [(2, "progress-block", "学习进度", "学习进度"),
           (2, "catalog", "全书目录", "全书目录")]
    return """<!DOCTYPE html>
<html lang="zh-CN" data-theme="light">
<head>
{head}
</head>
<body data-page="index">
<a class="skip-link" href="#content">跳到正文</a>
<header class="topbar">
  <button id="menuBtn" class="icon-btn" type="button" aria-label="打开目录" aria-expanded="false">☰</button>
  <a class="topbrand" href="index.html">{site_name} <span>· {site_suffix}</span></a>
  <div class="search-box" role="search">
    <input id="searchInput" type="search" placeholder="搜索章节、概念或函数…" autocomplete="off" aria-label="站内搜索">
    <kbd class="search-kbd" aria-hidden="true">/</kbd>
    <div id="searchResults" class="search-results" role="listbox" aria-label="搜索结果"></div>
  </div>
  <button id="themeBtn" class="icon-btn theme-btn" type="button" aria-label="切换深浅主题">深色</button>
</header>
<div class="sidebar-backdrop" id="sidebarBackdrop"></div>
<div class="layout">
{sidebar}
  <main class="main" id="content">
    <article class="article home">
{body}
    </article>
    <footer class="footer">
      <p>《Go 语言圣经》通俗版 · 依据 gopl-zh.github.io 重新整理 · 简单直白，但不把对的讲错。</p>
      <p>原书 © Alan A. A. Donovan &amp; Brian W. Kernighan；中文版由社区译者协作完成，采用 CC-BY 3.0 授权。</p>
      <p><a href="{github}" target="_blank" rel="noopener">GitHub 仓库</a> · <a href="https://gopl-zh.github.io/" target="_blank" rel="noopener">原中文版</a></p>
    </footer>
  </main>
  <aside class="toc" aria-label="本页目录"><div class="toc-title">本页目录</div>
    <a class="toc-l2" href="#progress-block">学习进度</a>
    <a class="toc-l2" href="#catalog">全书目录</a>
  </aside>
</div>
<button id="toTop" class="to-top" type="button" aria-label="回到顶部">↑</button>
<div id="toast" class="toast" role="status" aria-live="polite"></div>
<script src="assets/search-index.js"></script>
<script src="assets/app.js"></script>
</body>
</html>
""".format(head=head_tags(SITE_TITLE, SITE_DESC), site_name=SITE_NAME, site_suffix=SITE_SUFFIX,
           sidebar=sidebar_html("index", pages, None), body=body, github=GITHUB_URL)


def main():
    pages = {}
    docs = {}
    for key in ORDER:
        path = os.path.join(SRC, key + ".md")
        if not os.path.exists(path):
            print("缺少源文件:", path)
            sys.exit(1)
        raw = open(path, encoding="utf-8").read()
        meta, md = parse_doc(raw)
        docs[key] = (meta, md)

    # 先算出标题元数据，便于各页面侧栏使用
    for key in ORDER:
        meta, md = docs[key]
        m = re.search(r"^#\s+(.*)$", md, re.M)
        h1 = strip_tags(inline(m.group(1))) if m else meta.get("title", key)
        title = meta.get("title") or h1
        pages[key] = {
            "file": key + ".html",
            "title": title,
            "desc": meta.get("desc", ""),
            "summary": meta.get("summary", ""),
        }

    search = []
    stats = {"chapters": 13, "sections": 0, "code": 0}
    for idx, key in enumerate(ORDER):
        meta, md = docs[key]
        r = Renderer(key)
        body = r.render(md)
        metrics = page_metrics(md, body)
        pages[key].update(metrics)
        extras = article_extras(metrics, r.toc, key)
        if "</h1>" in body:
            body = body.replace("</h1>", "</h1>\n" + extras, 1)
        toc2 = [(hid, plain) for level, hid, _, plain in r.toc if level == 2]
        prev_key = ORDER[idx - 1] if idx > 0 else None
        next_key = ORDER[idx + 1] if idx < len(ORDER) - 1 else None
        out = page_shell(key, pages, body, r.toc, toc2, prev_key, next_key, metrics)
        open(os.path.join(ROOT, key + ".html"), "w", encoding="utf-8", newline="\n").write(out)
        # 首页统计不含每章末尾的“本章收束”
        stats["sections"] += len([1 for lv, _, _, plain in r.toc if lv == 2 and "本章收束" not in plain])
        stats["code"] += metrics["codes"]
        # 搜索索引：标题 + 90 字摘要 + 至多 3000 字正文，供全文检索与定位摘录
        secs = []
        for s in r.sections:
            full = re.sub(r"\s+", " ", " ".join(s["text"])).strip()
            secs.append({"t": s["title"], "id": s["id"], "d": full[:90], "b": full[:3000]})
        search.append({"f": key + ".html", "t": pages[key]["title"], "d": pages[key]["desc"], "s": secs})

    js = "window.SITE_SEARCH_INDEX = " + to_json(search) + ";\n"
    open(os.path.join(ROOT, "assets", "search-index.js"), "w", encoding="utf-8", newline="\n").write(js)

    open(os.path.join(ROOT, "index.html"), "w", encoding="utf-8", newline="\n").write(index_page(pages, stats))
    open(os.path.join(ROOT, "404.html"), "w", encoding="utf-8", newline="\n").write(not_found_page(pages))
    open(os.path.join(ROOT, "sitemap.xml"), "w", encoding="utf-8", newline="\n").write(sitemap_xml())
    open(os.path.join(ROOT, "robots.txt"), "w", encoding="utf-8", newline="\n").write(
        "User-agent: *\nAllow: /\nSitemap: %ssitemap.xml\n" % SITE_URL)
    print("构建完成：%d 页，%d 节，%d 段代码" % (len(ORDER), stats["sections"], stats["code"]))


def not_found_page(pages):
    body = """<section class="hero">
  <div class="hero-tag">404 · NOT FOUND</div>
  <h1>这一页走丢了</h1>
  <p class="hero-lead">地址可能写错了，或者页面被移动过。可以回到首页，或者用右上角的搜索（按 <kbd>/</kbd>）直接找章节和概念。</p>
  <div class="hero-actions">
    <a class="btn primary" href="index.html">返回首页</a>
    <a class="btn" href="ch01.html">从第 1 章开始</a>
  </div>
</section>
<section class="block">
  <div class="notice">
    <h3>常去的地方</h3>
    <p>全书目录在<a href="index.html#catalog">首页的“全书目录”</a>；想按学习顺序来，可以从前言里的“怎么读这个版本”开始。</p>
  </div>
</section>"""
    return """<!DOCTYPE html>
<html lang="zh-CN" data-theme="light">
<head>
{head}
</head>
<body data-page="404">
<a class="skip-link" href="#content">跳到正文</a>
<header class="topbar">
  <button id="menuBtn" class="icon-btn" type="button" aria-label="打开目录" aria-expanded="false">☰</button>
  <a class="topbrand" href="index.html">{site_name} <span>· {site_suffix}</span></a>
  <div class="search-box" role="search">
    <input id="searchInput" type="search" placeholder="搜索章节、概念或函数…" autocomplete="off" aria-label="站内搜索">
    <kbd class="search-kbd" aria-hidden="true">/</kbd>
    <div id="searchResults" class="search-results" role="listbox" aria-label="搜索结果"></div>
  </div>
  <button id="themeBtn" class="icon-btn theme-btn" type="button" aria-label="切换深浅主题">深色</button>
</header>
<div class="sidebar-backdrop" id="sidebarBackdrop"></div>
<div class="layout">
{sidebar}
  <main class="main" id="content">
    <article class="article home">
{body}
    </article>
  </main>
</div>
<div id="toast" class="toast" role="status" aria-live="polite"></div>
<script src="assets/search-index.js"></script>
<script src="assets/app.js"></script>
</body>
</html>
""".format(head=head_tags("页面未找到 · " + SITE_TITLE, "页面未找到"),
           site_name=SITE_NAME, site_suffix=SITE_SUFFIX,
           sidebar=sidebar_html("", pages, None), body=body)


def sitemap_xml():
    urls = [SITE_URL] + [SITE_URL + k + ".html" for k in ORDER]
    lines = ['<?xml version="1.0" encoding="UTF-8"?>',
             '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    for u in urls:
        lines.append("  <url><loc>%s</loc></url>" % u)
    lines.append("</urlset>")
    return "\n".join(lines) + "\n"


def to_json(obj):
    import json
    return json.dumps(obj, ensure_ascii=False, separators=(",", ":"))


if __name__ == "__main__":
    main()
