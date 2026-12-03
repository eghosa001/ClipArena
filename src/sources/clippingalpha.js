export const CLIPPING_ALPHA_MARKETPLACES = [
  "Content Rewards", "Clipster", "Clipstake", "Promote.fun"
];

export function clippingAlphaConnection(env) {
  return {
    name: "ClippingAlpha",
    url: env.CLIPPINGALPHA_MCP_URL || "https://clippingalpha.com/mcp",
    transport: "streamable-http",
    authentication: "oauth",
    status: env.CLIPPINGALPHA_ACCESS_TOKEN ? "configured" : "oauth-required",
  };
}

// OAuth must be completed by the account owner. The access token is stored only
// as a Cloudflare secret and is never committed to GitHub.
export async function discoverFromClippingAlpha(env) {
  if (!env.CLIPPINGALPHA_ACCESS_TOKEN) return [];
  // MCP calls are intentionally isolated here. Tool discovery/handshake will be
  // added after OAuth scopes and the server's live tool schemas are confirmed.
  return [];
}
