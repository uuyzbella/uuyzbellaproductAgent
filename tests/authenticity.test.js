import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateReviewAuthenticity } from '../src/services/authenticityService.js';

const baseReview = {
  id: 'r1',
  platform: 'jd',
  content: '制冷速度快，噪音控制得不错，安装师傅专业，整体体验非常满意。',
  rating: 5,
  purchaseVerified: true,
  helpfulVotes: 12
};

test('authenticity recognises high quality review', () => {
  const result = evaluateReviewAuthenticity(baseReview);
  assert.ok(result.authenticityScore > 0.5, 'score should be high for verified helpful review');
  assert.deepEqual(result.flaggedReasons, []);
});

test('authenticity flags suspicious short review', () => {
  const review = {
    ...baseReview,
    id: 'r2',
    content: '好评好评好评!!!!!',
    purchaseVerified: false,
    helpfulVotes: 0
  };
  const result = evaluateReviewAuthenticity(review);
  assert.ok(result.authenticityScore < 0.4, 'score should be low for suspicious review');
  assert.notEqual(result.flaggedReasons.length, 0, 'should contain reasons');
});
