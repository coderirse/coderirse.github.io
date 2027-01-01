# lizhichao's Blog

[![Build](https://github.com/coderirse/coderirse.github.io/actions/workflows/build.yml/badge.svg)](../../actions)
[![Hexo](https://img.shields.io/badge/Hexo-8.1.2-blue)](https://hexo.io)
[![Theme](https://img.shields.io/badge/Theme-Butterfly-purple)](https://github.com/jerryc127/hexo-theme-butterfly)

## English

### About

Chinese / English personal blog built with [Hexo](https://hexo.io) and **Butterfly** theme, deployed on **GitHub Pages**. Japanese legacy pages are retained but **frozen** — no new Japanese updates, and the Japanese option is hidden from the language switcher.

URL: [https://caeamer.com](https://caeamer.com) (custom domain; `coderirse.github.io` redirects here)

### Design

The site uses a heavily customized **editorial / magazine** style layered on top of Butterfly (see `source/css/custom.css`):

- Warm paper background, ink text, cinnabar accent (`#a63d2a`)
- Serif typography — self-hosted Fraunces (Latin), system serif (CJK), self-hosted JetBrains Mono for code
- Homepage as a magazine masthead; post list as a numbered table of contents
- No cards, no shadows, no rounded corners — hairline rules everywhere
- Dark mode renders as a "night edition"
- Zero third-party font requests (Google Fonts removed for mainland accessibility)

### i18n Architecture

- **Active languages are Chinese and English.** Japanese is frozen (since 2026-11): existing
  `source/ja/` content is kept and still built, but no new Japanese translations are added and
  the Japanese option is hidden from the switcher (`HIDDEN_LANGS = ['ja']` in
  `source/js/lang-switcher.js`; set it back to `[]` to restore).
- Chinese posts live in `source/_posts/` (real Hexo posts: archives / tags / categories / RSS).
- English translations live in `source/en/_posts/` (Japanese legacy in `source/ja/_posts/`).
  `scripts/i18n-posts.js` materializes them as permalink pages into `source/generated/i18n-posts/` at build time.
- Every version of a post shares the same `translation_key` frontmatter; the language switcher
  uses the generated per-language route map (`i18n-post-map-{zh,en,ja}.js`, compact JSON).
- Materialized permalink dates use `config.timezone` (via `Intl.DateTimeFormat`) so they always
  match the Chinese permalink, even for offset-bearing dates. Cover detection is shared with the
  theme through `themes/butterfly/scripts/common/cover.js`. Nav language prefixes come solely from
  the template helper `lang_url_for` (no whole-HTML string fallback). The pipeline is covered by
  unit tests in `test/i18n-posts.test.js` (`pnpm test`, also run in CI).
- Localized static pages (home / about / resume / projects) exist under `source/en/` (and legacy `source/ja/`).
- The localized homepages (`/en/`, `/ja/`) render the same magazine-style table of contents
  as the Chinese homepage, listing all translated posts; the switcher greys out target
  languages without a translation (and stays on the current page for archives / tags / categories).
- hreflang alternates are injected automatically on every page.

### Getting Started

Requires Node.js 20+ and [pnpm](https://pnpm.io).

```bash
pnpm install
pnpm run server        # Local preview at http://localhost:4000
```

### Commands

| Command | Description |
|---------|-------------|
| `pnpm test`        | Run i18n pipeline unit tests (`node --test`, `test/`) |
| `pnpm run server` | Start local dev server (i18n pages are generated automatically) |
| `pnpm run build`  | Generate static files to `public/` (Hexo runs with `TZ` = `config.timezone` via `tools/run-hexo.cjs`) |
| `pnpm run clean`  | Clear cache and generated files |
| `pnpm run deploy` | Clean, generate and deploy to GitHub Pages (SSH) |

### Writing a New Post

1. **Use an English filename** — the URL slug comes from the filename; Chinese filenames produce
   percent-encoded links. (Legacy exception: early Chinese posts keep their Chinese filenames to
   preserve published URLs; new posts always use an English slug.)
2. Create the Chinese post, then mirror it under `source/en/_posts/` with the same
   `translation_key` (Japanese is frozen — do not add a `source/ja/` version):

```bash
npx hexo new "My New Post"
# rename source/_posts/My-New-Post.md if needed, edit content, add translation_key
# create source/en/_posts/my-new-post.md
pnpm run deploy
git add . && git commit -m "new post" && git push origin source
```

### Writing Conventions (Figures & References)

Every post must follow these conventions so content stays rigorous and machine-readable:

1. **Images** live in `source/img/essays/<slug>/` and are referenced as
   `/img/essays/<slug>/<file>`. The post cover goes in frontmatter `cover:`.
2. **Figure captions** — place an italic caption line immediately below every image:
   `*图 N：description。出处：source (license) [ref].*` (use `Fig. N` in EN/JA posts).
   Numbering is continuous within a post (the cover image is not numbered).
   The source must be traceable: link, author, date, license.
3. **In-text citations** — cite external works as `[N]` at the end of the sentence,
   numbered by first appearance.
4. **References** — end the post with a `## 参考文献` section (simplified GB/T 7714):
   `[N] Author. Title[EB/OL]. Source, date. URL.` — use `[DB/OL]` for images/data.
5. **Frontmatter** — required: `title`, `translation_key`, `date`, `categories`,
   `tags`, `description`; optional: `cover`.

### Tech Stack

- **Framework:** [Hexo](https://hexo.io) 8.x
- **Theme:** [Butterfly](https://github.com/jerryc127/hexo-theme-butterfly) (vendored + customized)
- **Fonts:** Fraunces & JetBrains Mono (self-hosted, latin/latin-ext subsets)
- **SEO:** sitemap.xml, atom.xml (RSS), robots.txt, hreflang alternates
- **Hosting:** GitHub Pages (free)
- **Analytics:** [Cloudflare Web Analytics](https://www.cloudflare.com/web-analytics/) — free, cookieless, enabled.
  The sidebar page-view figure is Cloudflare page-load count; the "Visits" figure is Cloudflare `sum.visits` (sessions, not strict unique visitors). A scheduled GitHub Action updates `source/_data/visitor-stats.json` hourly; the frontend reads raw GitHub with a jsDelivr mirror and falls back to build-time values.
  Token lives in top-level `cloudflare_analytics` in `_config.butterfly.yml` (Butterfly 5.x reads it from the root, not under `analytics:`).
- **CI:** build verification on every push (`.github/workflows/build.yml`)

### Branch Structure

| Branch | Purpose |
|--------|---------|
| `main` | Trunk / default branch — mirrors the latest stable state of `source` |
| `source` | Development branch (all work happens here) |
| `master` | Generated static site (GitHub Pages deploy artifact, auto-pushed by `hexo deploy`) |

Releases are tagged on `source` (e.g. `v1.0.0`).

---

## 中文

### 关于

中文 / English 个人博客，基于 [Hexo](https://hexo.io) 和 **Butterfly** 主题构建，部署在 **GitHub Pages** 上。日文存量页面保留但**已冻结**——不再新增日文更新，语言切换器中也隐藏了日文项。

访问地址：[https://caeamer.com](https://caeamer.com)（自定义域名，`coderirse.github.io` 会跳转到这里）

### 设计风格

在 Butterfly 基础上做了深度定制的**杂志编辑风**（见 `source/css/custom.css`）：

- 暖纸底色 + 墨色文字 + 朱砂红点缀（`#a63d2a`）
- 衬线排版——西文用自托管 Fraunces，中文走系统宋体，代码用自托管 JetBrains Mono
- 首页为杂志刊头，文章列表为编号目次式排版
- 无卡片、无阴影、无圆角，通篇发丝线
- 暗色模式为"夜读版"深墨底
- 零第三方字体请求（已移除 Google Fonts 外链，大陆访问不再被阻塞）

### 多语言架构

- **当前维护中文和英文两种语言。** 日文已冻结（2026-11 起）：`source/ja/` 存量内容保留、构建期仍生成，
  但不再新增日文翻译，切换器隐藏日文项（`source/js/lang-switcher.js` 的 `HIDDEN_LANGS=['ja']`，改回 `[]` 即可恢复）。
- 中文文章在 `source/_posts/`（真正的 Hexo 文章：归档 / 标签 / 分类 / RSS）。
- 英文翻译在 `source/en/_posts/`（日文存量在 `source/ja/_posts/`），
  由 `scripts/i18n-posts.js` 在构建期物化为带 permalink 的页面（`source/generated/i18n-posts/`）。
- 同一篇文章的各语言版本共享相同的 `translation_key`；语言切换器使用生成的
  分语言路由映射（`i18n-post-map-{zh,en,ja}.js`，紧凑 JSON）。
- 物化译文的 permalink 日期用 `config.timezone`（`Intl.DateTimeFormat`）计算，与中文 permalink 始终一致
  （带时区偏移的日期也不会错位）；封面判定与主题共用 `themes/butterfly/scripts/common/cover.js`；
  导航语言前缀只靠模板层 `lang_url_for`（无整页字符串兜底）。管线有单元测试
  `test/i18n-posts.test.js`（`pnpm test`，CI 也会跑）。
- 静态页面（首页 / 关于 / 简历 / 项目）在 `source/en/` 下有对应语言版本（日文存量在 `source/ja/`）。
- `/en/`、`/ja/` 首页与中文首页同款杂志目次，列出全部已翻译文章；无译本的目标语言
  在切换器中置灰提示（归档/标签/分类页切语言停留在原页），不再出现点击无反应或 404。
- 每个页面自动注入 hreflang 备用链接。

### 快速开始

需要 Node.js 20+ 和 [pnpm](https://pnpm.io)。

```bash
pnpm install
pnpm run server        # 本地预览 http://localhost:4000
```

### 常用命令

| 命令 | 说明 |
|------|------|
| `pnpm test`        | 跑 i18n 管线单元测试（`node --test`，`test/` 目录） |
| `pnpm run server` | 启动本地开发服务器（i18n 页面自动生成） |
| `pnpm run build`  | 生成静态文件到 `public/`（Hexo 子进程 `TZ` 取自 `config.timezone`，保证 permalink 日期不随构建机时区变化） |
| `pnpm run clean`  | 清除缓存和生成文件 |
| `pnpm run deploy` | 清理、生成并部署到 GitHub Pages（SSH） |

### 发布新文章

1. **文件名用英文 slug**——URL 由文件名生成，中文文件名会产生一长串百分号编码的链接。
   （存量例外：早期中文文章保留中文文件名以维持已发布 URL 稳定；新文章一律英文 slug。）
2. 先写中文文章，再在 `source/en/_posts/` 建立同名（英文文件名）翻译，
   两个版本的 `translation_key` 保持一致（日文已冻结，不再建 `source/ja/` 版本）：

```bash
npx hexo new "文章标题"
# 将文件重命名为英文 slug，编辑内容并添加 translation_key
# 创建 source/en/_posts/my-new-post.md
pnpm run deploy
git add . && git commit -m "新文章" && git push origin source
```

### 写作规范（图注与参考文献）

所有文章需遵循以下约定，保证严谨性并便于 AI 协作与检索：

1. **图片存放**：统一放 `source/img/essays/<slug>/`，正文引用 `/img/essays/<slug>/<文件名>`；
   封面图写 frontmatter `cover:`。
2. **图注**：每张图下方紧跟一行斜体图注，格式为
   `*图 N：说明（可含图内标注、年份）。出处：来源（许可）[文献编号]。*`
   编号在全文连续（题图不计入）；出处必须可追溯：链接、作者、日期、许可。
3. **正文引用**：引用他人文章/数据处在句末标注 `[N]`，编号按首次出现顺序。
4. **参考文献**：文末以 `## 参考文献` 起节，格式（GB/T 7714 简化）：
   `[N] 作者. 标题[EB/OL]. 来源, 日期. URL.`，图片/数据用 `[DB/OL]`。
5. **frontmatter**：必填 `title`、`translation_key`、`date`、`categories`、`tags`、`description`；
   可选 `cover`。

### 技术栈

- **框架:** [Hexo](https://hexo.io) 8.x
- **主题:** [Butterfly](https://github.com/jerryc127/hexo-theme-butterfly)（vendored + 深度定制）
- **字体:** Fraunces、JetBrains Mono（自托管，latin/latin-ext 子集）
- **SEO:** sitemap.xml、atom.xml（RSS）、robots.txt、hreflang
- **托管:** GitHub Pages（免费）
- **统计:** [Cloudflare Web Analytics](https://www.cloudflare.com/web-analytics/)——免费、无 Cookie，已启用。
  侧栏「总浏览量」取 Cloudflare 页面加载量，「访问次数」取 `sum.visits`（会话数，非严格唯一访客）。GitHub Actions 每小时更新 `source/_data/visitor-stats.json`；前端从 raw GitHub 与 jsDelivr 镜像取数，失败时保留构建期兜底值。
  token 在 `_config.butterfly.yml` 顶层的 `cloudflare_analytics` 键（Butterfly 5.x 从根级读取，不在 `analytics:` 下）。
- **CI:** 每次推送自动做构建校验（`.github/workflows/build.yml`）

### 分支结构

| 分支 | 用途 |
|------|------|
| `main` | 主干 / 默认分支——同步 `source` 的最新稳定状态 |
| `source` | 日常开发分支（所有改动在此进行） |
| `master` | 生成的静态站点（GitHub Pages 部署产物，由 `hexo deploy` 自动推送） |

版本发布在 `source` 上打 tag（如 `v1.0.0`）。

---

**License:** MIT
