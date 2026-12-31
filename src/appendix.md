---
title: 附录
desc: 附录：英文原版勘误选录、作者与译者信息、译文授权、其他语言版本，以及本通俗版的说明与反馈方式。
summary: 原文勘误 · 作者与译者 · 译文授权 · 其它语言 · 本版说明
---

# 附录

> 英文原版没有附录，只有一个索引；中文版增加了这里的内容：原版勘误、作者译者、译文授权和其他语言版本。本版又补了一段“本版说明”，交代改写时修正了哪些问题、去哪里提反馈。

## 附录 A：原文勘误

原书在 [gopl.io/errata.html](https://www.gopl.io/errata.html) 维护了一份勘误表，主要对应英文版各次印刷的修订（中文版沿用原文的页码）。下面选录对理解代码有帮助的几条，便于对照阅读：

| 位置 | 原文 | 应为 |
| --- | --- | --- |
| p.9, ¶2 | can compared | can be compared |
| p.13 | lissajous 程序按原样是确定性的，不是随机的 | 在可下载的程序中加入 `rand.Seed(time.Now().UTC().UnixNano())`，每次输出伪随机图像 |
| p.15, ¶2 | inner loop | outer loop |
| p.40, ¶4 | value of the underlying type | value of an unnamed type with the same underlying type |
| p.48 | `f.ReadByte()` 被当作引用 `f` 的例子，但 `*os.File` 没有这个方法 | 换成 `Stat`（共四处） |
| p.68 | UTF-8 编码表的每个首字节少写了一位 | 更正为：`0xxxxxxx`（0–127）；`110xxxxx 10xxxxxx`（128–2047）；`1110xxxx 10xxxxxx 10xxxxxx`（2048–65535）；`11110xxx 10xxxxxx 10xxxxxx 10xxxxxx`（65536–0x10FFFF） |
| p.74 | `printints` 注释写成 `fmt.Sprintf` | 应为 `fmt.Sprint` |
| p.75, ¶4 | `%u` | `%o` |
| p.79, ¶4 | 把声明和赋值的顺序说反了 | 第一条是声明，其余三条是赋值 |
| p.112 | 练习 4.11 要求对 GitHub Issues 做“CRUD” | GitHub 不允许删除 Issue，把“delete”改为“close” |
| p.132 | 注释写 `func(int, int) int` 可赋给 `func(int) int` | 这是编译错误：类型不匹配 |
| p.200 | `TestEval` 中打印 `test.env` 用了 `%s` | 应为 `%v` |
| p.222 | 练习 8.1 最后一条命令里伦敦和东京的端口写反了 | 互换以和前面一致 |
| p.272, ¶3 | the request body | the response body |
| p.288 | 导入 `database/mysql` | 应为 `database/sql` |
| p.362 | `ch13/bzip` 把 Go 指针临时存进 Go 堆上的 `bz_stream`，不符合 cgo 指针规则 | `bz_stream` 改由 C 函数分配和释放（`bz2alloc`/`bz2free`），并在返回前清空相关指针字段 |

这些勘误大多已在后续印刷和本版重写中修正。

## 附录 B：作者与译者

### 英文作者

- **Alan A. A. Donovan**：纽约 Google Go 团队成员。拥有剑桥大学和 MIT 的计算机学位，1996 年起在工业界编程，2005 年起在 Google 从事基础设施项目，是 Google 内部构建系统 Blaze 的联合设计者。他为 Go 程序静态分析写过很多库和工具，包括 oracle、godoc -analysis、eg、gorename。
- **Brian W. Kernighan**：普林斯顿大学计算机科学系教授。1969 年至 2000 年在贝尔实验室计算科学研究部门工作，从事 Unix 语言和工具研究。合著了多本经典书籍，包括《The C Programming Language》第二版和《The Practice of Programming》。

### 中文译者（原中文版）

| 中文译者 | 负责章节 |
| --- | --- |
| chai2010 | 前言、第 2～4 章、第 10～13 章 |
| Xargin | 第 1 章、第 6 章、第 8～9 章 |
| CrazySssst | 第 5 章 |
| foreversmart | 第 7 章 |

## 附录 C：译文授权

除特别注明外，原中文版内容采用[知识共享-署名（CC-BY）3.0 协议](https://creativecommons.org/licenses/by/3.0/)授权，代码遵循 [Go 项目的 BSD 协议](https://go.dev/LICENSE)授权。本通俗版在此基础上改写，同样遵循上述授权；引用或转载时请保留原作者、译者和来源说明。

## 附录 D：其它语言版本

原书《The Go Programming Language》的其他语言版本：

| 语言 | 出版方 | 年份 | 译者 |
| --- | --- | --- | --- |
| 中文 | 中文开源版《Go 语言圣经》 | 2016 | chai2010、Xargin、CrazySssst、foreversmart |
| 韩语 | Acorn Publishing (Korea) | 2016 | Seung Lee |
| 俄语 | Williams Publishing (Russia) | 2016 | — |
| 波兰语 | Helion (Poland) | 2016 | — |
| 日语 | Maruzen Publishing (Japan) | 2017 | Yoshiki Shibata |
| 葡萄牙语 | Novatec Editora (Brazil) | 2017 | — |
| 中文简体（出版版） | Pearson Education Asia | 2017 | — |
| 中文繁体 | Gotop Information (Taiwan) | 2017 | — |

## 附录 E：本版说明

本版（通俗版）不是逐字翻译，而是在原中文版内容的基础上重新组织：

- **补齐被省略的概念和示例**：原版中一句话带过的概念（接口值、slice 内存结构、channel 方向、`select`、`sync.Once`、反射的 `Kind`、cgo 的指针规则等）都展开讲清楚，并尽量配可运行的完整程序。
- **修正错误**：例如 2.4.1 节把 `x, y = y, x%y // 欧几里得算法` 单独展示，脱离了循环的初始化与终止条件，本版改用完整的 `gcd`/`fib` 函数说明；第 5 章 `findLinks` 提前关闭响应体、cgo 示例的指针合规性等问题也已修正。
- **更新过时写法**：`io/ioutil` → `io` 与 `os`、`os.ReadDir` 替代 `ioutil.ReadDir`、`GOPATH` → Go modules、`errors.Is`/`errors.As`、`//go:build`、泛型与模糊测试的提示等。
- **统一结构**：每章“章首导读 → 原书章节编号的正文 → 提示/警告框 → 动手练 → 本章收束”，侧栏目录、页面内目录、全文搜索由静态构建脚本生成。

发现内容错误或有改进建议，欢迎在 [github.com/zhoufei666/gopl-easy](https://github.com/zhoufei666/gopl-easy) 提 Issue。

---

**回到开头**：[前言与译者序](front.html) · **开始学习**：[第 1 章 程序结构](ch01.html) · **原书官网**：[gopl.io](https://gopl.io)
