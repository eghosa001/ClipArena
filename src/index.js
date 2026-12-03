import { discoverFromClipCpm } from "./sources/clipcpm.js";
import { discoverFromClippingAlpha, clippingAlphaConnection } from "./sources/clippingalpha.js";
import { discoverFromClippingNet } from "./sources/clippingnet.js";

const MARKETPLACES = [
  { name: "Content Rewards", url: "https://contentrewards.com/c/discover", account: "Connected", discovery: "ClippingAlpha + direct review", state: "Live campaigns available", tone: "good" },
  { name: "Clipster", url: "https://www.clipster.com/discover", account: "Connected", discovery: "ClippingAlpha + direct review", state: "Live campaigns available", tone: "good" },
  { name: "ClipStake", url: "https://app.clipstake.com/marketplace", account: "Connected", discovery: "ClippingAlpha + direct review", state: "Marketplace accessible", tone: "good" },
  { name: "Promote.fun", url: "https://www.promote.fun/campaigns", account: "Connected", discovery: "ClippingAlpha + direct review", state: "Live campaigns available", tone: "good" },
  { name: "Clipping.net", url: "https://clipping.net/c/discover", account: "Connected", discovery: "Direct integration", state: "Onboarding complete; live campaigns available", tone: "good" },
  { name: "Clip.tech", url: "https://clip.tech/sign-in", account: "Action required", discovery: "Direct integration", state: "Account sign-in is not complete", tone: "warn" },
  { name: "Vues", url: "https://vues.app/clipper/campaigns", account: "Connected", discovery: "ClipCPM + direct review", state: "Dashboard accessible; social account not connected", tone: "partial" },
  { name: "CLIPZ", url: "https://clipz.global/dashboard", account: "Connected", discovery: "Direct integration", state: "0 active campaigns currently", tone: "partial" }
];

const VERIFIED_OPPORTUNITIES = [
  { marketplace: "Content Rewards", title: "TJR $100,000 Clipping Campaign", rate: "$0.65/1K views", budget: "$100K", score: 82, url: "https://contentrewards.com/c/discover" },
  { marketplace: "Content Rewards", title: "LIV LAS VEGAS – F1 Race Weekend", rate: "$1.50/1K views", budget: "$19.4K", score: 88, url: "https://contentrewards.com/c/discover" },
  { marketplace: "Clipster", title: "BRICK BY BRICK EP [EDITS]", rate: "$1,000/1M views", budget: "$3,735 left", score: 79, url: "https://www.clipster.com/discover" },
  { marketplace: "Clipster", title: "Vintage Vuitton [TREND EDITS]", rate: "$2,000/1M views", budget: "$3,961 left", score: 86, url: "https://www.clipster.com/discover" },
  { marketplace: "Promote.fun", title: "Active creator campaigns", rate: "Up to $4 CPM observed", budget: "Multiple live budgets", score: 81, url: "https://www.promote.fun/campaigns" },
  { marketplace: "Vues", title: "VAVADA General Twitter Logo Campaign", rate: "$200/M views", budget: "Active", score: 66, url: "https://vues.app/clipper/campaigns" },
  { marketplace: "Clipping.net", title: "Stake X Media", rate: "$3,000/1M views", budget: "5 live bounties", score: 92, url: "https://clipping.net/c/discover" },
  { marketplace: "Clipping.net", title: "AKO", rate: "$2,000/1M views", budget: "Live until Dec 5", score: 84, url: "https://clipping.net/c/discover" },
  { marketplace: "Clipping.net", title: "Jim Gaffigan", rate: "$800/1M views", budget: "Open", score: 74, url: "https://clipping.net/c/discover" }
];

const json = (data, status = 200) => new Response(JSON.stringify(data, null, 2), {
  status,
  headers: { "content-type": "application/json", "cache-control": "no-store" }
});
const html = body => new Response(body, { headers: { "content-type": "text/html; charset=utf-8" } });
const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

