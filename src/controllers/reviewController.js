import { config, platformConfig } from '../config.js';
import { fetchReviews } from '../services/reviewFetcher.js';
import { evaluateAuthenticityBatch } from '../services/authenticityService.js';
import { analyzeSentimentBatch } from '../services/sentimentService.js';
import { buildRecommendation } from '../services/recommendationService.js';
import { supabaseClient } from '../integrations/supabaseClient.js';
import { langfuseClient } from '../integrations/langfuseClient.js';
import { logger } from '../utils/logger.js';

const validateRequest = (body) => {
  if (!body || typeof body !== 'object') {
    const error = new Error('请求体不能为空');
    error.statusCode = 400;
    throw error;
  }
  if (!body.productId) {
    const error = new Error('缺少产品ID');
    error.statusCode = 400;
    throw error;
  }
  if (!Array.isArray(body.platforms) || body.platforms.length === 0) {
    const error = new Error('请提供至少一个平台');
    error.statusCode = 400;
    throw error;
  }
  return body;
};

const buildPersistencePayload = (recommendation, authenticity, sentiment) => ({
  product_id: recommendation.product.id,
  product_name: recommendation.product.name,
  generated_at: recommendation.generatedAt,
  highlights: recommendation.highlights,
  differential_insights: recommendation.differentialInsights,
  platform_comparisons: recommendation.platformComparisons,
  aspect_highlights: recommendation.aspectHighlights,
  recommended_platforms: recommendation.recommendedPlatforms,
  flagged_reviews: recommendation.flaggedReviews,
  authenticity_results: authenticity,
  sentiment_results: sentiment
});

export const analyzeReviewsHandler = async (body) => {
  const request = validateRequest(body);
  const platformData = await fetchReviews(request.productId, request.platforms, {
    mockFallback: config.mockData.enabled
  });

  const flattenedReviews = platformData.flatMap((entry) => entry.reviews);
  const authenticity = evaluateAuthenticityBatch(flattenedReviews);
  const sentiment = analyzeSentimentBatch(flattenedReviews);
  const recommendation = buildRecommendation(platformData, authenticity, sentiment, request, platformConfig);

  supabaseClient
    .upsertSnapshot(buildPersistencePayload(recommendation, authenticity, sentiment))
    .then((result) => {
      if (result.error) {
        logger.error('Failed to persist snapshot', { error: result.error });
      }
    });

  langfuseClient
    .track('review_analysis_completed', {
      productId: request.productId,
      platformCount: request.platforms.length,
      generatedAt: recommendation.generatedAt,
      highlight: recommendation.highlights
    })
    .catch((error) => {
      logger.error('Langfuse tracking promise rejected', { message: error.message });
    });

  return {
    data: recommendation,
    meta: {
      reviewCount: flattenedReviews.length,
      platforms: request.platforms
    }
  };
};
