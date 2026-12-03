const splitCsvLine = (line) => {
  const out=[]; let value=""; let quoted=false;
  for(let i=0;i<line.length;i++){
    const ch=line[i];
    if(ch === '"'){
      if(quoted && line[i+1] === '"'){ value+='"'; i++; } else quoted=!quoted;
    } else if(ch === "," && !quoted){ out.push(value); value=""; }
    else value+=ch;
  }
  out.push(value); return out;
};

const number = value => {
  const parsed = Number(String(value ?? "").replace(/,/g, ""));
  return Number.isFinite(parsed) ? parsed : 0;
};

const marketplaceName = board => ({
  "content-rewards": "Content Rewards",
  "clipster": "Clipster",
  "clipstake": "ClipStake",
  "promote-fun": "Promote.fun",
  "vues": "Vues",
  "clipping-net": "Clipping.net"
}[String(board || "").toLowerCase()] || String(board || "Unknown"));

const clamp = value => Math.max(0, Math.min(100, value));

export async function discoverFromClipCpm(env) {
  const url=env.CLIPCPM_CAMPAIGNS_URL || "https://clipcpm.com/data/campaigns.csv";
  const response=await fetch(url,{headers:{"user-agent":"ClipArena/1.0"}});
  if(!response.ok) throw new Error(`ClipCPM returned ${response.status}`);
  const lines=(await response.text()).trim().split(/\r?\n/);
  if(lines.length<2) return [];
  const headers=splitCsvLine(lines[0]).map(x=>x.trim());

  return lines.slice(1).map(line=>{
    const values=splitCsvLine(line); const row={};
    headers.forEach((key,index)=>row[key]=values[index] ?? "");
    return row;
  }).filter(row =>
    row.live === "true" &&
    !row.ended_at &&
    number(row.left) > 0 &&
    number(row.checks_passed) >= 5
  ).map(row => {
    const left = number(row.left);
    const cpm = number(row.cpm_max || row.cpm_min);
    const clippers = number(row.clippers);
    const daysLeft = number(row.days_left);
    const competitionScore = clamp(100 - Math.log10(Math.max(1, clippers)) * 22);
    const budgetScore = clamp(Math.log10(Math.max(1, left)) * 24);
    const rateScore = clamp(cpm * 12.5);
    const durationScore = daysLeft > 0 ? clamp(daysLeft * 3) : 70;
    const score = Math.round((
      budgetScore * 0.20 +
      rateScore * 0.20 +
      competitionScore * 0.15 +
      65 * 0.15 +
      65 * 0.10 +
      durationScore * 0.10 +
      (row.requires_application === "true" ? 35 : 85) * 0.05 +
      60 * 0.05
    ) * 100) / 100;

    return {
      id: "clipcpm:" + row.url,
      source: "clipcpm",
      marketplace: marketplaceName(row.board),
      title: row.campaign || row.brand || "Untitled campaign",
      campaign_url: row.join_url || row.url,
      budget_remaining: left,
      payment_rate: cpm * 1000,
      competition_score: competitionScore,
      viral_score: 65,
      difficulty_score: 35,
      duration_score: durationScore,
      application_score: row.requires_application === "true" ? 35 : 85,
      minimum_views_score: 60,
      nigeria_eligible: 0,
      withdrawal_accessible: 0,
      content_permission_confirmed: 0,
      status: "active",
      score,
      raw_json: JSON.stringify({ ...row, verification: "pending mandatory gates" })
    };
  });
}
