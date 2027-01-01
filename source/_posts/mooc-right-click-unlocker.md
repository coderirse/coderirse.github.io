---
title: mooc-right-click-unlocker — 把 MOOC 页面抢走的右键、划选和复制拿回来
translation_key: mooc-right-click-unlocker
date: 2027-01-01 00:00:04
updated: 2027-01-01
categories:
  - 项目
tags:
  - 浏览器扩展
  - Chrome
  - JavaScript
  - 工具
  - 隐私
description: 一个只在 icourse163.org 上工作的 Chrome 扩展：拦截页面对右键、划选和复制快捷键的封锁，把浏览器原生行为还回来；不联网、无后台、不收集数据。
---

{% note info %}
状态：维护中（v1.2.0） · 角色：独立开发 · 代码：[公开](https://github.com/coderirse/mooc-right-click-unlocker) · 最后更新：2026-12
{% endnote %}

在中国大学 MOOC 的讨论区、SPOC 评分页、测验列表里，有时候只是想复制一段说明，右键却弹出「禁止使用右键」，按 `Ctrl+C` 又弹出「禁止复制」，甚至文字都划不中。一次两次还能忍，次数多了就很烦。

所以我做了个很小的 Chrome 扩展，把浏览器自己的右键菜单、划选和复制快捷键还回来。它不改页面正文，不碰答案和成绩，也不联网；考试和答题页面还是按课程规则来，别拿它当作弊工具。

![扩展图标：蓝紫渐变圆角方块上的白色开口挂锁](/img/essays/mooc-right-click-unlocker/icon.png)
*图 1：扩展图标——蓝紫渐变圆角方块上的白色开口挂锁。出处：项目仓库（MIT）[1]。*

## 页面是怎么把右键吃掉的

我遇到的拦截大概有这么几层：

- 监听 `contextmenu`、`copy`、`cut`、`selectstart`，然后 `preventDefault()` 或直接返回 `false`；
- 监听 `keydown` / `keyup`，把 `Ctrl/⌘ + C/X/A/V` 一起拦掉；
- 通过 `document.oncopy` 这类 DOM0 属性挂处理器；
- 用 CSS `user-select: none` 不让你选中文字。

页面上的按钮和提示只是表象，真正要处理的是这些事件和样式。值得一提的是，有些页面只是不想让你复制题目或讨论，并不代表内容本身有访问限制；所以我只恢复浏览器自己的交互，不绕过登录、权限或页面数据。

## 抢在站点脚本之前

扩展的核心就一个 `content.js`，关键是**执行时机和事件阶段**：

- 清单里设了 `run_at: document_start`，在站点脚本跑起来之前注册监听；
- `world: "MAIN"` 让脚本运行在页面主世界，这样才能先于站点拿到事件（这个字段要求 Chromium 111+）[2]；
- `matches` 是 `*://*.icourse163.org/*`，同时开了 `all_frames` 和 `match_about_blank`，覆盖同源 iframe。

监听挂在 `window` 的捕获阶段，处理 `contextmenu`、`copy`、`cut`、`selectstart`，以及 `keydown` / `keyup` 上的 `Ctrl/⌘ + C/X/A/V`（带 `Alt` 的组合不拦）。触发后只调用 `stopImmediatePropagation()`，**不调用 `preventDefault()`**。前者让同一个目标上的后续监听器（包括站点自己的处理器）收不到事件，后者没被拦，浏览器原生的右键菜单、划选和复制就照常发生。用 `stopPropagation()` 不够，因为同一节点上的其他监听器还会继续跑。

另外还有两道补丁：把 `document`、`html`、`body` 上 8 个内联处理器属性（`oncontextmenu`、`oncopy`、`oncut`、`onkeydown`、`onkeyup`、`onmousedown`、`onmouseup`、`onselectstart`）置成 `null`；再注入一条 `user-select: text !important` 样式。SPA 路由变化时监听 `hashchange` 和 `popstate`，在回调里补做一次样式注入和 DOM0 清理。

安装也没什么门槛：仓库根目录就是扩展目录，没有构建步骤。Chrome 打开 `chrome://extensions`，开启开发者模式，点「加载未打包的扩展程序」选根目录就行；Edge 同理。改完 `content.js` 在扩展卡片点一次刷新，再刷新目标页面。

## 从讨论区到全站

1.0.0 只在 URL hash 含 `#/learn/forum` 的讨论区页面生效；1.1.0 把范围扩到 `icourse163.org` 全站，补上同源 iframe、`user-select` 放开和路由切换后的清理；1.2.0 只加了图标，功能逻辑没动。

我实测过的页面有 SPOC 评分标准页 `#/learn/score`、测验列表 `#/learn/testlist`、讨论区详情 `#/learn/forumdetail` 和课件页 `#/learn/content`（课件页只复测过右键）。视频播放页、进行中的考试/答题页、个人中心和其他课程页面没有逐一测；按同一事件机制推断应该生效，但我没验过，不敢替它们打包票。

## 权限和边界

清单里没有申请 `permissions` 或 `host_permissions`，只通过 `content_scripts.matches` 声明注入范围。没有后台脚本，没有 `chrome.*` API 调用，不联网，不收集或上传任何数据，也不改页面正文。换句话说，它的权限只有「在 icourse163.org 的页面里跑这段脚本」。

几个明确的限制：

- 只覆盖 `icourse163.org` 及其子域名；页面里嵌的第三方 iframe 不在范围内；
- Firefox、Safari 没验证；Chrome / Edge 需要 Chromium 111+；
- 如果站点改用 canvas 渲染文字、在 Shadow DOM 里单独绑事件，或者拦的是别的 API，扩展可能失效，得按新机制补；
- 页面文字突然变小和扩展无关，多半是 Chrome 的站点缩放变了，按 `Ctrl+0` 重置就好；
- 仓库没有自动化测试，只做了 `node --check content.js`、manifest JSON 校验和手动验收；页面行为这东西，最后还是得靠真页面点一遍。

（未打包扩展的 ID 是按本地路径生成的，移动或重命名目录后要重新加载一次；Chrome 启动时如果提示「关闭开发者模式扩展程序」，选保留就行。）

这东西没什么宏大的设计，就是把几个浏览器事件处理对，外加不碰自己不该碰的东西。能用、可卸载、卸载后刷新页面就恢复原样，我觉得就够了。

## 参考文献

[1] lizhichao. mooc-right-click-unlocker[CP/OL]. GitHub, 2026. <https://github.com/coderirse/mooc-right-click-unlocker>. MIT.
[2] Google. Chrome Extensions: Content scripts[EB/OL]. <https://developer.chrome.com/docs/extensions/develop/concepts/content-scripts>.

{% btn https://github.com/coderirse/mooc-right-click-unlocker, 查看源码, fab fa-github %}
