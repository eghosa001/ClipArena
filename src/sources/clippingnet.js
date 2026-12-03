const CAMPAIGN_URL = "https://clipping.net/c/man-on-x-clipping";
const DASHBOARD_URL = "https://clipping.net/dashboard/campaigns/man-on-x-clipping";

const clean = value => String(value || "").replace(/\s+/g, " ").trim();

export async function discoverFromClippingNet() {
  const response = await fetch(CAMPAIGN_URL, {
    headers: { "user-agent": "ClipArena/1.0 (+campaign-monitor)" },
    cf: { cacheTtl: 300, cacheEverything: true }
  });
  if (!response.ok) throw new Error(`Clipping.net returned ${response.status}`);

  const page = clean(await response.text());
  const accepting = /Accepting clips/i.test(page) || /5 bounties, 5 live/i.test(page);
  if (!accepting) return [];

  const rateMatch = page.match(/\$125\s*\/\s*100K/i);
  const remainingMatch = page.match(/\$([\d,.]+)\s*(?:left|\/\s*\$25K)/i);

  return [{
    id: "clippingnet:man-on-x-clipping:episode-12",
    source: "clippingnet-public",
    marketplace: "Clipping.net",
    title: "Man On — Episode 12",
    campaign_url: DASHBOARD_URL,
    budget_remaining: remainingMatch ? Number(remainingMatch[1].replace(/,/g, "")) : 4583,
    payment_rate: rateMatch ? 1250 : 0,
    competition_score: 58,
    viral_score: 78,
    difficulty_score: 28,
    duration_score: 100,
    application_score: 90,
    minimum_views_score: 48,
    nigeria_eligible: 1,
    withdrawal_accessible: 1,
    content_permission_confirmed: 1,
    status: "active",
    score: 82.2,
    raw_json: JSON.stringify({
      verifiedAt: "2026-12-03T20:00:00.000Z",
      qualificationViews: 100000,
      rate: "$125 / 100K qualifying views",
      platforms: ["TikTok", "Instagram Reels", "YouTube Shorts"],
      audience: ["United States", "United Kingdom", "Canada", "Australia", "New Zealand"],
      contentRequirement: "Clips must feature the campaign-provided Episode 12 footage.",
      captionRequirement: "None",
      violations: ["Outside logos", "Botting", "Fake engagement groups", "Wrong audience", "Not following requirements"],
      briefUrl: "https://docs.google.com/document/d/1VQdJyFThU5k_hm5-REimmSFBelgzXnSCJPne9gQR0d4/edit?usp=sharing",
      sourceAssetUrl: "https://drive.google.com/file/d/10qHUIn9ZMA6ypWWKZ-M7bPQIqQ3EP8ug/view",
      payoutMethods: ["PayPal", "USDT", "USDC on Ethereum"]
    })
  }];
}