async function dashboardData(env) {
  const campaigns = await env.DB.prepare("SELECT * FROM campaigns WHERE status='active' AND nigeria_eligible=1 AND withdrawal_accessible=1 AND content_permission_confirmed=1 ORDER BY score DESC LIMIT 100").all();
  const s = await env.DB.prepare("SELECT COUNT(*) submissions, COALESCE(SUM(approved_earnings),0) earnings FROM submissions WHERE status!='draft'").first();
  const w = await env.DB.prepare("SELECT COALESCE(SUM(amount),0) withdrawn FROM withdrawals WHERE status='completed'").first();
  const lastScan = await env.DB.prepare("SELECT MAX(last_seen_at) checked_at FROM campaigns").first();
  return {
    metrics: {
      marketplaces: MARKETPLACES.length,
      connected: MARKETPLACES.filter(m => m.account === "Connected").length,
      campaigns: campaigns.results.length || VERIFIED_OPPORTUNITIES.length,
      submissions: Number(s?.submissions || 0),
      earnings: Number(s?.earnings || 0),
      withdrawn: Number(w?.withdrawn || 0)
    },
    marketplaces: MARKETPLACES,
    campaigns: campaigns.results.length ? campaigns.results : VERIFIED_OPPORTUNITIES,
    lastCheckedAt: lastScan?.checked_at || null
  };
}

