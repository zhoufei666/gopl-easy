# Go 语言圣经 · 通俗版（双版本融合站）

同一本书的两个版本融合在一个静态网站里：

- 根目录 `index.html`：门户首页，介绍两版并进入各自站点；
- `/v1/`：通俗版（原 `gopl-easy` 通俗版的构建产物，已注入版本切换器）；
- `/v2/`：精读版（`D:\wwwroot\gopl-easy-2` 的构建产物，已注入版本切换器）。

## 怎么查看

直接双击根目录 `index.html`，或在 `D:\wwwroot` 下起一个本地服务器（模拟线上 `/gopl-easy/` 子路径部署）：

```powershell
cd D:\wwwroot
py -3 -m http.server 8899 --bind 127.0.0.1
# 打开 http://127.0.0.1:8899/gopl-easy/index.html
```

## 页面之间怎么切换

门户首页：

- 顶部导航：`通俗版`、`精读版`、`怎么选`；
- Hero 主按钮：`进入精读版` / `进入通俗版`；
- 两张版本卡片的标题和按钮都能进入对应版本；
- 读取同一浏览器下的阅读记录，显示通俗版已读章数、精读版“继续精读”入口。

版本页面（v1 与 v2 的每一页都注入了同一个切换器）：

- 桌面端在顶栏右侧：`版本 | 首页 | 通俗版 | 精读版`；
- 窄屏（≤1080px）收起为左下角悬浮胶囊，不占用顶栏空间；
- 两个版本的页面文件名一一对应（`ch08.html` ↔ `ch08.html`），切换时自动停在同一章；
- 章节锚点 id 两版完全一致，切换器脚本会把当前 `#小节` 一起带到另一版；只有精读版新增的小节在通俗版没有对应锚点（会停在章节页）。

## 重新构建

当前站点已经部署在 `gopl-easy` 仓库根目录，可直接部署或预览；`v1/`、`v2/` 是融合后的完整静态页面。

- v2 源工程：`D:\wwwroot\gopl-easy-2`（构建后 `build.py` 输出到该目录根）
- v1 原源码：不再放在站点根目录，保留在 git 历史提交 `5cda528` 中；需要重建时用 `git worktree` 导出到独立目录（如 `D:\wwwroot\gopl-easy-v1-src`），改完后先在其目录运行 `py -3 build.py`。

```powershell
# 1. 改了精读版：先重新构建 v2
cd D:\wwwroot\gopl-easy-2; py -3 build.py

# 2. 一次性导出 v1 原源码（如果还没导出）
git -C D:\wwwroot\gopl-easy worktree add D:\wwwroot\gopl-easy-v1-src 5cda528

# 3. 回到站点根目录重新融合（v2 源默认 ../gopl-easy-2，可用 GOPL_V2_SRC 覆盖）
cd D:\wwwroot\gopl-easy
$env:GOPL_V1_SRC = "D:\wwwroot\gopl-easy-v1-src"
py -3 build_site.py
```

`build_site.py` 只读取两个源目录的构建产物，不改动源目录；每次会重新生成 `v1/`、`v2/`、`sitemap.xml`、`robots.txt`。`GOPL_V1_SRC` 指向的目录必须是已经构建出根目录 HTML 的通俗版目录，不能是当前融合站点自身。

## 目录结构

```
gopl-easy/                      # 仓库根目录，即双版本融合站
├── index.html                  # 门户首页（直接维护）
├── 404.html                    # 根 404 + 旧章节书签跳转（直接维护）
├── assets/
│   ├── portal.css / portal.js  # 门户样式与进度读取
│   ├── version-switch.css/.js  # 注入到 v1/v2 的版本切换器
│   └── favicon.svg
├── v1/                         # 构建生成：通俗版全部页面与资源
├── v2/                         # 构建生成：精读版全部页面与资源
├── build_site.py               # 融合构建脚本
├── sitemap.xml / robots.txt
└── .nojekyll
```

## 部署说明

`build_site.py` 里的 `SITE_URL` 目前写的是 `https://zhoufei666.github.io/gopl-easy/`。如果最终部署到别的仓库或路径，改这一处再重新运行即可（只影响 sitemap、robots 和规范链接）。站点内所有资源与版本切换链接都用相对路径，因此既可以部署在域名根路径，也可以部署在 `/gopl-easy/` 这样的子路径下。

注意：原来的 `/gopl-easy/ch01.html` 等旧地址现在会变成 `/gopl-easy/v1/ch01.html` 等新地址。根目录 `404.html` 已内置旧书签兼容：访问 `/gopl-easy/ch01.html`（含 `#小节`）会自动跳到 `/gopl-easy/v1/ch01.html` 的同一位置。站点根目录 `robots.txt`、`sitemap.xml` 指向 `https://zhoufei666.github.io/gopl-easy/`。
