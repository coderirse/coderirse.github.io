---
title: X-GIF-Extraction — X 的 GIF 其实是 MP4，干脆把原文件和真 GIF 都留下
translation_key: x-gif-extractor
date: 2027-01-01 00:00:03
updated: 2027-01-01
categories:
  - 项目
tags:
  - 浏览器扩展
  - Chrome
  - JavaScript
  - GIF
  - 隐私
description: 只在本机工作的 X GIF 提取扩展：保存 X 实际下发的原始 MP4，也可在浏览器里转成真正的 GIF，不录屏、不上传。
---

{% note info %}
状态：维护中（v0.2.0） · 角色：独立开发 · 代码：[公开](https://github.com/coderirse/X-GIF-Extraction) · 最后更新：2026-12
{% endnote %}

我一直以为 X 上的 GIF 就是一张会动的图片，直到想把它存下来：右键没有「图片另存为」，页面上只有一个 `<video>`。查了一下才发现，X 早就把 GIF 当静音 MP4 发了——播放器里看着像动图，网络面板里安安静静躺着一个 `.mp4`。

所以我做了个很小的浏览器扩展：先把 X 实际下发的原文件留下来；需要真正的 `.gif` 时，再在本机把它转出来。不录屏，不上传，也不经过我的服务器。

![X GIF 提取器弹窗：勾选 MP4 原文件与 GIF（本地转换），可单条保存或全部保存](/img/essays/x-gif-extractor/popup.png)
*图 1：X GIF 提取器弹窗——可选择“MP4 原文件”“GIF（本地转换）”或两者都保存。出处：项目仓库截图（MIT）[1]。*

## X 的 GIF 到底是什么

在帖子里，它通常是一个 `<video>`，地址长这样：

```text
https://video.twimg.com/tweet_video/<mediaId>.mp4
```

普通视频走 `/amplify_video/` 或 `/ext_tw_video/`，这个扩展刻意只认 `/tweet_video/`，不碰普通视频。也就是说，你点「保存 MP4 原文件」拿到的就是 X CDN 上那一份原始字节，不是截屏、不是录屏，也不是我重新压的。

## 两个格式，三种选法

0.1.0 只会存 MP4，0.2.0 补上了本地转 GIF。现在弹窗里能勾：

- **MP4 原文件**：从 X 的 CDN 原样下载；
- **GIF（本地转换）**：在浏览器里把这份 MP4 转成真正的 GIF；
- 或者两个都勾，一条记录一次存两份。

只选一种格式时，单条保存会弹「另存为」；两个都选（或者点「全部保存」）时，文件直接进浏览器下载目录，省得连弹好几个框。勾选偏好保存在扩展自己的本地存储里，下次打开还在。

## 为什么没塞 ffmpeg

最省事的思路是上 `ffmpeg.wasm`，但我最后没这么做。维护中的 `@ffmpeg/core` 解包后大概 25–125 MB，新版本还牵涉 GPL-2.0-or-later（有的构建甚至开了 nonfree），而这个项目是 MIT；只为了转 GIF 背这么大一坨，不太划算。

现在的内置转换走的是另一条路：Chrome 自带的 H.264 解码器负责解码，`modern-gif` 2.1.0 负责编码[2]。后者随扩展打包，大概 32 KB，MIT 许可，跑在 MV3 的 offscreen document 里，不用下载远程代码，也不用 ffmpeg 二进制。代价是参数固定：15 fps、最多 255 色、不抖动、无限循环，最多 1800 帧（15 fps 下 120 秒），输入上限 200 MiB。

参考样本是一段 480×640、约 8 秒的 GIF：原始 MP4 271,439 字节；Chrome 159 里内置转换得到 4,767,873 字节、120 帧、8.000 秒、无限循环。同样样本用 ffmpeg CLI[3] 的 `quality` 配置，输出是 8,040,759 字节，带 sierra 抖动，两者本来就不是同一套编码参数，别指望字节一致。

项目里还留了一个可选的 Python/ffmpeg 命令行工具，带 `quality` 和 `wechat` 两个配置。`wechat` 配置把颜色压到 96 色、15 fps、不抖动，样本输出 4,788,741 字节（约 4.57 MiB）。这是项目记录的 19 组参数对比里选出来的一个折中，不是微信官方规范，也不保证每个版本都吃这一套。扩展本身不走 ffmpeg，也不调用 fxtwitter；只有可选的取数脚本会去请求 fxtwitter API[4]，那是另一回事。

## 安全边界和隐私

这个扩展只在你点它的时候扫描当前 X 页面，读取页面里已经渲染出来的 `<video>` 和附近推文信息（作者、帖子链接、文本摘要），用来列清单和生成文件名。页面内容不会发给开发者，也没有统计 SDK、远程日志之类的东西；弹窗封面直接从 `pbs.twimg.com` 加载，原文件从 `video.twimg.com` 直达你的浏览器，中间没有我的代理服务。

我比较在意的几条校验：

- 只接受 `https://video.twimg.com/tweet_video/<id>.mp4`，其他域名、端口、凭据和路径都拒掉，查询串和片段会被丢掉；
- service worker 在真正下载前再校验一次 URL 和文件名，文件名只保留 ASCII 安全字符；
- 本地生成的 GIF 必须是扩展自己的 offscreen document 产出的 `blob:chrome-extension://<id>/...`，不接任意 `http:`/`data:`/`blob:` 地址；
- 下载完或中断后释放 blob，另有 10 分钟兜底清理；offscreen document 空闲 30 秒就关掉。

权限只申请了 `activeTab`、`scripting`、`downloads`、`offscreen`，以及 `x.com`、`twitter.com` 这几个站点。取 GIF 时请求 `video.twimg.com` 不需要额外主机权限，是因为它的 CDN 允许跨域；扩展没有申请别的网站访问权。

## 它不好用的地方

- 只列当前页面已经加载的 GIF。X 是懒加载，没滚到就不存在；先滚到它出现，再点「重新扫描」。
- 只认 `/tweet_video/` 下的 GIF，普通视频不碰。
- X 改一次推文 DOM，扫描逻辑（`src/shared.js` 里的 `extractItemFromVideo`）可能就要跟着改。
- 要求 Chrome / Edge 116+（`offscreen.hasDocument()` 需要这个版本），Firefox 和 Safari 没测，也没打包。
- 内置转换固定 15 fps、不抖动；要源帧率、要更多编码控制，还是用仓库里的 ffmpeg 脚本。
- 仓库有 22 项 Node 单测、语法检查和 CI，但真网页的 DOM 说变就变；这类工具本来就得跟着改。
- 下载媒体可能涉及版权和 X 的使用条款，存你自己有权使用的内容。

写这篇的时候我最大的感受是：以后再看到「X 上的 GIF 怎么保存」，先别急着录屏，先看看它到底发了个什么文件。原文件本来就在那儿，只是换了个壳。

## 参考文献

[1] lizhichao. X-GIF-Extraction[CP/OL]. GitHub, 2026. <https://github.com/coderirse/X-GIF-Extraction>. MIT.
[2] qq15725. modern-gif[CP/OL]. GitHub, 2026. <https://github.com/qq15725/modern-gif>. MIT.
[3] FFmpeg. FFmpeg[CP/OL]. <https://ffmpeg.org/>.
[4] FxEmbed. FxEmbed / fxtwitter API[EB/OL]. GitHub, 2026. <https://github.com/FxEmbed/FxEmbed>.

{% btn https://github.com/coderirse/X-GIF-Extraction, 查看源码, fab fa-github %}
