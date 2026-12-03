import { discoverFromClipCpm } from "./sources/clipcpm.js";
import { discoverFromClippingAlpha, clippingAlphaConnection } from "./sources/clippingalpha.js";

const json = (data, status = 200) => new Response(JSON.stringify(data, null, 2), {
  status,
  headers: { "content-type": "application/json", "cache-control": "no-store" }
});
const html = (body) => new Response(body, {
  headers: { "content-type": "text/html; charset=utf-8" }
});

function dashboard() {
  return '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<title>ClipArena</title><style>:root{color-scheme:dark;font-family:Inter,system-ui,sans-serif;background:#07120f;color:#edf7f1}body{margin:0}header{padding:28px 5vw;border-bottom:1px solid #224137;background:#0b1b16}h1{margin:0;color:#72f0ad}.sub{color:#9fb8ad}main{padding:28px 5vw}.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:14px}.card,.panel{background:#10251e;border:1px solid #244c3d;border-radius:14px;padding:18px}.metric{font-size:30px;font-weight:750}.panel{margin-top:18px;overflow:auto}table{width:100%;border-collapse:collapse}th,td{text-align:left;padding:12px;border-bottom:1px solid #234137}th{color:#93e6ba}.pill{padding:4px 9px;border-radius:999px;background:#1c4a38}.zero{color:#f2c96d}a{color:#72f0ad}</style></head>' +
    '<body><header><h1>ClipArena</h1><div class="sub">Clipping Command Centre · Nigeria eligibility enforced</div></header><main>' +
    '<section class="cards"><div class="card"><div>Eligible campaigns</div><div class="metric" id="campaigns">—</div></div><div class="card"><div>Active submissions</div><div class="metric" id="submissions">—</div></div><div class="card"><div>Approved earnings</div><div class="metric" id="earnings">—</div></div><div class="card"><div>Withdrawn</div><div class="metric" id="withdrawn">—</div></div></section>' +
    '<section class="panel"><h2>Ranked opportunities</h2><table><thead><tr><th>Score</th><th>Marketplace</th><th>Campaign</th><th>Budget</th><th>Rate</th><th>Status</th></tr></thead><tbody id="rows"><tr><td colspan="6">Loading…</td></tr></tbody></table></section></main>' +
    '<script>async function load(){const r=await fetch("/api/dashboard");const d=await r.json();for(const k of ["campaigns","submissions"])document.getElementById(k).textContent=d.metrics[k];document.getElementById("earnings").textContent="$"+d.metrics.earnings.toFixed(2);document.getElementById("withdrawn").textContent="$"+d.metrics.withdrawn.toFixed(2);const rows=d.campaigns.map(function(c){return "<tr><td><span class=\"pill\">"+c.score+"</span></td><td>"+c.marketplace+"</td><td><a href=\""+(c.campaign_url||"#")+"\" target=\"_blank\">"+c.title+"</a></td><td>"+(c.budget_remaining??"—")+"</td><td>"+(c.payment_rate??"—")+"</td><td>"+c.status+"</td></tr>"}).join("");document.getElementById("rows").innerHTML=rows||"<tr><td class=\"zero\" colspan=\"6\">No eligible campaigns yet. Complete source authorization and run discovery.</td></tr>"}load()</script></body></html>';
}

async function dashboardData(env) {
  const campaigns = await env.DB.prepare("SELECT * FROM campaigns WHERE status='active' AND nigeria_eligible=1 AND withdrawal_accessible=1 AND content_permission_confirmed=1 ORDER BY score DESC LIMIT 100").all();
  const s = await env.DB.prepare("SELECT COUNT(*) submissions, COALESCE(SUM(approved_earnings),0) earnings FROM submissions WHERE status!='draft'").first();
  const w = await env.DB.prepare("SELECT COALESCE(SUM(amount),0) withdrawn FROM withdrawals WHERE status='completed'").first();
  return {
    metrics: {
      campaigns: campaigns.results.length,
      submissions: Number(s?.submissions || 0),
      earnings: Number(s?.earnings || 0),
      withdrawn: Number(w?.withdrawn || 0)
    },
    campaigns: campaigns.results
  };
}

async function monitor(env) {
  const [clipcpm, alpha] = await Promise.allSettled([
    discoverFromClipCpm(env),
    discoverFromClippingAlpha(env)
  ]);
  return {
    checkedAt: new Date().toISOString(),
    clipcpm: clipcpm.status === "fulfilled" ? clipcpm.value.length : clipcpm.reason?.message,
    clippingAlpha: alpha.status === "fulfilled" ? alpha.value.length : alpha.reason?.message
  };
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/") return html(dashboard());
    if (url.pathname === "/api/dashboard") return json(await dashboardData(env));
    if (url.pathname === "/api/health") return json({ ok: true, clippingAlpha: clippingAlphaConnection(env) });
    if (url.pathname === "/api/monitor" && request.method === "POST") {
      if (env.MONITOR_TOKEN && request.headers.get("authorization") !== "Bearer " + env.MONITOR_TOKEN) {
        return json({ error: "unauthorized" }, 401);
      }
      return json(await monitor(env));
    }
    return json({ error: "not found" }, 404);
  },
  async scheduled(_event, env, ctx) {
    ctx.waitUntil(monitor(env));
  }
};
