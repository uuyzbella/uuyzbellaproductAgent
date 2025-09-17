import { buildPlatformComparisons, buildUnifiedHighlights, buildDifferentialInsights } from './aggregationService.js';

const chooseRecommendedPlatforms = (comparisons, platformConfig, preferences = {}) => {
  const sorted = [...comparisons].sort((a, b) => {
    const authenticityDiff = b.authenticity.averageScore - a.authenticity.averageScore;
    if (Math.abs(authenticityDiff) > 0.05) {
      return authenticityDiff;
    }
    return b.averageRating - a.averageRating;
  });

  return sorted.slice(0, 3).map((platform) => {
    const affiliate = platformConfig[platform.platform]?.affiliateUrl || '';
    const reasons = [];
    reasons.push(`评分 ${platform.averageRating}`);
    reasons.push(`可信度 ${platform.authenticity.averageScore}`);
    if (preferences.budget) {
      reasons.push(`预算倾向: ${preferences.budget}`);
    }
    return {
      platform: platform.platform,
      reason: reasons.join(' / '),
      affiliateUrl: affiliate
    };
  });
};

const collectFlaggedReviews = (platformData, authenticityResults) => {
  const flagged = [];
  for (const entry of platformData) {
    for (const review of entry.reviews) {
      const authenticity = authenticityResults.find((result) => result.reviewId === review.id);
      if (authenticity && authenticity.authenticityScore < 0.35) {
        flagged.push({
          reviewId: review.id,
          platform: review.platform,
          author: review.author,
          authenticityScore: authenticity.authenticityScore,
          reasons: authenticity.flaggedReasons,
          content: review.content
        });
      }
    }
  }
  return flagged.slice(0, 10);
};

export const buildRecommendation = (platformData, authenticityResults, sentimentResults, request, platformConfig) => {
  const platformComparisons = buildPlatformComparisons(platformData, authenticityResults, sentimentResults);
  const highlights = buildUnifiedHighlights(platformComparisons);
  const differentialInsights = buildDifferentialInsights(platformComparisons);
  const recommendedPlatforms = chooseRecommendedPlatforms(platformComparisons, platformConfig, request.preferences);
  const flaggedReviews = collectFlaggedReviews(platformData, authenticityResults);

  return {
    product: {
      id: request.productId,
      name: request.productName || '',
      query: request.searchQuery || ''
    },
    generatedAt: new Date().toISOString(),
    preferences: request.preferences || {},
    highlights,
    differentialInsights,
    platformComparisons,
    aspectHighlights: platformComparisons.flatMap((platform) =>
      platform.sentiment.aspectHighlights.map((aspect) => ({
        platform: platform.platform,
        ...aspect
      }))
    ),
    recommendedPlatforms,
    flaggedReviews
  };
};
