# -*- coding: utf-8 -*-
"""把通俗版（v1）与精读版（v2）的构建产物融合成一个站点。

用法：
    py -3 build_site.py

前提：两个源目录已经各自构建出根目录 HTML。脚本只读取它们，不会改动源目录。
输出：
    index.html / 404.html / assets/...   门户首页与共享切换器
    v1/...                               通俗版页面与资源（已注入版本切换器）
    v2/...                               精读版页面与资源（已注入版本切换器）
"""
import os
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parent
# 融合站点已部署在 gopl-easy 仓库根目录：v1 原源码保存在 git 历史 5cda528，
# 需要重建时用 git worktree 导出到独立目录，并通过 GOPL_V1_SRC 指定；v2 源默认是同级 gopl-easy-2。
V1_SRC = Path(os.environ.get("GOPL_V1_SRC", str(ROOT.parent / "gopl-easy-v1-src")))
V2_SRC = Path(os.environ.get("GOPL_V2_SRC", str(ROOT.parent / "gopl-easy-2")))

SITE_URL = "https://zhoufei666.github.io/gopl-easy/"
PAGES = ["index", "front"] + ["ch%02d" % i for i in range(1, 14)] + ["appendix", "404"]
SITEMAP_PAGES = ["index", "front"] + ["ch%02d" % i for i in range(1, 14)] + ["appendix"]


def switcher_html(ver, fname, floating=False):
    """生成当前页面的版本切换器；当前所在版本高亮。floating 为窄屏固定副本。"""
    cur_attr = ' aria-current="page"'
    v1_attr = cur_attr if ver == "v1" else ""
    v2_attr = cur_attr if ver == "v2" else ""
    cls = "ver-switch ver-floating" if floating else "ver-switch ver-inline"
    return (
        '<nav class="%s" aria-label="切换网站版本">'
        '<span class="ver-label" aria-hidden="true">版本</span>'
        '<a class="ver-home" href="../index.html" title="返回双版本首页">首页</a>'
        '<a class="ver-item" data-ver="v1" href="../v1/%s" title="切换到通俗版"%s>通俗版</a>'
        '<a class="ver-item" data-ver="v2" href="../v2/%s" title="切换到精读版"%s>精读版</a>'
        '</nav>'
    ) % (cls, fname, v1_attr, fname, v2_attr)


def inject(html, ver, fname):
    """向页面注入切换器样式、DOM 与脚本。

    切换器放两份：顶栏内的桌面副本，以及顶栏外的窄屏固定副本。
    顶栏带 backdrop-filter，fixed 子元素会被顶栏“吸住”，所以窄屏副本必须放在 header 外。
    """
    if "</head>" not in html or "</header>" not in html or "</body>" not in html:
        raise ValueError("页面结构不符合预期：%s/%s" % (ver, fname))
    html = html.replace(
        "</head>",
        '<link rel="stylesheet" href="../assets/version-switch.css">\n</head>',
        1,
    )
    html = html.replace(
        "</header>",
        switcher_html(ver, fname, floating=False) + "\n</header>\n" + switcher_html(ver, fname, floating=True),
        1,
    )
    html = html.replace(
        "</body>",
        '<script src="../assets/version-switch.js" defer></script>\n</body>',
        1,
    )
    return html


def copy_version(ver, src):
    out_dir = ROOT / ver
    if out_dir.exists():
        shutil.rmtree(out_dir)
    out_dir.mkdir(parents=True)
    for page in PAGES:
        src_html = src / (page + ".html")
        if not src_html.exists():
            raise FileNotFoundError("缺少页面：%s" % src_html)
        html = src_html.read_text(encoding="utf-8")
        (out_dir / (page + ".html")).write_text(
            inject(html, ver, page + ".html"), encoding="utf-8", newline="\n"
        )
    assets_src = src / "assets"
    if not assets_src.is_dir():
        raise FileNotFoundError("缺少资源目录：%s" % assets_src)
    shutil.copytree(assets_src, out_dir / "assets")
    return len(PAGES)


def write_sitemap():
    urls = [SITE_URL]
    for ver in ("v1", "v2"):
        for page in SITEMAP_PAGES:
            urls.append("%s%s/%s.html" % (SITE_URL, ver, page))
    lines = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ]
    for url in urls:
        lines.append("  <url><loc>%s</loc></url>" % url)
    lines.append("</urlset>")
    (ROOT / "sitemap.xml").write_text("\n".join(lines) + "\n", encoding="utf-8", newline="\n")
    (ROOT / "robots.txt").write_text(
        "User-agent: *\nAllow: /\nSitemap: %ssitemap.xml\n" % SITE_URL,
        encoding="utf-8", newline="\n",
    )


def main():
    for label, src in (("v1", V1_SRC), ("v2", V2_SRC)):
        if not src.is_dir():
            hint = (
                "\n提示：v1 原源码不在当前站点目录里，可从 git 历史导出：\n"
                "  git -C D:\\wwwroot\\gopl-easy worktree add D:\\wwwroot\\gopl-easy-v1-src 5cda528\n"
                "再把环境变量 GOPL_V1_SRC 指向该目录。"
            ) if label == "v1" else ""
            raise SystemExit("找不到 %s 源站点目录：%s%s" % (label, src, hint))
        if src.resolve() == ROOT or not (src / "index.html").exists():
            raise SystemExit("%s 源目录无效（不能是当前站点目录自身，且需先构建出 index.html）：%s" % (label, src))
    n1 = copy_version("v1", V1_SRC)
    n2 = copy_version("v2", V2_SRC)

    # 门户自己的图标复用精读版 favicon
    fav = V2_SRC / "assets" / "favicon.svg"
    if fav.exists():
        shutil.copyfile(fav, ROOT / "assets" / "favicon.svg")

    (ROOT / ".nojekyll").write_text("", encoding="utf-8")
    write_sitemap()
    print("融合站点构建完成：门户首页 + v1 %d 页 + v2 %d 页，切换器已注入 %d 页" % (n1, n2, n1 + n2))


if __name__ == "__main__":
    main()
