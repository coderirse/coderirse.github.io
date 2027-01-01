/**
 * 访客统计前端增强：从 GitHub raw / jsDelivr 拉取 Actions 每小时更新的最新统计，
 * 覆盖构建时注入的兜底数字；数据行不存在时（构建时无数据）动态创建。
 * raw.githubusercontent.com 在部分网络环境不可达，因此增加 jsDelivr 镜像；
 * 多个源并行请求，取 updated 更新的一份，并做单调保护避免旧缓存回退。
 */
(function () {
  var SOURCES = [
    'https://raw.githubusercontent.com/coderirse/coderirse.github.io/source/source/_data/visitor-stats.json',
    'https://cdn.jsdelivr.net/gh/coderirse/coderirse.github.io@source/source/_data/visitor-stats.json'
  ];
  // 统计每小时才更新一次；本地缓存 1 小时，避免每页都请求远端
  var CACHE_KEY = 'visitor-stats-cache';
  var CACHE_TTL = 3600000;
  var REQUEST_TIMEOUT = 5000;
  var LABELS = {
    'zh-CN': { pv: '本站总浏览量', uv: '本站访问次数' },
    en: { pv: 'Page Views', uv: 'Visits' },
    ja: { pv: 'ページビュー数', uv: '訪問数' }
  };

  function detectLang() {
    var p = window.location.pathname;
    if (/^\/en(\/|$)/.test(p)) return 'en';
    if (/^\/ja(\/|$)/.test(p)) return 'ja';
    return 'zh-CN';
  }

  function formatNum(n) {
    return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }

  function ensureRow(container, beforeEl, id, label) {
    var el = document.getElementById(id);
    if (el) return el;
    var item = document.createElement('div');
    item.className = 'webinfo-item';
    var name = document.createElement('div');
    name.className = 'item-name';
    name.textContent = label + ' :';
    var count = document.createElement('div');
    count.className = 'item-count';
    count.id = id;
    item.appendChild(name);
    item.appendChild(count);
    container.insertBefore(item, beforeEl || null);
    return count;
  }

  function isValidStats(stats) {
    return !!stats &&
      typeof stats.pv === 'number' && isFinite(stats.pv) && stats.pv >= 0 &&
      typeof stats.visitors === 'number' && isFinite(stats.visitors) && stats.visitors >= 0;
  }

  function readCount(el) {
    var n = parseInt(String(el.textContent || '').replace(/[^\d]/g, ''), 10);
    return isFinite(n) ? n : 0;
  }

  function apply(stats) {
    if (!isValidStats(stats)) return;
    var webinfo = document.querySelector('.card-webinfo .webinfo');
    if (!webinfo) return;
    var labels = LABELS[detectLang()];
    var lastPush = document.getElementById('last-push-date');
    var lastPushItem = lastPush ? lastPush.closest('.webinfo-item') : null;

    var pvEl = ensureRow(webinfo, lastPushItem, 'visitor-stats-pv', labels.pv);
    var uvEl = ensureRow(webinfo, lastPushItem, 'visitor-stats-uv', labels.uv);
    // 单调保护：远端镜像/浏览器缓存可能比页面内嵌值更旧，不能把数字改小
    pvEl.textContent = formatNum(Math.max(stats.pv, readCount(pvEl)));
    uvEl.textContent = formatNum(Math.max(stats.visitors, readCount(uvEl)));
  }

  function readCache() {
    try {
      var c = JSON.parse(localStorage.getItem(CACHE_KEY));
      if (c && isValidStats(c.stats) && Date.now() - c.t < CACHE_TTL) return c.stats;
    } catch (e) { /* 隐私模式等不可用时忽略 */ }
    return null;
  }

  function writeCache(stats) {
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify({ t: Date.now(), stats: stats }));
    } catch (e) { /* 忽略 */ }
  }

  function fetchSource(url, done) {
    var controller = new AbortController();
    var timer = setTimeout(function () { controller.abort(); }, REQUEST_TIMEOUT);
    fetch(url, { cache: 'no-store', signal: controller.signal })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (stats) { clearTimeout(timer); done(stats); })
      .catch(function () { clearTimeout(timer); done(null); });
  }

  function init() {
    var cached = readCache();
    if (cached) { apply(cached); return; }
    var bestTime = -1;
    SOURCES.forEach(function (url) {
      fetchSource(url, function (stats) {
        if (!isValidStats(stats)) return;
        var time = Date.parse(stats.updated);
        if (!isFinite(time)) time = 0;
        if (time < bestTime) return;
        bestTime = time;
        apply(stats);
        writeCache(stats);
      });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
