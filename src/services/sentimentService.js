const positiveWords = ['满意', '喜欢', '安静', '值得', '推荐', '舒适', '靠谱', '专业', '友好', '贴心', '稳定'];
const negativeWords = ['差', '失望', '吵', '退货', '问题', '失败', '糟糕', '麻烦', '慢', '坏', '划痕'];

const aspectKeywords = {
  performance: ['制冷', '制热', '温度', '风力', '功率'],
  noise: ['噪音', '声音', '分贝', '吵'],
  energy: ['耗电', '电费', '能效', '省电'],
  service: ['售后', '客服', '安装', '维修', '师傅'],
  logistics: ['物流', '配送', '快递', '发货'],
  quality: ['做工', '质量', '材质', '外观'],
  price: ['价格', '优惠', '活动', '性价比']
};

const sentimentLabel = (score) => {
  if (score > 0.2) return 'positive';
  if (score < -0.2) return 'negative';
  return 'neutral';
};

const scoreText = (text) => {
  const normalized = text.toLowerCase();
  let score = 0;
  for (const word of positiveWords) {
    if (normalized.includes(word)) {
      score += 1;
    }
  }
  for (const word of negativeWords) {
    if (normalized.includes(word)) {
      score -= 1;
    }
  }
  return score;
};

const splitSentences = (text) =>
  text
    .split(/[。！？!?.]/)
    .map((sentence) => sentence.trim())
    .filter(Boolean);

const analyzeAspects = (text) => {
  const sentences = splitSentences(text);
  const aspectInsights = {};

  for (const sentence of sentences) {
    const score = scoreText(sentence);
    for (const [aspect, keywords] of Object.entries(aspectKeywords)) {
      if (keywords.some((keyword) => sentence.includes(keyword))) {
        if (!aspectInsights[aspect]) {
          aspectInsights[aspect] = {
            mentions: 0,
            score: 0,
            examples: []
          };
        }
        aspectInsights[aspect].mentions += 1;
        aspectInsights[aspect].score += score;
        if (aspectInsights[aspect].examples.length < 3) {
          aspectInsights[aspect].examples.push(sentence);
        }
      }
    }
  }

  return Object.entries(aspectInsights).map(([aspect, insight]) => ({
    aspect,
    averageScore: Number((insight.score / insight.mentions || 0).toFixed(2)),
    sentiment: sentimentLabel(insight.score / insight.mentions || 0),
    mentions: insight.mentions,
    examples: insight.examples
  }));
};

export const analyzeReviewSentiment = (review) => {
  const content = review.content || '';
  const score = scoreText(content);
  const label = sentimentLabel(score);

  return {
    reviewId: review.id,
    platform: review.platform,
    sentimentScore: Number((score / 5).toFixed(2)),
    sentimentLabel: label,
    aspects: analyzeAspects(content)
  };
};

export const analyzeSentimentBatch = (reviews) => reviews.map((review) => analyzeReviewSentiment(review));

export const mergeAspectInsights = (analyses) => {
  const accumulator = new Map();

  for (const analysis of analyses) {
    for (const aspect of analysis.aspects) {
      if (!accumulator.has(aspect.aspect)) {
        accumulator.set(aspect.aspect, {
          aspect: aspect.aspect,
          totalMentions: 0,
          totalScore: 0,
          examples: new Set()
        });
      }
      const entry = accumulator.get(aspect.aspect);
      entry.totalMentions += aspect.mentions;
      entry.totalScore += aspect.averageScore * aspect.mentions;
      aspect.examples.forEach((example) => entry.examples.add(example));
    }
  }

  return Array.from(accumulator.values()).map((entry) => ({
    aspect: entry.aspect,
    mentions: entry.totalMentions,
    averageScore: entry.totalMentions ? Number((entry.totalScore / entry.totalMentions).toFixed(2)) : 0,
    sentiment: sentimentLabel(entry.totalMentions ? entry.totalScore / entry.totalMentions : 0),
    examples: Array.from(entry.examples).slice(0, 5)
  }));
};
