'use strict';

// 以 config.timezone 对应的 TZ 启动 Hexo。
// Hexo 8 生成 permalink 时使用 moment 的宿主本地时区；若构建机不是
// Asia/Shanghai（例如 GitHub Actions 默认 UTC），中文帖子路径会整体错位一天。
// 这里统一从 _config.yml 读取 timezone 并注入子进程，保证任意机器构建结果一致。
// 注意：本文件必须放在 tools/，不能放进 Hexo 自动加载的 scripts/ 目录，否则会递归启动自身。
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

function readTimezone() {
  try {
    const cfg = fs.readFileSync(path.join(process.cwd(), '_config.yml'), 'utf8');
    const match = cfg.match(/^timezone:\s*['"]?([^'"\r\n#]+?)['"]?\s*$/m);
    if (match && match[1].trim()) return match[1].trim();
  } catch (e) {
    // 读取失败时退回站点时区
  }
  return 'Asia/Shanghai';
}

function resolveHexoCli() {
  // hexo-cli 是 hexo 的传递依赖，按 hexo 的解析路径定位，兼容 pnpm 隔离布局。
  // require.resolve 返回的是 dist/hexo.js（模块入口），实际 CLI 在 bin/hexo。
  const hexoEntry = require.resolve('hexo');
  const moduleEntry = require.resolve('hexo-cli', { paths: [path.dirname(hexoEntry)] });
  const binPath = path.join(path.dirname(moduleEntry), '..', 'bin', 'hexo');
  if (!fs.existsSync(binPath)) {
    throw new Error(`hexo-cli binary not found: ${binPath}`);
  }
  return binPath;
}

function buildNodePath() {
  // pnpm 的 .bin/hexo shim 会注入这些 NODE_PATH；直接 spawn node 时需要自己补齐，
  // 否则主题 scripts 里的 require('hexo-util') 等会解析失败。
  const hexoEntry = require.resolve('hexo');
  const hexoPkgRoot = path.resolve(path.dirname(hexoEntry), '..', '..');
  const hexoModules = path.resolve(hexoPkgRoot, '..');
  const pnpmModules = path.resolve(hexoModules, '..', '..', 'node_modules');
  return [
    path.join(hexoPkgRoot, 'node_modules'),
    hexoModules,
    pnpmModules,
    process.env.NODE_PATH
  ].filter(Boolean).join(path.delimiter);
}

const result = spawnSync(process.execPath, [resolveHexoCli(), ...process.argv.slice(2)], {
  cwd: process.cwd(),
  stdio: 'inherit',
  env: Object.assign({}, process.env, { TZ: readTimezone(), NODE_PATH: buildNodePath() })
});

if (result.error) {
  console.error(result.error.message);
  process.exit(1);
}
process.exit(result.status === null ? 1 : result.status);