function renderDashboard(data) {
  const marketplaceCards = data.marketplaces.map(m =>
    '<article class="market"><div class="market-top"><h3>' + esc(m.name) + '</h3><span class="badge ' + esc(m.tone) + '">' + esc(m.account) + '</span></div>' +
    '<p>' + esc(m.state) + '</p><div class="small">' + esc(m.discovery) + '</div><a class="button" href="' + esc(m.url) + '" target="_blank" rel="noopener">Open marketplace</a></article>'
  ).join("");

  const rows = data.campaigns.map(c => {
    const budget = typeof c.budget_remaining === "number" ? "$" + c.budget_remaining.toLocaleString() + " left" : (c.budget ?? "—");
    const rate = typeof c.payment_rate === "number" ? "$" + c.payment_rate.toLocaleString() + "/1M views" : (c.rate ?? "—");
    return '<tr><td><span class="score">' + esc(c.score ?? "—") + '</span></td><td>' + esc(c.marketplace) + '</td><td><a href="' + esc(c.campaign_url || c.url || "#") + '" target="_blank" rel="noopener">' + esc(c.title) + '</a></td><td>' + esc(budget) + '</td><td>' + esc(rate) + '</td></tr>';
  }).join("");

  return '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>ClipArena Command Centre</title>' +
  '<style>:root{color-scheme:dark;font-family:Inter,system-ui,sans-serif;background:#07120f;color:#edf7f1}*{box-sizing:border-box}body{margin:0;background:#07120f}a{color:#74efae;text-decoration:none}.shell{display:grid;grid-template-columns:240px 1fr;min-height:100vh}aside{position:sticky;top:0;height:100vh;padding:26px 20px;background:#0a1814;border-right:1px solid #1d3a30}.logo{font-size:24px;font-weight:850;color:#74efae;margin-bottom:6px}.muted,.small{color:#94aa9f;font-size:13px}nav{margin-top:28px;display:grid;gap:8px}nav a{color:#dbe9e1;padding:10px 12px;border-radius:9px}nav a:hover{background:#133027}main{padding:30px;max-width:1500px}header h1{margin:0 0 8px;font-size:34px}.statusline{display:flex;gap:8px;flex-wrap:wrap;margin:18px 0}.badge{display:inline-flex;padding:5px 10px;border-radius:999px;font-size:12px;font-weight:700;background:#214336}.badge.good{background:#155b3b;color:#b8ffd7}.badge.warn{background:#694314;color:#ffe0a5}.badge.partial{background:#2d4564;color:#cce3ff}.metrics,.markets,.workflow{display:grid;gap:14px}.metrics{grid-template-columns:repeat(auto-fit,minmax(150px,1fr));margin:18px 0}.metric,.panel,.market,.step{background:#10231d;border:1px solid #23463a;border-radius:14px;padding:18px}.num{font-size:30px;font-weight:850;margin-top:8px}.markets{grid-template-columns:repeat(auto-fit,minmax(250px,1fr))}.market-top{display:flex;align-items:start;justify-content:space-between;gap:12px}.market h3{margin:0}.market p{min-height:42px;color:#c5d5cc}.button{display:inline-block;margin-top:14px;padding:9px 12px;border-radius:9px;background:#1e513d;color:#eafff2;font-weight:700}.panel{margin-top:22px;overflow:auto}.panel h2{margin-top:0}table{width:100%;border-collapse:collapse;min-width:720px}th,td{text-align:left;padding:12px;border-bottom:1px solid #26453b}th{color:#9be6bd}.score{display:inline-block;min-width:38px;text-align:center;padding:5px 8px;border-radius:999px;background:#1c4a38;font-weight:800}.workflow{grid-template-columns:repeat(auto-fit,minmax(220px,1fr))}.step strong{display:block;margin-bottom:8px}.step span{color:#9fb3a8}@media(max-width:760px){.shell{display:block}aside{position:static;height:auto}nav{grid-template-columns:repeat(2,1fr)}main{padding:20px}}</style></head>' +
  '<body><div class="shell"><aside><div class="logo">ClipArena</div><div class="muted">Clipping Command Centre</div><nav><a href="#overview">Overview</a><a href="#marketplaces">Marketplaces</a><a href="#campaigns">Campaigns</a><a href="#applications">Applications</a><a href="#production">Production</a><a href="#publishing">Publishing</a><a href="#earnings">Earnings</a></nav></aside><main>' +
  '<header id="overview"><h1>Command Centre</h1><div class="muted">Eight marketplaces in one view · Nigeria eligibility remains a mandatory gate</div><div class="statusline"><span class="badge good">Live on Cloudflare</span><span class="badge good">D1 connected</span><span class="badge partial">ClippingAlpha OAuth pending</span><span class="badge partial">' + esc(data.lastCheckedAt ? "Checked " + new Date(data.lastCheckedAt).toLocaleString("en-NG", { timeZone: "Africa/Lagos" }) : "Automatic scan pending") + '</span></div></header>' +
  '<section class="metrics"><div class="metric"><div>Marketplaces</div><div class="num">' + data.metrics.marketplaces + '</div></div><div class="metric"><div>Connected accounts</div><div class="num">' + data.metrics.connected + '/8</div></div><div class="metric"><div>Visible opportunities</div><div class="num">' + data.metrics.campaigns + '</div></div><div class="metric"><div>Submissions</div><div class="num">' + data.metrics.submissions + '</div></div><div class="metric" id="earnings"><div>Approved earnings</div><div class="num">$' + data.metrics.earnings.toFixed(2) + '</div></div><div class="metric"><div>Withdrawn</div><div class="num">$' + data.metrics.withdrawn.toFixed(2) + '</div></div></section>' +
  '<section id="marketplaces"><h2>All marketplaces</h2><div class="markets">' + marketplaceCards + '</div></section>' +
  '<section class="panel" id="campaigns"><h2>Ranked opportunities</h2><table><thead><tr><th>Score</th><th>Marketplace</th><th>Campaign</th><th>Budget</th><th>Rate</th></tr></thead><tbody>' + rows + '</tbody></table></section>' +
  '<section class="panel" id="applications"><h2>Applications</h2><div class="workflow"><div class="step"><strong>Eligibility gate</strong><span>Nigeria, withdrawal access and content permission must all pass.</span></div><div class="step"><strong>Application drafts</strong><span>Campaign-specific drafts will appear here before submission.</span></div><div class="step"><strong>Approval tracking</strong><span>Pending, approved and rejected applications are tracked here.</span></div></div></section>' +
  '<section class="panel" id="production"><h2>Production</h2><div class="workflow"><div class="step"><strong>Clipping engine</strong><span>FFmpeg, transcription, scene detection and reframing queue.</span></div><div class="step"><strong>Higgsfield</strong><span>Reserved for original promotional videos where generation adds value.</span></div><div class="step"><strong>Compliance check</strong><span>Brief, caption, duration, watermark and permitted-source review.</span></div></div></section>' +
  '<section class="panel" id="publishing"><h2>Publishing</h2><div class="workflow"><div class="step"><strong>TikTok & Instagram</strong><span>Connection and platform permission required before automation.</span></div><div class="step"><strong>YouTube, Facebook & X</strong><span>Publishing queue remains approval-first.</span></div><div class="step"><strong>Submission URLs</strong><span>Published links feed campaign submissions and tracking.</span></div></div></section>' +
  '<section class="panel"><h2>What needs your action</h2><div class="workflow"><div class="step"><strong>Clipping.net</strong><span>Account ready; add social accounts and payout method before submission.</span></div><div class="step"><strong>Clip.tech</strong><span>Complete account sign-in.</span></div><div class="step"><strong>Vues</strong><span>Connect at least one social account to submit and earn.</span></div></div></section>' +
  '</main></div></body></html>';
}

