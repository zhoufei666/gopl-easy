---
title: 前言与译者序
desc: 译者序、前言：Go 语言的起源与设计哲学、本书的组织结构与阅读路线、更多学习资源与致谢，以及本通俗版的改写说明。
summary: 译者序 · Go 语言起源 · Go 语言项目 · 本书的组织 · 更多信息 · 致谢 · 本版说明
---

# 前言与译者序

> 这一部分是《The Go Programming Language》中文版的前置内容，外加本通俗版的阅读说明。第一次来的读者可以先看下面的“怎么读这个版本”，再按兴趣读原文的前言。

## 怎么读这个版本

- **每章开头有导读**：用一段话告诉你这一章解决什么问题、和前后章节是什么关系。
- **概念讲透再上代码**：重要的概念不会一句话带过，而是先说“为什么需要它”，再给可运行的完整程序，再解释每一段在做什么。
- **错误写法会被点名**：容易写错、容易误解的地方用警告框标出来，比如 `x, y = y, x%y` 脱离循环单独写并不成立。
- **代码和输出分开放**：灰底带行号的是 Go 代码，标着“输出”的是程序运行结果，不要把它们混淆。
- **每章有收束**：章末列出这一章要记住的要点，方便复习和查漏。

本版基于开源中文版《Go 语言圣经》整理重写，沿用“讲人话”的通俗风格，并把过时的写法（GOPATH、`io/ioutil`、旧式错误处理等）更新为现代 Go 的惯用做法。原书中的章节编号保留，方便对照。

## 译者序

上世纪 70 年代，贝尔实验室的 Ken Thompson 和 Dennis M. Ritchie 合作发明了 UNIX 操作系统，Ritchie 为了解决 UNIX 的移植性问题发明了 C 语言。这两项发明奠定了现代软件工业的基础：几大桌面和移动操作系统都可以追溯到 UNIX，C 系语言的影响延续了几十年。

四十年后，已经在 Google 工作的 Ken Thompson 和 Rob Pike（两人在贝尔实验室时就是同事），以及设计了 V8 引擎和 HotSpot 虚拟机的 Robert Griesemer 一起，为了解决多核与网络化时代越来越复杂的编程问题，发明了 Go 语言。从早期代码库的演化可以看出，Go 从 B 语言、C 语言一路走来，因此常被称为“21 世纪的 C 语言”，并逐渐成为云计算时代最重要的基础编程语言之一。

C 语言诞生约五年后（1978 年），Brian W. Kernighan 和 Dennis M. Ritchie 合著了经典教材《The C Programming Language》，被 C 程序员称为“圣经”。同样，在 Go 语言发布（2009 年）约五年后，Go 核心团队成员 Alan A. A. Donovan 与 K&R 中的 Brian W. Kernighan 合著了《The Go Programming Language》（2015 年出版）。如果说 K&R 写的是旧约，那么 D&K 这本堪称新约：它几乎覆盖了 Go 的全部特性，层层递进、细节扎实，大部分 Go 核心团队成员都参与了校对。

不过，只读语法并不能真正掌握一门语言，必须编写足够多的程序，并研究别人写的好程序。书中上百道精心挑选的习题，建议先自己动手做，再看参考答案。

