const suspiciousPhrases = [
  '良心推荐',
  '强烈推荐',
  '不买就亏',
  '五星好评',
  '店家态度很好',
  '回购',
  '宝贝'
];

const repetitionRegex = /(.)\1{3,}/u;
const urlRegex = /(https?:\/\/|www\.)/i;
const emojiRegex = /[\p{Emoji}]/u;

const countOccurrences = (text, substring) => {
  let count = 0;
  let position = text.indexOf(substring);
  while (position !== -1) {
    count += 1;
    position = text.indexOf(substring, position + substring.length);
  }
  return count;
};

const computeLengthScore = (text) => {
  const length = text.trim().length;
  if (length === 0) return { score: 0, reason: '内容为空' };
  if (length < 10) return { score: 0.1, reason: '评论过短' };
  if (length < 30) return { score: 0.3, reason: '评论内容较短' };
  if (length > 500) return { score: 0.6, reason: '评论内容异常冗长' };
  return { score: 0.9 };
};

const detectSuspiciousPatterns = (text) => {
  const lowered = text.toLowerCase();
  const issues = [];

  for (const phrase of suspiciousPhrases) {
    if (countOccurrences(lowered, phrase.toLowerCase()) >= 2) {
      issues.push(`重复营销词: ${phrase}`);
    }
  }

  if (repetitionRegex.test(text)) {
    issues.push('存在重复字符');
  }

  if (emojiRegex.test(text) && countOccurrences(text, '!') + countOccurrences(text, '~') >= 3) {
    issues.push('大量表情和标点');
  }

  if (urlRegex.test(text)) {
    issues.push('包含外链');
  }

  return issues;
};

const computeHelpfulnessScore = (review) => {
  if (!review.helpfulVotes || review.helpfulVotes <= 0) {
    return 0.4;
  }
  if (review.helpfulVotes > 50) {
    return 1;
  }
  if (review.helpfulVotes > 10) {
    return 0.8;
  }
  return 0.6;
};

export const evaluateReviewAuthenticity = (review) => {
  const details = [];
  const { score: lengthScore, reason: lengthIssue } = computeLengthScore(review.content || '');
  if (lengthIssue) {
    details.push(lengthIssue);
  }

  const suspicious = detectSuspiciousPatterns(review.content || '');
  const verifiedBoost = review.purchaseVerified ? 0.2 : -0.1;
  const helpfulnessScore = computeHelpfulnessScore(review);
  const ratingDeviation = Math.abs(review.rating - 3);
  const deviationPenalty =
    ratingDeviation > 1.5 &&
    (!review.purchaseVerified || lengthScore < 0.3 || suspicious.length > 0)
      ? -0.2
      : 0;

  if (!review.purchaseVerified) {
    details.push('未标记为官方验证购买');
  }

  if (suspicious.length > 0) {
    details.push(...suspicious);
  }

  const rawScore = 0.4 * lengthScore + 0.3 * helpfulnessScore + verifiedBoost + deviationPenalty;
  const normalizedScore = Math.max(0, Math.min(1, rawScore));

  return {
    reviewId: review.id,
    platform: review.platform,
    authenticityScore: Number(normalizedScore.toFixed(2)),
    flaggedReasons: details
  };
};

export const evaluateAuthenticityBatch = (reviews) => reviews.map((review) => evaluateReviewAuthenticity(review));
