import { mergeAspectInsights } from './sentimentService.js';

const round = (value, precision = 2) => Number(value.toFixed(precision));

const computeAverageRating = (reviews) => {
  if (!reviews.length) return 0;
  const total = reviews.reduce((sum, review) => sum + (review.rating || 0), 0);
  return total / reviews.length;
};

const computeAuthenticitySummary = (platformReviews, authenticityResults) => {
  if (!platformReviews.length) {
    return { averageScore: 0, suspiciousCount: 0 };
  }
  const results = authenticityResults.filter((result) =>
    platformReviews.some((review) => review.id === result.reviewId)
  );
  if (results.length === 0) {
    return { averageScore: 0, suspiciousCount: 0 };
  }
  const average = results.reduce((sum, result) => sum + result.authenticityScore, 0) / results.length;
  const suspiciousCount = results.filter((result) => result.authenticityScore < 0.4).length;
  return { averageScore: round(average), suspiciousCount };
};

const computeSentimentSummary = (platformReviews, sentimentResults) => {
  const results = sentimentResults.filter((result) =>
    platformReviews.some((review) => review.id === result.reviewId)
  );
  if (results.length === 0) {
    return { averageScore: 0, sentimentBreakdown: { positive: 0, neutral: 0, negative: 0 } };
  }
  const sentimentBreakdown = results.reduce(
    (acc, result) => {
      acc[result.sentimentLabel] += 1;
      return acc;
    },
    { positive: 0, neutral: 0, negative: 0 }
  );

  const average = results.reduce((sum, result) => sum + result.sentimentScore, 0) / results.length;

  return {
    averageScore: round(average),
    sentimentBreakdown,
    aspectHighlights: mergeAspectInsights(results)
  };
};

export const buildPlatformComparisons = (platformData, authenticityResults, sentimentResults) => {
  return platformData.map((entry) => {
    const averageRating = computeAverageRating(entry.reviews);
    const authenticity = computeAuthenticitySummary(entry.reviews, authenticityResults);
    const sentiment = computeSentimentSummary(entry.reviews, sentimentResults);
    return {
      platform: entry.platform,
      totalReviews: entry.reviews.length,
      averageRating: round(averageRating),
      authenticity,
      sentiment
    };
  });
};

export const buildUnifiedHighlights = (platformComparisons) => {
  const combined = platformComparisons.reduce(
    (acc, platform) => {
      acc.totalReviews += platform.totalReviews;
      acc.totalRating += platform.averageRating * platform.totalReviews;
      acc.authenticityScores.push(platform.authenticity.averageScore);
      acc.sentimentScores.push(platform.sentiment.averageScore);
      return acc;
    },
    { totalReviews: 0, totalRating: 0, authenticityScores: [], sentimentScores: [] }
  );

  return {
    overallRating: combined.totalReviews ? round(combined.totalRating / combined.totalReviews) : 0,
    authenticityConfidence: combined.authenticityScores.length
      ? round(combined.authenticityScores.reduce((a, b) => a + b, 0) / combined.authenticityScores.length)
      : 0,
    sentimentBalance: combined.sentimentScores.length
      ? round(combined.sentimentScores.reduce((a, b) => a + b, 0) / combined.sentimentScores.length)
      : 0
  };
};

export const buildDifferentialInsights = (platformComparisons) => {
  if (platformComparisons.length < 2) {
    return [];
  }

  const insights = [];
  const sortedByRating = [...platformComparisons].sort((a, b) => b.averageRating - a.averageRating);
  const best = sortedByRating[0];
  const worst = sortedByRating[sortedByRating.length - 1];
  if (best && worst && best.platform !== worst.platform) {
    insights.push({
      type: 'rating_gap',
      description: `${best.platform} 平台评分最高，比 ${worst.platform} 高 ${round(best.averageRating - worst.averageRating, 1)} 分`
    });
  }

  const authenticitySorted = [...platformComparisons].sort(
    (a, b) => b.authenticity.averageScore - a.authenticity.averageScore
  );
  const authenticityLeader = authenticitySorted[0];
  if (authenticityLeader) {
    insights.push({
      type: 'trusted_platform',
      description: `${authenticityLeader.platform} 用户评论可信度最高，平均可信度 ${authenticityLeader.authenticity.averageScore}`
    });
  }

  return insights;
};