2015 年 10 月英文版发售之后，中国 Go 语言社区的几位爱好者决定合作免费翻译该书。翻译工作从 2015 年 11 月 20 日前后开始，到 2016 年 1 月底初步完成，约两个月时间。其中 chai2010 翻译了前言、第 2～4 章、第 10～13 章，Xargin 翻译了第 1、6、8～9 章，CrazySssst 翻译了第 5 章，foreversmart 翻译了第 7 章，大家共同校验，还有其他朋友提供了反馈建议。中文版项目页面是 [golang-china/gopl-zh](https://github.com/golang-china/gopl-zh)，原书官网是 [gopl.io](https://gopl.io)。

希望这本书能帮助大家快乐地用 Go 编程。

## 前言

### Go 语言的起源

编程语言的演化很像生物演化：成功的语言会继承祖先的优点，多种语言交汇也会产生意想不到的特性。Go 常被描述为“类 C 语言”或“21 世纪的 C 语言”——它从 C 继承了表达式语法、控制流结构、基础数据类型、按值传参、指针等思想，以及 C 一直看重的编译后运行效率和与操作系统的无缝适配。

但 Go 的家族树上还有其他祖先：

- **Pascal → Modula-2 → Oberon → Oberon-2**：Modula-2 启发了包的概念，Oberon 摒弃了模块接口文件与实现文件的区分，Oberon-2 直接影响了包的导入与声明语法，以及方法的声明语法。
- **CSP（通信顺序进程）**：Tony Hoare 1978 年提出的并发理论，程序是一组不共享状态、通过管道通信和同步的并行过程。Rob Pike 等人先后用 Squeak、Newsqueak、Plan 9 上的 Alef 和 Limbo 等语言尝试把它带入实际编程语言，最终演化为 Go 的 goroutine 与 channel。
- **其他**：`iota` 来自 APL，词法作用域与嵌套函数来自 Scheme；切片为动态数组提供了高效随机存取，`defer` 则是 Go 的新发明。

### Go 语言项目

编程语言反映了设计者对编程哲学的反思。Go 项目源于 Google 在维护超大规模软件系统时遇到的问题（但这些问题并非 Google 独有）。Rob Pike 说过，“软件的复杂性是乘法级的”：为修复一个问题给某个部分增加复杂性，往往会让其他部分的复杂性跟着上升。增加功能、选项和配置是修复问题最快的办法，但长此以往会偏离简洁——而**简洁才是好软件长期的关键**。

简洁的设计要在开始时舍弃不必要的想法，并在软件生命周期内严格区分“好的改变”和“坏的改变”：好的改变在不破坏原有概念完整性的前提下保持自洽，坏的改变只是用肤浅的妥协破坏设计一致性。

Go 项目的产出包括语言本身、配套工具、标准库，以及一种关于简洁的编程哲学。它提供自动垃圾回收、包系统、一等公民的函数、词法作用域、系统调用接口、只读的 UTF-8 字符串，同时**刻意不做**很多东西：没有隐式数值转换，没有构造函数和析构函数，没有运算符重载，没有默认参数，没有继承，没有异常，没有宏。Go 1 承诺向后兼容：旧代码用新版本编译器和标准库应当能直接构建。

Go 的类型系统足以避免动态语言里粗心的类型错误，又比传统强类型语言简洁得多。它的内置类型和常用数据结构经过精心设计，避免显式初始化和隐式构造函数，减少藏在库代码里的内存分配；结构体和数组可以直接操作，内存更紧凑。并发方面，基于 CSP 的 goroutine 初始栈很小，创建百万个 goroutine 完全可行。标准库（“自带的电池”）提供了清晰的构建模块和公共接口：I/O、文本处理、图像、密码学、网络、分布式应用，以及大量标准格式的编解码。

### 本书的组织

本书假设你至少会一门其他编程语言（C、C++、Java 这样的编译型语言，或 Python、Ruby、JavaScript 这样的脚本语言），不会像对完全零基础的人那样解释所有语法细节。

| 章节 | 内容 |
| --- | --- |
| 第 1 章 | 全书的基本结构，通过十几个程序介绍读写文件、文本格式化、创建图像、网络客户端与服务器等日常工作 |
| 第 2 章 | 程序的基本元素：变量、新类型定义、包和文件、作用域 |
| 第 3 章 | 数字、布尔值、字符串、常量，以及 Unicode 字符的显示与处理 |
| 第 4 章 | 复合类型：数组、字典（map）、切片、结构体、JSON |
| 第 5 章 | 函数、错误处理、panic 和 recover、defer |
| 第 6 章 | 方法：Go 没有类层次，用组合而不是继承构建复杂对象 |
| 第 7 章 | 接口：具体类型与抽象类型的关系是隐式的 |
| 第 8 章 | 基于 CSP 的并发编程：goroutine 与 channel |
| 第 9 章 | 基于共享变量的并发：竞争条件、锁、内存同步 |
| 第 10 章 | 包机制与包的组织，以及 Go 工具链 |
| 第 11 章 | 单元测试、基准测试、覆盖率、剖析、示例函数 |
| 第 12 章 | 反射：程序在运行时审视自己的能力，需谨慎使用 |
| 第 13 章 | 底层编程：`unsafe` 包与 cgo |

第 1～5 章是基础部分，多数与主流命令式语言相通；第 6 章之后是 Go 有特色的部分。每一章都配有练习题。

原书示例代码可以从 [gopl.io](https://gopl.io) 下载。书中写作时用的是 `go get` + `GOPATH` 工作区；现在 Go 已经进入 **modules 时代**（Go 1.16 起默认开启），拉取示例的正确方式是：

```bash
git clone https://github.com/adonovan/gopl.io.git
cd gopl.io
go mod init gopl.io        # 只需要一次（仓库较新时已自带 go.mod）
go run ./ch1/helloworld
```

运行示例建议使用较新的 Go 版本（原书要求 1.5 以上，本版示例代码按 Go 1.21+ 的惯用写法整理）。

### 更多的信息

最好的补充资料是 Go 官方网站 [go.dev](https://go.dev)（原 golang.org），其中有语言规范、标准库文档、教程和博客；[go.dev/play](https://go.dev/play) 提供的 Go Playground 可以在浏览器里直接运行代码片段并生成分享链接；Go Tour（[go.dev/tour](https://go.dev/tour)）则是可在线运行的互动入门教程。Playground 只允许导入标准库、限制部分网络功能，更复杂的实验需要在本机安装 Go 后运行。标准库源码可以在 [go.dev/pkg](https://pkg.go.dev/std) 在线阅读，和安装包里的源码完全一致。

### 致谢

Rob Pike 和 Russ Cox 以及许多 Go 团队核心成员多次仔细阅读书稿，对结构和措辞提出了宝贵建议；日文版翻译 Yoshiki Shibata 逐部分审阅，发现了诸多英文和代码错误。感谢每一位审阅者，以及 Brian Goetz、Corey Kosak、Arnold Robbins、Josh Bleecher Snyder、Peter Weinberger、Sameer Ajmani、Ittai Balaban、David Crawshaw、Billy Donohue、Jonathan Feinberg、Andrew Gerrand、Robert Griesemer、John Linderman、Minux Ma、Bryan Mills、Bala Natarajan、Cosmos Nicolaou、Paul Staniforth、Nigel Tao、Howard Trickey 等给出建议的朋友。感谢 Addison-Wesley 的编辑 Greg Doench 和生产团队。Alan Donovan 感谢 Google 允许他有充裕时间写作，感谢 Stephen Donovan 与妻子 Leila Kazemi 的支持；Brian Kernighan 感谢朋友和同事的耐心，以及妻子 Meg 的支持。

2015 年 10 月于纽约。

## 关于中文版

《Go 语言圣经》中文版仅供学习交流使用。想深入学习 cgo、Go 汇编等高级用法，可以阅读 [《Go 语言高级编程》](https://github.com/chai2010/advanced-go-programming-book)；对语法树和编译器感兴趣，可以看[《Go 语法树入门》](https://github.com/chai2010/go-ast-book)与[《从头实现 µGo 语言》](https://github.com/wa-lang/ugo-compiler-book)。

- 原中文版在线阅读：[gopl-zh.github.io](https://gopl-zh.github.io)
- 原中文版项目：[github.com/golang-china/gopl-zh](https://github.com/golang-china/gopl-zh)
- 原书官网：[gopl.io](https://gopl.io)
- 中文译者：柴树杉（chai2010）、Xargin、CrazySssst、foreversmart
- 本通俗版源码：[github.com/zhoufei666/gopl-easy](https://github.com/zhoufei666/gopl-easy)
