export const WEIGHTS = Object.freeze({
  budgetRemaining: 0.20,
  paymentRate: 0.20,
  competition: 0.15,
  viralPotential: 0.15,
  productionEase: 0.10,
  duration: 0.10,
  applicationEase: 0.05,
  minimumViewEase: 0.05,
});

const clamp = (value) => Math.max(0, Math.min(100, Number(value) || 0));

export function passesMandatoryGates(campaign) {
  return campaign.nigeriaEligible === true &&
    campaign.withdrawalAccessible === true &&
    campaign.contentPermissionConfirmed === true;
}

export function scoreCampaign(campaign) {
  if (!passesMandatoryGates(campaign)) return 0;
  const score =
    clamp(campaign.budgetRemainingScore) * WEIGHTS.budgetRemaining +
    clamp(campaign.paymentRateScore) * WEIGHTS.paymentRate +
    clamp(campaign.competitionScore) * WEIGHTS.competition +
    clamp(campaign.viralPotentialScore) * WEIGHTS.viralPotential +
    clamp(100 - clamp(campaign.productionDifficultyScore)) * WEIGHTS.productionEase +
    clamp(campaign.durationScore) * WEIGHTS.duration +
    clamp(campaign.applicationEaseScore) * WEIGHTS.applicationEase +
    clamp(campaign.minimumViewEaseScore) * WEIGHTS.minimumViewEase;
  return Math.round(score * 100) / 100;
}
