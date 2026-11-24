const WEIGHTS = {
  decisionConflict: 40,
  requirementViolation: 25,
  missingAcceptanceCriteria: 20,
  insufficientEvidence: 15,
};

function evaluateRisk(input = {}) {
  const factors = [];

  if (input.decisionConflict) {
    factors.push({
      name: 'Approved decision conflict',
      points: WEIGHTS.decisionConflict,
    });
  }

  if (input.requirementViolation) {
    factors.push({
      name: 'Requirement violation',
      points: WEIGHTS.requirementViolation,
    });
  }

  if (input.missingAcceptanceCriteria) {
    factors.push({
      name: 'Missing acceptance criteria',
      points: WEIGHTS.missingAcceptanceCriteria,
    });
  }

  if (input.insufficientEvidence) {
    factors.push({
      name: 'Insufficient supporting evidence',
      points: WEIGHTS.insufficientEvidence,
    });
  }

  const score = Math.min(
    100,
    factors.reduce((total, factor) => total + factor.points, 0)
  );

  let level;
  let action;

  if (score >= 75) {
    level = 'CRITICAL';
    action = 'BLOCK_PENDING_HUMAN_REVIEW';
  } else if (score >= 50) {
    level = 'HIGH';
    action = 'REQUIRE_HUMAN_APPROVAL';
  } else if (score >= 25) {
    level = 'MODERATE';
    action = 'REVIEW_RECOMMENDED';
  } else {
    level = 'LOW';
    action = 'PROCEED';
  }

  return {
    score,
    level,
    action,
    factors,
  };
}

module.exports = {
  evaluateRisk,
  WEIGHTS,
};
