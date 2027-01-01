'use strict';

// 校验构建产物中三套 i18n 路由映射的每个目标页面都真实存在。
// 主要防止时区/日期处理不一致导致语言切换器、hreflang 指向 404。
const fs = require('fs');
const path = require('path');

const PUBLIC_DIR = path.join(process.cwd(), 'public');
const MAPS = [
  ['zh', 'i18n-post-map-zh.js'],
  ['en', 'i18n-post-map-en.js'],
  ['ja', 'i18n-post-map-ja.js']
];

let checked = 0;
let errors = 0;

function fail(message) {
  errors += 1;
  console.error(`::error::${message}`);
}

for (const [lang, fileName] of MAPS) {
  const mapPath = path.join(PUBLIC_DIR, 'generated', fileName);
  if (!fs.existsSync(mapPath)) {
    fail(`missing i18n map: ${mapPath}`);
    continue;
  }
  const source = fs.readFileSync(mapPath, 'utf8');
  const match = source.match(/byPath\s*=\s*(\{[\s\S]*?\});/);
  if (!match) {
    fail(`invalid i18n map format: ${mapPath}`);
    continue;
  }
  let byPath;
  try {
    byPath = JSON.parse(match[1]);
  } catch (e) {
    fail(`cannot parse i18n map ${mapPath}: ${e.message}`);
    continue;
  }
  if (!byPath || Object.keys(byPath).length === 0) {
    fail(`i18n map is empty: ${mapPath}`);
    continue;
  }
  for (const [from, entry] of Object.entries(byPath)) {
    for (const [targetLang, route] of Object.entries(entry)) {
      const relative = String(route).replace(/^\//, '');
      const filePath = path.join(PUBLIC_DIR, relative, 'index.html');
      checked += 1;
      if (!fs.existsSync(filePath)) {
        fail(`${lang} map: ${from} -> ${targetLang} missing ${route}`);
      }
    }
  }
}

if (errors > 0) {
  console.error(`i18n build check failed: ${errors} error(s)`);
  process.exit(1);
}
console.log(`i18n build check OK: ${checked} route targets verified`);
