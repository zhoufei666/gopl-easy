# Go 语言圣经 · 通俗版

《The Go Programming Language》（中文版《Go 语言圣经》）的通俗化重写版：把原文里晦涩的长句讲直白，把被跳过的概念和示例补完整，把断掉的上下文接起来，按原书章节顺序循序渐进。原书官网 [gopl.io](https://gopl.io)，原中文版 [gopl-zh.github.io](https://gopl-zh.github.io/)。

在线阅读：<https://zhoufei666.github.io/gopl-easy/>

## 这个版本做了什么

- **逐章重写**：第 1～13 章 + 前言译者序 + 附录，每章有导读、完整小节、可运行程序、提示/警告框、动手练和章末收束；关键概念配 14 幅统一风格 SVG 示意图（词法块、UTF-8、slice 内存、defer/panic、方法集、嵌入、channel、接口值、memo 时间线、internal 可见性、go test 流程、反射、结构体对齐等）。
- **修正错误**：例如原 2.4.1 节把 `x, y = y, x%y // 欧几里得算法` 单独展示（脱离循环并不成立），本版改用完整的 `gcd`/`fib` 函数说明；`findLinks` 提前关闭 Body、cgo 示例的 Go 指针合规性等问题一并修正。
- **补齐完整程序**：薄弱的第 6、9、10、12、13 章补充了 geometry、IntSet、并发银行账户、reflect 入门、结构体布局、unsafe 指针运算、深度相等、小型模块等可直接运行的完整程序，以及最小的 cgo 例子。
- **更新过时写法**：`io/ioutil` → `os.ReadDir`/`os.ReadFile`、`GOPATH` → Go modules、`errors.Is/As`、`//go:build`、`sort.Slice`/`slices`，并补充泛型、模糊测试、`context`、`unsafe.Add/Slice/String` 等现代 Go 提示。
- **纯静态站点**：无后端、无第三方依赖，由 `build.py` 生成 HTML；侧栏目录、页内目录（移动端折叠目录）、按整节正文检索的全文搜索（分词、多词匹配、命中摘录、键盘导航）、深浅主题、阅读进度、代码复制、标题锚点复制、章节已读进度（localStorage）、404 页与 sitemap。

## 目录结构

```text
.
├── build.py              # 静态站点生成器（仅用 Python 标准库）
├── src/                  # 内容源文件（唯一需要编辑的地方）
│   ├── front.md          # 前言与译者序
│   ├── ch01.md ~ ch13.md # 第 1～13 章
│   └── appendix.md       # 附录
├── assets/
│   ├── style.css         # 样式（浅色 / 深色主题、打印样式）
│   ├── app.js            # 搜索、目录、主题、复制、已读进度等交互
│   ├── favicon.svg       # 站点图标
│   └── search-index.js   # 构建产物：按节全文搜索索引
├── index.html            # 首页（构建产物）
├── front.html            # 以下 15 个页面均为构建产物
├── ch01.html ~ ch13.html
├── appendix.html
├── 404.html              # 自定义 404 页（构建产物）
├── sitemap.xml           # 站点地图（构建产物）
├── robots.txt            # 爬虫指引
└── .nojekyll             # GitHub Pages 原样发布
```

## 本地预览

```bash
python -m http.server 8000
# 浏览器打开 http://localhost:8000/
```

直接双击 `index.html` 也能看，但为了搜索索引和相对路径行为一致，建议起一个本地 HTTP 服务。

## 修改内容并重新构建

1. 编辑 `src/*.md`；
2. 运行 `python build.py`（Windows 下可用 `py -3 build.py`）；
3. 刷新浏览器。

构建输出：根目录 15 个章节 HTML、`index.html` 和 `assets/search-index.js`。若源码缺少 `ORDER` 中的任一文件，构建会直接报错退出。

### 源文件格式

```markdown
---
title: 第 2 章 程序结构
desc: 页面 description，用于 SEO 和搜索索引
summary: 首页目录卡片上的一句话简介
---

# 第 2 章 程序结构

> 章首导读……

## 2.4 赋值

> [!note] 标题
> 提示内容

::: tip 动手练
1. 练习一
2. 练习二
:::
```

- 标题用 `## 2.4 …`、`### 2.4.1 …`，锚点由 `build.py` 自动生成；
- 代码块语言：`go`、`bash`、`text`（输出块，样式不同）、`json`、`html`、`c`、`lisp` 等；
- 提示框支持 `> [!note]`、`> [!tip]`、`> [!warn]`、`> [!key]` 和 `::: note … :::` 两种写法；
- 可直接写 `<figure class="diagram"><svg …>…</svg></figure>` 插入示意图；
- 正文不使用 LaTeX（没有 MathJax），公式用纯文本或行内代码表达。

## 示例代码验证

全书共 40 个带 `package main` + `func main` 的完整程序：

- 34 个纯标准库程序已用 `go build` + `go vet` 逐个校验，其中新增的 8 个示例还实际运行并核对了输出；
- 4 个依赖外部包的示例（`gopl.io/ch2/tempconv`、`gopl.io/ch4/github`、`gopl.io/ch13/bzip`、`golang.org/x/net/html`）需要按原书仓库/模块方式拉取依赖后编译；
- 第 10 章的 `example.com/hello` 多文件模块示例已按文中目录结构实际 `go run` 验证；
- 第 13 章的最小 cgo 示例需要本机 C 编译器，未在纯 Go 环境编译。

修改 `src/` 后建议重新运行同样的编译校验，确保代码块没有被改坏。

## 部署到 GitHub Pages

仓库已包含 `.nojekyll`，推送到 `master` 后在仓库 Settings → Pages 选择 `Deploy from a branch`、分支 `master`、目录 `/ (root)` 即可。站点内全部是相对路径，无需额外配置。

## 授权

原书 © Alan A. A. Donovan & Brian W. Kernighan；中文版由社区译者协作翻译，采用 [CC-BY 3.0](https://creativecommons.org/licenses/by/3.0/) 授权，Go 示例代码遵循 Go 项目的 BSD 协议。本版在此基础上的通俗化改写同样遵循上述授权，仅供学习交流。
