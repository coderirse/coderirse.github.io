/**
 * i18n 文章流水线：
 * - 读取 source/_posts（中文）与 source/{en,ja}/_posts（译文），按 translation_key 配对，
 *   物化成带 permalink 的页面到 source/generated/i18n-posts/{en,ja}/
 * - 生成按语言拆分的客户端路由映射 i18n-post-map-{zh,en,ja}.js
 * - 注册 Hexo 钩子：
 *     after_init / before_generate —— 构建期生成上述文件（watch 模式下也能刷新，
 *       内容无变化时不写盘，避免触发 watcher 重建循环）
 *     after_render:html —— hreflang alternates、按语言注入路由映射、
 *       导航链接语言前缀的兜底替换（正常由 lang_url_for 在模板层完成）
 *     helper: lang_url_for —— 模板内生成带语言前缀的链接
 * 也可独立运行：node scripts/i18n-posts.js
 */
const fs = require('fs');
const path = require('path');
const { parse: parseFrontmatter } = require('hexo-front-matter');
// 封面判定与主题 random_cover.js 共用单一来源（物化译文是 Page，需手动补 cover_type）
const { isImageCover } = require('../themes/butterfly/scripts/common/cover');

const LANGS = ['zh-CN', 'en', 'ja'];
const TRANSLATED_LANGS = ['en', 'ja'];
// 每个语言根下都存在对应版本的页面（与 source/<lang>/ 目录一一对应）
const LOCALIZED_PAGES = ['/', '/about/', '/resume/', '/projects/'];
const MAP_FILE_SUFFIX = { 'zh-CN': 'zh', en: 'en', ja: 'ja' };

// 渲染期使用的路由映射（由 generateI18nPosts 刷新）
let postMap = { byPath: {} };

function stripBom(text) {
  return text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
}

function splitFrontmatter(content, filePath) {
  const match = stripBom(content).match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!match) {
    throw new Error(`文件缺少 frontmatter: ${filePath}`);
  }
  return { frontmatterText: match[1], body: match[2] };
}

