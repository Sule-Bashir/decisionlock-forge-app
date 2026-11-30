function normalize(value = '') {
  return String(value)
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function buildTargetPattern(target) {
  return target.split(/\s+/).map(word => {
    if (word.endsWith('ies')) {
      return escapeRegex(word.slice(0, -3)) + '(?:y|ies)';
    }
    if (/(ss|us|is)$/.test(word)) {
      return escapeRegex(word);
    }
    if (word.endsWith('s')) {
      return escapeRegex(word.slice(0, -1)) + 's?';
    }
    return escapeRegex(word) + 's?';
  }).join('\\s+');
}

function extractEvidence(issueText, target, status) {
  const sentences = String(issueText)
    .split(/(?<=[.!?])\s+|\n+/)
    .map(sentence => sentence.trim())
    .filter(Boolean);

  const targetRegex = new RegExp(
    `\\b${buildTargetPattern(target)}\\b`,
    'i'
  );

  const matchingSentences = sentences.filter(sentence =>
    targetRegex.test(normalize(sentence))
  );

  if (status === 'CONFLICT') {
    const negationRegex = /\b(?:does\s+not|do\s+not|did\s+not|doesn't|don't|didn't|not|never|avoid|avoids|without|instead\s+of|rather\s+than|replace|replacing|removed)\b/i;
    return matchingSentences.find(sentence =>
      negationRegex.test(normalize(sentence))
    ) || matchingSentences[0] || '';
  }

  return matchingSentences.find(sentence =>
    !/\b(?:does\s+not|do\s+not|did\s+not|doesn't|don't|didn't|not|never|avoid|avoids|without|instead\s+of|rather\s+than|replace|replacing|removed)\b/i.test(normalize(sentence))
  ) || matchingSentences[0] || '';
}

function extractTarget(requirement) {
  const match = requirement.trim().match(
    /^(?:.+?\s+)?must\s+(not\s+)?(use|support|include|provide|have|be|display)\s+(.+)$/i
  );

  if (!match) return null;

  return {
    requiresAbsence: Boolean(match[1]),
    target: normalize(match[3]),
  };
}

function checkRequirement(requirement, issueText, decision) {
  const parsed = extractTarget(requirement);
  const normalizedIssue = normalize(issueText);

  const base = {
    requirement,
    decisionTitle: decision.title,
    decisionId: decision.id,
  };

  if (!parsed || !parsed.target) {
    return {
      ...base,
      evidenceText: '',
      status: 'UNVERIFIED',
      explanation: 'This requirement needs a more specific rule before it can be checked automatically.',
    };
  }

  const target = buildTargetPattern(parsed.target);

  const targetRegex = new RegExp(`\\b${target}\\b`, 'i');
  const targetPresent = targetRegex.test(normalizedIssue);
  if (!targetPresent) {
    return {
      ...base,
      evidenceText: '',
      status: 'UNVERIFIED',
      explanation: `The issue does not provide explicit evidence about "${parsed.target}".`,
    };
  }

  const negationBeforeTarget = new RegExp(
    `\\b(?:does\\s+not|do\\s+not|did\\s+not|doesn't|don't|didn't|not|never|avoid|avoids|without|instead\\s+of|rather\\s+than|replace|replacing|removed)\\s+(?:(?:currently|using|use|support|include|provide|have|display)\\s+)*(?:(?:the|a|an)\\s+)*(?:[a-z0-9-]+\\s+){0,2}${target}\\b`,
    'i'
  );

  const negationAfterTarget = new RegExp(
    `\\b${target}\\s+(?:is\\s+)?(?:not\\s+used|not\\s+supported|not\\s+included|not\\s+provided|prohibited|forbidden|excluded)\\b`,
    'i'
  );

  const explicitlyNegated =
    negationBeforeTarget.test(normalizedIssue) ||
    negationAfterTarget.test(normalizedIssue);

  let status;
  let explanation;

  if (parsed.requiresAbsence) {
    if (explicitlyNegated) {
      status = 'SATISFIED';
      explanation = `The issue explicitly excludes "${parsed.target}", as required.`;
    } else {
      status = 'CONFLICT';
      explanation = `The issue references "${parsed.target}", which this approved decision prohibits.`;
    }
  } else if (explicitlyNegated) {
    status = 'CONFLICT';
    explanation = `The issue explicitly contradicts the requirement to use or support "${parsed.target}".`;
  } else {
    status = 'SATISFIED';
    explanation = `The issue explicitly references "${parsed.target}" without an identified negation.`;
  }

  const evidenceText = extractEvidence(
    issueText,
    parsed.target,
    status
  );

  return {
    ...base,
    evidenceText,
    status,
    explanation,
  };
}

export function analyzeApprovedDecisions(decisions = [], issueText = '') {
  const approved = decisions.filter(
    decision => decision.status === 'APPROVED'
  );

  const results = approved.flatMap(decision =>
    (decision.requirements || []).map(requirement =>
      checkRequirement(requirement, issueText, decision)
    )
  );

  const conflicts = results.filter(
    result => result.status === 'CONFLICT'
  );

  const unverified = results.filter(
    result => result.status === 'UNVERIFIED'
  );

  const satisfied = results.filter(
    result => result.status === 'SATISFIED'
  );

  return {
    checkedDecisionCount: approved.length,
    totalRequirements: results.length,
    conflictCount: conflicts.length,
    unverifiedCount: unverified.length,
    satisfiedCount: satisfied.length,
    hasConflict: conflicts.length > 0,
    results,
  };
}
