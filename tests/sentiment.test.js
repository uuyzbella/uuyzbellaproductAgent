import test from 'node:test';
import assert from 'node:assert/strict';
import { analyzeReviewSentiment, mergeAspectInsights } from '../src/services/sentimentService.js';

const review = {
  id: 's1',
  platform: 'tmall',
  content: '制冷速度快但是噪音有点大，安装师傅专业，售后耐心解答问题。'
};

test('sentiment analysis extracts aspect insights', () => {
  const result = analyzeReviewSentiment(review);
  const aspects = result.aspects.map((aspect) => aspect.aspect);
  assert.ok(aspects.includes('performance'));
  assert.ok(aspects.includes('noise'));
  assert.ok(aspects.includes('service'));
});

test('mergeAspectInsights aggregates by aspect', () => {
  const analysis = [
    analyzeReviewSentiment(review),
    analyzeReviewSentiment({
      ...review,
      id: 's2',
      content: '噪音控制得不错，价格也合适，性价比高。'
    })
  ];
  const merged = mergeAspectInsights(analysis);
  const noise = merged.find((aspect) => aspect.aspect === 'noise');
  assert.ok(noise);
  assert.ok(noise.mentions >= 2);
});
