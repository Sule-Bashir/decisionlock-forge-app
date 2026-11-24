import {
  createDecision,
  listDecisions,
  approveDecision,
  retireDecision,
} from './decisions/registry';

import Resolver from '@forge/resolver';
import api, { route } from '@forge/api';
import { evaluateRisk } from './engine/risk-engine';
import { analyzeApprovedDecisions } from './engine/decision-checker';

const resolver = new Resolver();

async function verifyProjectAdmin(req) {
  const issueKey = req.context.extension.issue.key;

  const issueResponse = await api.asUser().requestJira(
    route`/rest/api/3/issue/${issueKey}?fields=project`
  );

  if (!issueResponse.ok) {
    throw new Error('Unable to verify the Jira project.');
  }

  const issue = await issueResponse.json();
  const projectKey = issue.fields?.project?.key;

  if (!projectKey) {
    throw new Error('Unable to identify the Jira project.');
  }

  const permissionResponse = await api.asUser().requestJira(
    route`/rest/api/3/mypermissions?projectKey=${projectKey}&permissions=ADMINISTER_PROJECTS`
  );

  if (!permissionResponse.ok) {
    throw new Error('Unable to verify project administrator permissions.');
  }

  const permissionData = await permissionResponse.json();
  const isProjectAdmin =
    permissionData.permissions?.ADMINISTER_PROJECTS?.havePermission === true;

  if (!isProjectAdmin) {
    throw new Error('Only project administrators can manage approved decisions.');
  }

  const userResponse = await api.asUser().requestJira(
    route`/rest/api/3/myself`
  );

  if (!userResponse.ok) {
    throw new Error('Unable to identify the current Jira user.');
  }

  const user = await userResponse.json();

  return user.displayName
    ? `${user.displayName} (${user.accountId || 'Jira user'})`
    : user.accountId || 'Unknown Jira user';
}

resolver.define('analyzeIssue', async (req) => {
  const issueKey = req.context.extension.issue.key;

  const response = await api.asUser().requestJira(
    route`/rest/api/3/issue/${issueKey}?fields=summary,description,issuetype,status,labels`
  );

  if (!response.ok) {
    throw new Error(`Unable to fetch Jira issue ${issueKey}: ${response.status}`);
  }

  const issue = await response.json();
  const fields = issue.fields || {};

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

  const description =
    typeof fields.description === 'string'
      ? fields.description
      : extractAdfText(fields.description).replace(/\s+/g, ' ').trim();

  const hasAcceptanceCriteria =
    /acceptance criteria|given .+ when .+ then/i.test(description);

  const hasSupportingEvidence =
    Boolean(description.trim()) && description.trim().length >= 80;


  const labels = fields.labels || [];

  const issueText = [
    fields.summary || '',
    description,
    labels.join(' '),
  ].join(' ');

  const decisions = await listDecisions();

  const decisionAnalysis = analyzeApprovedDecisions(
    decisions,
    issueText
  );

  const hasUnverifiedRequirements =
    decisionAnalysis.unverified.length > 0;

  const risk = evaluateRisk({
    decisionConflict: decisionAnalysis.hasConflict,
    requirementViolation: false,
    missingAcceptanceCriteria: !hasAcceptanceCriteria,
    insufficientEvidence: hasUnverifiedRequirements,
  });

  return {
    issueKey,
    summary: fields.summary || 'Untitled issue',
    issueType: fields.issuetype?.name || 'Unknown',
    status: fields.status?.name || 'Unknown',
    labels,
    risk,
    evidence: {
      acceptanceCriteriaFound: hasAcceptanceCriteria,
      supportingDescriptionFound: hasSupportingEvidence,
    },
    decisionAnalysis,
  };
});

resolver.define('createDecision', async (req) => {
  return createDecision(req.payload || {});
});

resolver.define('listDecisions', async () => {
  return listDecisions();
});

resolver.define('approveDecision', async (req) => {
  const decisionId = req.payload?.id;

  if (!decisionId) {
    throw new Error('Decision ID is required.');
  }

  const actor = await verifyProjectAdmin(req);

  return approveDecision(decisionId, actor);
});

resolver.define('retireDecision', async (req) => {
  const decisionId = req.payload?.id;

  if (!decisionId) {
    throw new Error('Decision ID is required.');
  }

  const actor = await verifyProjectAdmin(req);

  return retireDecision(decisionId, actor);
});

export const handler = resolver.getDefinitions();
