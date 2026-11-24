const test = require('node:test');
const assert = require('node:assert/strict');

const { evaluateRisk, WEIGHTS } = require('../src/engine/risk-engine');

test('no risk factors returns LOW and PROCEED', () => {
  const result = evaluateRisk();

  assert.equal(result.score, 0);
  assert.equal(result.level, 'LOW');
  assert.equal(result.action, 'PROCEED');
  assert.equal(result.factors.length, 0);
});

test('40 points returns MODERATE', () => {
  const result = evaluateRisk({ decisionConflict: true });

  assert.equal(result.score, 40);
  assert.equal(result.level, 'MODERATE');
  assert.equal(result.action, 'REVIEW_RECOMMENDED');
});

test('60 points returns HIGH', () => {
  const result = evaluateRisk({
    decisionConflict: true,
    missingAcceptanceCriteria: true,
  });

  assert.equal(result.score, 60);
  assert.equal(result.level, 'HIGH');
  assert.equal(result.action, 'REQUIRE_HUMAN_APPROVAL');
});

test('75 points returns CRITICAL', () => {
  const result = evaluateRisk({
    decisionConflict: true,
    missingAcceptanceCriteria: true,
    insufficientEvidence: true,
  });

  assert.equal(result.score, 75);
  assert.equal(result.level, 'CRITICAL');
  assert.equal(result.action, 'BLOCK_PENDING_HUMAN_REVIEW');
});

test('score is capped at 100', () => {
  const result = evaluateRisk({
    decisionConflict: true,
    requirementViolation: true,
    missingAcceptanceCriteria: true,
    insufficientEvidence: true,
  });

  assert.equal(result.score, 100);
  assert.equal(result.level, 'CRITICAL');
  assert.equal(result.factors.length, 4);
});

test('each risk factor uses its configured weight', () => {
  assert.deepEqual(WEIGHTS, {
    decisionConflict: 40,
    requirementViolation: 25,
    missingAcceptanceCriteria: 20,
    insufficientEvidence: 15,
  });
});
