import { analyzeApprovedDecisions } from './decision-checker';

export function analyzeProjectIssues(issues = [], decisions = []) {
  const approvedDecisionCount = decisions.filter(
    decision => decision.status === 'APPROVED'
  ).length;

  let conflictCount = 0;
  let unverifiedCount = 0;
  let satisfiedCount = 0;
  let conflictIssueCount = 0;
  let unverifiedIssueCount = 0;
  let satisfiedIssueCount = 0;

  const findings = [];

  for (const issue of issues) {
    const fields = issue.fields || {};
    const description = fields.description || '';
    const labels = Array.isArray(fields.labels) ? fields.labels : [];

    const issueText = [
      fields.summary || '',
      typeof description === 'string' ? description : '',
      labels.join(' '),
    ].join(' ');

    const analysis = analyzeApprovedDecisions(decisions, issueText);

    conflictCount += analysis.conflictCount;
    unverifiedCount += analysis.unverifiedCount;
    satisfiedCount += analysis.satisfiedCount;

    if (analysis.conflictCount > 0) conflictIssueCount++;
    if (analysis.unverifiedCount > 0) unverifiedIssueCount++;
    if (analysis.satisfiedCount > 0) satisfiedIssueCount++;

    if (analysis.conflictCount > 0 || analysis.unverifiedCount > 0) {
      findings.push({
        key: issue.key || 'Unknown',
        summary: fields.summary || 'Untitled issue',
        status: fields.status?.name || 'Unknown',
        issueType: fields.issuetype?.name || 'Unknown',
        conflictCount: analysis.conflictCount,
        unverifiedCount: analysis.unverifiedCount,
        satisfiedCount: analysis.satisfiedCount,
        results: analysis.results.filter(
          result => result.status === 'CONFLICT' ||
            result.status === 'UNVERIFIED'
        ),
      });
    }
  }

  return {
    scannedIssueCount: issues.length,
    approvedDecisionCount,
    conflictIssueCount,
    unverifiedIssueCount,
    satisfiedIssueCount,
    conflictCount,
    unverifiedCount,
    satisfiedCount,
    findings,
  };
}
