import api, { route } from '@forge/api';
import { listDecisions } from './decisions/registry';
import { evaluateRisk } from './engine/risk-engine';
import { analyzeApprovedDecisions } from './engine/decision-checker';
import { hasAcceptanceCriteria } from './engine/acceptance-criteria';

function extractAdfText(node) {
  if (!node) return '';
  if (typeof node === 'string') return node;

  if (Array.isArray(node)) {
    return node.map(extractAdfText).filter(Boolean).join(' ');
  }

  if (typeof node === 'object') {
    if (node.type === 'text') return node.text || '';
    return extractAdfText(node.content || []);
  }

  return '';
}

export async function analyzeIssueForRovo(payload = {}, context = {}) {
  const issueKey =
    payload.issueKey ||
    payload.context?.jira?.issueKey ||
    context.jira?.issueKey;

  if (
    typeof issueKey !== 'string' ||
    !/^[A-Z][A-Z0-9_]*-\d+$/i.test(issueKey)
  ) {
    throw new Error(
      'A valid Jira issue key is required. Open a Jira issue or provide a key such as BAS-3.'
    );
  }

  const response = await api.asUser().requestJira(
    route`/rest/api/3/issue/${issueKey}?fields=summary,description,issuetype,status,labels,project`
  );

  if (!response.ok) {
    throw new Error(
      `Unable to fetch Jira issue ${issueKey}: ${response.status}`
    );
  }

  const issue = await response.json();
  const fields = issue.fields || {};
  const projectKey = fields.project?.key;

  if (!projectKey) {
    throw new Error('Unable to verify the Jira project for this issue.');
  }

  const description =
    typeof fields.description === 'string'
      ? fields.description
      : extractAdfText(fields.description).replace(/\s+/g, ' ').trim();

  const acceptanceCriteriaFound = hasAcceptanceCriteria(description);

  const hasSupportingEvidence =
    Boolean(description.trim()) && description.trim().length >= 80;

  const labels = fields.labels || [];

  const issueText = [
    fields.summary || '',
    description,
    labels.join(' '),
  ].join(' ');

  const decisions = await listDecisions(projectKey);

  const decisionAnalysis = analyzeApprovedDecisions(
    decisions,
    issueText
  );

  const risk = evaluateRisk({
    decisionConflict: decisionAnalysis.hasConflict,
    requirementViolation: false,
    missingAcceptanceCriteria: !acceptanceCriteriaFound,
    insufficientEvidence: decisionAnalysis.unverifiedCount > 0,
  });

  return {
    issueKey,
    projectKey,
    summary: fields.summary || 'Untitled issue',
    issueType: fields.issuetype?.name || 'Unknown',
    status: fields.status?.name || 'Unknown',
    risk,
    evidence: {
      acceptanceCriteriaFound,
      supportingDescriptionFound: hasSupportingEvidence,
    },
    decisionAnalysis,
  };
}
