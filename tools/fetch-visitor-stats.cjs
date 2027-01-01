// Queries Cloudflare Web Analytics (RUM) via the GraphQL API and writes
// source/_data/visitor-stats.json. Runs in GitHub Actions (visitor-stats.yml).
// Env: CF_API_TOKEN (secret), CF_ACCOUNT_TAG, CF_SITE_TAG.
// Cumulative numbers since the site was registered on Cloudflare (SINCE below).
//
// Schema（2026-09 经 GraphQL 内省核实）：
//   rumPageloadEventsAdaptiveGroups { count, sum { visits } }，按 date 维度分组。
//   count = 页面加载量（PV）；visits = 访问次数/会话数（按日求和，不是严格唯一访客）。
//   JSON 里的 visitors 字段沿用旧键名，实际存的是 visits 累计值。
const fs = require('fs');
const path = require('path');

const API = 'https://api.cloudflare.com/client/v4/graphql';
const ACCOUNT_TAG = process.env.CF_ACCOUNT_TAG;
const SITE_TAG = process.env.CF_SITE_TAG;
const TOKEN = process.env.CF_API_TOKEN;
// 站点接入 Cloudflare Web Analytics 的日期（累计统计起点）
const SINCE = '2026-08-29';
const OUT = path.join(process.cwd(), 'source', '_data', 'visitor-stats.json');

const QUERY = `
query($accountTag: String!, $siteTag: String!, $since: Date!, $until: Date!) {
  viewer {
    accounts(filter: { accountTag: $accountTag }) {
      pageloads: rumPageloadEventsAdaptiveGroups(
        filter: { siteTag: $siteTag, date_geq: $since, date_lt: $until }
        limit: 10000
        orderBy: [date_ASC]
      ) {
        dimensions { date }
        count
        sum { visits }
      }
    }
  }
}`;

async function gql(query, variables) {
  const res = await fetch(API, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${TOKEN}` },
    body: JSON.stringify({ query, variables })
  });
  const body = await res.json();
  if (!res.ok || body.errors) {
    throw new Error(`GraphQL error: ${JSON.stringify(body.errors || body, null, 2)}`);
  }
  return body.data;
}

(async () => {
  if (!TOKEN) {
    console.log('::notice::CF_API_TOKEN not set — skipping visitor stats update');
    return;
  }
  if (!ACCOUNT_TAG || !SITE_TAG) {
    throw new Error('CF_ACCOUNT_TAG and CF_SITE_TAG must be set');
  }
  // date_lt 取明天，把今天（进行中的部分）也计入
  const until = new Date(Date.now() + 86400000).toISOString().slice(0, 10);

  // Cloudflare 对大跨度查询启用 adaptive sampling（数值取整到 10 的倍数，
  // 且与仪表板/小窗口查询不一致）。按 ≤7 天分片查询，各片返回精确值后求和。
  const CHUNK_DAYS = 7;
  const chunks = [];
  for (let t = Date.parse(`${SINCE}T00:00:00Z`); t < Date.parse(`${until}T00:00:00Z`); t += CHUNK_DAYS * 86400000) {
    const chunkSince = new Date(t).toISOString().slice(0, 10);
    const chunkUntil = new Date(Math.min(t + CHUNK_DAYS * 86400000, Date.parse(`${until}T00:00:00Z`)))
      .toISOString().slice(0, 10);
    chunks.push({ since: chunkSince, until: chunkUntil });
  }

  let pv = 0;
  let visits = 0;
  for (const chunk of chunks) {
    const data = await gql(QUERY, {
      accountTag: ACCOUNT_TAG,
      siteTag: SITE_TAG,
      since: chunk.since,
      until: chunk.until
    });
    const accounts = data?.viewer?.accounts;
    if (!Array.isArray(accounts) || accounts.length === 0) {
      throw new Error('GraphQL response missing viewer.accounts (check accountTag / token permissions)');
    }
    const groups = accounts[0]?.pageloads;
    if (!Array.isArray(groups)) {
      throw new Error('GraphQL response missing pageloads groups (check siteTag)');
    }
    for (const g of groups) {
      const count = Number(g.count);
      const chunkVisits = Number(g.sum?.visits ?? 0);
      if (!Number.isFinite(count) || !Number.isFinite(chunkVisits)) {
        throw new Error(`Unexpected pageload metric values: ${JSON.stringify(g)}`);
      }
      pv += count;
      visits += chunkVisits;
    }
  }

  let previous = {};
  try {
    previous = JSON.parse(fs.readFileSync(OUT, 'utf8'));
  } catch (e) { /* first run */ }

  // 不允许回退：取新旧较大值。旧算法（单次全范围查询）的结果是采样估算值，
  // 其历史峰值含取整虚高，换算法后一次性作废旧基准（method 不同则重置下限）。
  const METHOD = 'chunked-exact-v1';
  const prevUsable = previous.method === METHOD ? previous : {};
  // 已有累计数据却拿到 0，通常意味着 siteTag / 权限 / API 异常；拒绝写入假刷新。
  if (pv === 0 && (prevUsable.pv || 0) > 0) {
    throw new Error(`Cloudflare returned 0 pageviews (previous ${prevUsable.pv}); refusing to overwrite stats`);
  }
  const stats = {
    pv: Math.max(pv, prevUsable.pv || 0),
    visitors: Math.max(visits, prevUsable.visitors || 0),
    since: SINCE,
    method: METHOD,
    updated: new Date().toISOString()
  };
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, JSON.stringify(stats, null, 2) + '\n');
  console.log('visitor stats:', JSON.stringify(stats));
})().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
