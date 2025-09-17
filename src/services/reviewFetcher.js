import { platformConfig } from '../config.js';
import { logger } from '../utils/logger.js';

const MOCK_REVIEWS = [
  {
    author: '匿名用户',
    rating: 5,
    title: '性价比超高',
    content:
      '使用两周后才来评价，制冷很快，噪音也很小，比之前用的老款省电不少。',
    createdAt: '2024-05-18T13:00:00Z',
    purchaseVerified: true
  },
  {
    author: '产品经理A',
    rating: 4,
    title: '功能完善，售后到位',
    content:
      '下单第二天送达，安装师傅很专业。除了高档位噪音稍大，其它都满意。',
    createdAt: '2024-05-22T10:15:00Z',
    purchaseVerified: true
  },
  {
    author: '值友',
    rating: 2,
    title: '宣传和实际有差距',
    content: '收到的机器有划痕，联系售后换货花了很长时间，有点失望。',
    createdAt: '2024-06-02T09:24:00Z',
    purchaseVerified: false
  }
];

const pickPlatform = (platformKey) => {
  const config = platformConfig[platformKey];
  if (!config) {
    const error = new Error(`Unsupported platform: ${platformKey}`);
    error.statusCode = 400;
    throw error;
  }
  return { key: platformKey, ...config };
};

const normalizeReview = (review, platform) => ({
  id: review.id || `${platform.key}-${review.createdAt}-${review.author}`,
  platform: platform.key,
  platformName: platform.name,
  author: review.author || '匿名用户',
  rating: Number(review.rating) || 0,
  title: review.title || '',
  content: review.content || '',
  createdAt: review.createdAt || new Date().toISOString(),
  purchaseVerified: Boolean(review.purchaseVerified),
  helpfulVotes: Number(review.helpfulVotes) || 0,
  images: Array.isArray(review.images) ? review.images : []
});

const fetchFromApi = async (platform, productId) => {
  if (!platform.apiUrl) {
    return [];
  }

  try {
    const response = await fetch(`${platform.apiUrl}?productId=${encodeURIComponent(productId)}`);
    if (!response.ok) {
      logger.warn('Failed to fetch platform reviews', {
        platform: platform.key,
        status: response.status
      });
      return [];
    }
    const payload = await response.json();
    if (!payload || !Array.isArray(payload.reviews)) {
      return [];
    }
    return payload.reviews;
  } catch (error) {
    logger.error('Platform review fetcher error', {
      platform: platform.key,
      message: error.message
    });
    return [];
  }
};

const generateMockReviews = (platform) =>
  MOCK_REVIEWS.map((review, index) => ({
    ...review,
    id: `${platform.key}-mock-${index}`,
    platform: platform.key,
    platformName: platform.name
  }));

export const fetchPlatformReviews = async (productId, platformKey, { mockFallback } = { mockFallback: true }) => {
  const platform = pickPlatform(platformKey);
  const raw = await fetchFromApi(platform, productId);
  if (raw.length > 0) {
    return raw.map((review) => normalizeReview(review, platform));
  }
  if (mockFallback) {
    return generateMockReviews(platform);
  }
  return [];
};

export const fetchReviews = async (productId, platforms, { mockFallback = true } = {}) => {
  const uniquePlatforms = Array.from(new Set(platforms));
  const results = [];
  for (const platformKey of uniquePlatforms) {
    try {
      const reviews = await fetchPlatformReviews(productId, platformKey, { mockFallback });
      results.push({ platform: platformKey, reviews });
    } catch (error) {
      logger.error('Failed to fetch reviews for platform', {
        platform: platformKey,
        message: error.message
      });
      results.push({ platform: platformKey, reviews: [], error: error.message });
    }
  }
  return results;
};