function formatDateInTimeZone(date, timeZone) {
  // en-CA 输出 YYYY-MM-DD；与 Hexo permalink 使用 config.timezone 一致。
  const formatted = new Intl.DateTimeFormat('en-CA', {
    timeZone: timeZone || 'UTC',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(date);
  const [year, month, day] = formatted.split('-');
  return { year, month, day };
}

function getDateParts(dateValue, filePath, timeZone) {
  if (dateValue instanceof Date && !Number.isNaN(dateValue.getTime())) {
    return formatDateInTimeZone(dateValue, timeZone);
  }
  const raw = String(dateValue || '').trim();
  // 不带时区的日期/时间按配置时区的「墙上时间」处理（与 frontmatter 语义一致）。
  const naive = raw.match(/^(\d{4})-(\d{2})-(\d{2})(?:[ T]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?)?$/);
  if (naive) {
    return { year: naive[1], month: naive[2], day: naive[3] };
  }
  // 带 Z / ±HH:mm 偏移的日期字符串按配置时区换算日历日。
  const parsed = new Date(raw);
  if (!Number.isNaN(parsed.getTime())) {
    return formatDateInTimeZone(parsed, timeZone);
  }
  throw new Error(`无法解析日期: ${filePath}`);
}

function readConfigTimeZone(baseDir) {
  try {
    const cfg = fs.readFileSync(path.join(baseDir, '_config.yml'), 'utf8');
    const match = cfg.match(/^timezone:\s*['"]?([^'"\r\n#]+?)['"]?\s*$/m);
    return match ? match[1].trim() : undefined;
  } catch (e) {
    return undefined;
  }
}

function getSlug(filePath) {
  return path.basename(filePath, path.extname(filePath));
}

function buildPathVariants(routePath) {
  const normalized = routePath.endsWith('/') ? routePath : `${routePath}/`;
  return [normalized, normalized.slice(0, -1) || '/'];
}

function registerPath(map, routePath, entry, source) {
  buildPathVariants(routePath).forEach((variant) => {
    const existing = map[variant];
    if (existing && JSON.stringify(existing) !== JSON.stringify(entry)) {
      throw new Error(
        `i18n 路由冲突: ${variant} 已被占用（两篇文章 slug 与日期相同但 translation_key 不同）: ${source}`
      );
    }
    map[variant] = entry;
  });
}

function sanitizeFrontmatter(frontmatterText) {
  return frontmatterText
    .split(/\r?\n/)
    .filter((line) => !/^(layout|permalink|lang):/.test(line))
    .join('\n')
    .trim();
}

function writeFileIfChanged(filePath, content) {
  try {
    if (fs.readFileSync(filePath, 'utf8') === content) return false;
  } catch (e) {
    // 文件不存在，继续写入
  }
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content, 'utf8');
  return true;
}

function generateI18nPosts(baseDir, logger, timeZone) {
  const sourceDir = path.join(baseDir, 'source');
  const generatedDir = path.join(sourceDir, 'generated');
  const generatedPagesDir = path.join(generatedDir, 'i18n-posts');
  const tz = timeZone || readConfigTimeZone(baseDir) || 'UTC';

  const postsByKey = new Map();

  function collectPosts(lang, dirPath) {
    if (!fs.existsSync(dirPath)) return;

    fs.readdirSync(dirPath)
      .filter((fileName) => fileName.endsWith('.md'))
      .forEach((fileName) => {
        const filePath = path.join(dirPath, fileName);
        const content = fs.readFileSync(filePath, 'utf8');
        // hexo-front-matter 5 对不带时区的 YAML 日期默认按 UTC 解析；
        // 显式传入 config.timezone，否则晚间文章会漂移到次日，与中文 permalink 错位。
        const meta = parseFrontmatter(content, { defaultTimeZone: tz });
        const translationKey = meta.translation_key;

        if (!translationKey) {
          throw new Error(`缺少 translation_key: ${filePath}`);
        }

        const { year, month, day } = getDateParts(meta.date, filePath, tz);
        const slug = getSlug(filePath);
        const routePath = lang === 'zh-CN'
          ? `/${year}/${month}/${day}/${slug}/`
          : `/${lang}/${year}/${month}/${day}/${slug}/`;

        const split = splitFrontmatter(content, filePath);

        if (!postsByKey.has(translationKey)) {
          postsByKey.set(translationKey, {});
        }
        postsByKey.get(translationKey)[lang] = {
          lang,
          filePath,
          routePath,
          frontmatterText: split.frontmatterText,
          body: split.body,
          cover: meta.cover
        };
      });
  }

  collectPosts('zh-CN', path.join(sourceDir, '_posts'));
  TRANSLATED_LANGS.forEach((lang) => {
    collectPosts(lang, path.join(sourceDir, lang, '_posts'));
  });

  const mapByPath = {};

  Array.from(postsByKey.values()).forEach((langEntries) => {
    const routeMap = {};
    LANGS.forEach((lang) => {
      if (langEntries[lang]) {
        routeMap[lang] = langEntries[lang].routePath;
      }
    });

    Object.values(langEntries).forEach((entry) => {
      registerPath(mapByPath, entry.routePath, routeMap, entry.filePath);
    });
  });

  TRANSLATED_LANGS.forEach((lang) => {
    const entries = Array.from(postsByKey.values())
      .map((group) => group[lang])
      .filter(Boolean);

    // 对账式清理：先算出预期文件集，再删除该语言目录下的陈旧产物。
    // 不用 rmSync(recursive) 整目录删除——Windows 长路径下偶发 ENOTEMPTY。
    const langDir = path.join(generatedPagesDir, lang);
    const expectedFiles = new Set();

    entries.forEach((entry) => {
      const safeFrontmatter = sanitizeFrontmatter(entry.frontmatterText);
      const outputFile = path.join(langDir, `${getSlug(entry.filePath)}.md`);
      expectedFiles.add(path.basename(outputFile));

      // 封面是图片路径时补 cover_type（与主题对 Post 的处理保持一致）
      const coverTypeLine = isImageCover(entry.cover) ? 'cover_type: img' : null;

      const output = [
        '---',
        'layout: post',
        `lang: ${lang}`,
        `permalink: ${entry.routePath}`,
        safeFrontmatter,
        ...(coverTypeLine ? [coverTypeLine] : []),
        '---',
        '',
        entry.body.trimStart()
      ].join('\n');

      writeFileIfChanged(outputFile, `${output}\n`);
    });

    if (fs.existsSync(langDir)) {
      fs.readdirSync(langDir).forEach((fileName) => {
        if (fileName.endsWith('.md') && !expectedFiles.has(fileName)) {
          fs.rmSync(path.join(langDir, fileName), { force: true });
        }
      });
    }
  });

  // 按语言拆分映射：客户端切换器只需查当前语言前缀下的路径
  LANGS.forEach((lang) => {
    const prefix = lang === 'zh-CN' ? null : `/${lang}/`;
    const byPath = {};
    Object.keys(mapByPath).forEach((routePath) => {
      const inLang = prefix === null
        ? !/^\/(en|ja)\//.test(routePath)
        : routePath.indexOf(prefix) === 0;
      // 客户端只需带尾斜杠的规范路径（lang-switcher 查询前会 normalizePath），减半体积
      if (inLang && routePath.endsWith('/')) {
        byPath[routePath] = mapByPath[routePath];
      }
    });

    const script = [
      'window.__I18N_POST_MAP__ = window.__I18N_POST_MAP__ || {};',
      // 本地化页面清单单一来源：lang-switcher 据此判断切语言是否可用
      `window.__I18N_POST_MAP__.localizedPages = ${JSON.stringify(LOCALIZED_PAGES)};`,
      `window.__I18N_POST_MAP__.byPath = ${JSON.stringify(byPath)};`
    ].join('\n');

    writeFileIfChanged(path.join(generatedDir, `i18n-post-map-${MAP_FILE_SUFFIX[lang]}.js`), `${script}\n`);
  });

  postMap = { byPath: mapByPath };

  if (logger && typeof logger.info === 'function') {
    logger.info(`i18n post map ready: ${Object.keys(mapByPath).length} paths`);
  }
}

function renderPathToUrl(renderPath) {
  let urlPath = `/${renderPath.replace(/\\/g, '/')}`;
  return urlPath.replace(/index\.html$/, '');
}

function stripLangPrefix(urlPath) {
  return urlPath.replace(/^\/(en|ja)(\/|$)/, '/');
}

function detectLangFromRenderPath(renderPath) {
  if (/^en\//.test(renderPath)) return 'en';
  if (/^ja\//.test(renderPath)) return 'ja';
  return 'zh-CN';
}

function getHreflangAlternates(hexo, renderPath) {
  const urlPath = renderPathToUrl(renderPath);
  const bare = stripLangPrefix(urlPath);
  const entry = postMap.byPath[urlPath] || postMap.byPath[bare];

  let trio = null;
  if (entry) {
    trio = LANGS.filter((lang) => entry[lang]).map((lang) => [lang, entry[lang]]);
  } else if (LOCALIZED_PAGES.indexOf(bare) !== -1) {
    trio = [
      ['zh-CN', bare],
      ['en', bare === '/' ? '/en/' : `/en${bare}`],
      ['ja', bare === '/' ? '/ja/' : `/ja${bare}`]
    ];
  }

  if (!trio || trio.length < 2) return null;

  const origin = String(hexo.config.url || '').replace(/\/+$/, '');
  const zh = trio.find(([lang]) => lang === 'zh-CN');
  const links = trio.map(
    ([lang, route]) => `<link rel="alternate" hreflang="${lang}" href="${origin}${encodeURI(route)}">`
  );
  if (zh) {
    links.push(`<link rel="alternate" hreflang="x-default" href="${origin}${encodeURI(zh[1])}">`);
  }
  return links.join('');
}

function registerI18nHtmlFilter(hexo) {
  hexo.extend.filter.register('after_render:html', function (str, data) {
    if (!data || !data.path) return str;

    const renderPath = String(data.path).replace(/\\/g, '/');
    const lang = detectLangFromRenderPath(renderPath);

    const injections = [];
    // 每语言路由映射：defer 加载不阻塞解析；defer 保序，仍先于底部同样 defer 的 lang-switcher.js
    injections.push(`<script defer src="/generated/i18n-post-map-${MAP_FILE_SUFFIX[lang]}.js"></script>`);

    const alternates = getHreflangAlternates(hexo, renderPath);
    if (alternates) {
      injections.push(alternates);
    }

    // en/ja 首页：注入标记类，供 CSS 全屏刊头样式与 lang-switcher 使用
    if (renderPath === 'en/index.html' || renderPath === 'ja/index.html') {
      str = str.replace(
        '<header class="not-home-page" id="page-header"',
        '<header class="not-home-page lang-home-header" id="page-header"'
      );
    }

    if (injections.length && str.indexOf('</head>') !== -1) {
      str = str.replace('</head>', `${injections.join('')}</head>`);
    }

    return str;
  });
}

function registerLangHelper(hexo) {
  hexo.extend.helper.register('lang_url_for', function (urlPath) {
    const lang = (this.page && this.page.lang) || 'zh-CN';
    const url = this.url_for(urlPath);
    if (lang === 'zh-CN') return url;

    let bare = String(url || '/');
    if (bare.charAt(0) !== '/') bare = `/${bare}`;
    if (bare !== '/' && bare.charAt(bare.length - 1) !== '/') bare = `${bare}/`;

    if (bare === '/' || LOCALIZED_PAGES.indexOf(bare) !== -1) {
      return bare === '/' ? `/${lang}/` : `/${lang}${bare}`;
    }
    return url;
  });
}

function registerHexoIntegration(hexo) {
  const run = () => generateI18nPosts(hexo.base_dir || process.cwd(), hexo.log, hexo.config.timezone);
  // 初始构建：init 完成后、source 处理前物化 en/ja 页面
  hexo.extend.filter.register('after_init', run);
  // watch 模式：每次重新 generate 前刷新（内容无变化时不写盘）
  hexo.extend.filter.register('before_generate', run);
  registerI18nHtmlFilter(hexo);
  registerLangHelper(hexo);
}

if (typeof hexo !== 'undefined' && hexo && hexo.extend) {
  registerHexoIntegration(hexo);
}

if (require.main === module) {
  generateI18nPosts(process.cwd(), console);
}

module.exports = {
  generateI18nPosts,
  registerHexoIntegration,
  registerI18nHtmlFilter,
  registerLangHelper,
  // 纯函数导出供测试
  splitFrontmatter,
  sanitizeFrontmatter,
  getDateParts,
  readConfigTimeZone,
  registerPath,
  buildPathVariants
};