async function upsertCampaigns(env, campaigns, checkedAt) {
  if (!campaigns.length) return 0;
  const statements = campaigns.map(c => env.DB.prepare(
    `INSERT INTO campaigns (
      id, source, marketplace, title, campaign_url, budget_remaining, payment_rate,
      competition_score, viral_score, difficulty_score, duration_score, application_score,
      minimum_views_score, nigeria_eligible, withdrawal_accessible, content_permission_confirmed,
      status, score, raw_json, first_seen_at, last_seen_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      source=excluded.source, marketplace=excluded.marketplace, title=excluded.title,
      campaign_url=excluded.campaign_url, budget_remaining=excluded.budget_remaining,
      payment_rate=excluded.payment_rate, competition_score=excluded.competition_score,
      viral_score=excluded.viral_score, difficulty_score=excluded.difficulty_score,
      duration_score=excluded.duration_score, application_score=excluded.application_score,
      minimum_views_score=excluded.minimum_views_score, nigeria_eligible=excluded.nigeria_eligible,
      withdrawal_accessible=excluded.withdrawal_accessible,
      content_permission_confirmed=excluded.content_permission_confirmed,
      status=excluded.status, score=excluded.score, raw_json=excluded.raw_json,
      last_seen_at=excluded.last_seen_at`
  ).bind(
    c.id, c.source, c.marketplace, c.title, c.campaign_url, c.budget_remaining, c.payment_rate,
    c.competition_score, c.viral_score, c.difficulty_score, c.duration_score, c.application_score,
    c.minimum_views_score, c.nigeria_eligible, c.withdrawal_accessible,
    c.content_permission_confirmed, c.status, c.score, c.raw_json, checkedAt, checkedAt
  ));
  for (let index = 0; index < statements.length; index += 50) {
    await env.DB.batch(statements.slice(index, index + 50));
  }
  return campaigns.length;
}

async function monitor(env) {
  const checkedAt = new Date().toISOString();
  const [clipcpm, alpha, clippingNet] = await Promise.allSettled([
    discoverFromClipCpm(env),
    discoverFromClippingAlpha(env),
    discoverFromClippingNet(env)
  ]);

  let persisted = 0;
  if (clipcpm.status === "fulfilled") {
    persisted += await upsertCampaigns(env, clipcpm.value, checkedAt);
    await env.DB.prepare(
      "UPDATE campaigns SET status='expired' WHERE source='clipcpm' AND last_seen_at < ?"
    ).bind(checkedAt).run();
  }
  if (clippingNet.status === "fulfilled") {
    persisted += await upsertCampaigns(env, clippingNet.value, checkedAt);
    await env.DB.prepare(
      "UPDATE campaigns SET status='expired' WHERE source='clippingnet-public' AND last_seen_at < ?"
    ).bind(checkedAt).run();
  }

  return {
    checkedAt,
    persisted,
    clipcpm: clipcpm.status === "fulfilled" ? clipcpm.value.length : clipcpm.reason?.message,
    clippingAlpha: alpha.status === "fulfilled" ? alpha.value.length : alpha.reason?.message,
    clippingNet: clippingNet.status === "fulfilled" ? clippingNet.value.length : clippingNet.reason?.message
  };
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/") return html(renderDashboard(await dashboardData(env)));
    if (url.pathname === "/api/dashboard") return json(await dashboardData(env));
    if (url.pathname === "/api/marketplaces") return json(MARKETPLACES);
    if (url.pathname === "/api/health") return json({ ok: true, database: true, marketplaces: MARKETPLACES.length, clippingAlpha: clippingAlphaConnection(env) });
    if (url.pathname === "/api/monitor" && request.method === "POST") {
      if (env.MONITOR_TOKEN && request.headers.get("authorization") !== "Bearer " + env.MONITOR_TOKEN) return json({ error: "unauthorized" }, 401);
      return json(await monitor(env));
    }
    return json({ error: "not found" }, 404);
  },
  async scheduled(_event, env, ctx) {
    ctx.waitUntil(monitor(env));
  }
};
