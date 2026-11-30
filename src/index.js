import {
  createDecision,
  listDecisions,
  getDecision,
  approveDecision,
  retireDecision,
} from './decisions/registry';

import Resolver from '@forge/resolver';
import api, { route } from '@forge/api';
import { evaluateRisk } from './engine/risk-engine';
import { analyzeApprovedDecisions } from './engine/decision-checker';
import { hasAcceptanceCriteria } from './engine/acceptance-criteria';
import { analyzeProjectIssues } from './engine/project-analyzer';

const resolver = new Resolver();

async function getCurrentProjectKey(req) {
  const issueKey = req.context?.extension?.issue?.key;

  if (!issueKey) {
    throw new Error('Open a Jira issue to identify its project.');
  }

  const response = await api.asUser().requestJira(
    route`/rest/api/3/issue/${issueKey}?fields=project`
  );

  if (!response.ok) {
    throw new Error('Unable to verify the Jira project.');
  }

  const issue = await response.json();
  const projectKey = issue.fields?.project?.key;

  if (!projectKey) {
    throw new Error('Unable to identify the Jira project.');
  }

  return projectKey;
}

async function verifyProjectAdmin(req) {
  const projectKey = await getCurrentProjectKey(req);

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

  const actor = user.displayName
    ? `${user.displayName} (${user.accountId || 'Jira user'})`
    : user.accountId || 'Unknown Jira user';

  return { projectKey, actor };
}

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

async function verifyDecisionProject(decisionId, projectKey) {
  const decision = await getDecision(decisionId);

  if (!decision) {
    throw new Error('Decision not found.');
  }

  if (!decision.projectKey) {
    throw new Error(
      'This legacy decision has no project association. It must be explicitly migrated before it can be managed.'
    );
  }

  if (decision.projectKey !== projectKey) {
    throw new Error('This decision belongs to a different Jira project.');
  }

  return decision;
}

resolver.define('analyzeIssue', async (req) => {
  const issueKey = req.context?.extension?.issue?.key;

  if (!issueKey) {
    throw new Error('Open a Jira issue before running analysis.');
  }

  const response = await api.asUser().requestJira(
    route`/rest/api/3/issue/${issueKey}?fields=summary,description,issuetype,status,labels,project`
  );

  if (!response.ok) {
    throw new Error(`Unable to fetch Jira issue ${issueKey}: ${response.status}`);
  }

  const issue = await response.json();
  const fields = issue.fields || {};
  const projectKey = fields.project?.key;

  if (!projectKey) {
    throw new Error('Unable to identify the Jira project.');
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

  const hasUnverifiedRequirements =
    decisionAnalysis.unverifiedCount > 0;

  const risk = evaluateRisk({
    decisionConflict: decisionAnalysis.hasConflict,
    requirementViolation: false,
    missingAcceptanceCriteria: !acceptanceCriteriaFound,
    insufficientEvidence: hasUnverifiedRequirements,
  });

  return {
    issueKey,
    projectKey,
    summary: fields.summary || 'Untitled issue',
    issueType: fields.issuetype?.name || 'Unknown',
    status: fields.status?.name || 'Unknown',
    labels,
    risk,
    evidence: {
      acceptanceCriteriaFound,
      supportingDescriptionFound: hasSupportingEvidence,
    },
    decisionAnalysis,
  };
});

resolver.define('analyzeProject', async (req) => {
  const projectKey = await getCurrentProjectKey(req);
  const decisions = await listDecisions(projectKey);

  const MAX_ISSUES = 200;
  const PAGE_SIZE = 50;
  const issues = [];
  let nextPageToken = null;

  do {
    const remaining = MAX_ISSUES - issues.length;
    const body = {
      jql: `project = "${projectKey}" ORDER BY key ASC`,
      fields: ['summary', 'description', 'issuetype', 'status', 'labels'],
      maxResults: Math.min(PAGE_SIZE, remaining),
    };

    if (nextPageToken) {
      body.nextPageToken = nextPageToken;
    }

    const response = await api.asUser().requestJira(
      route`/rest/api/3/search/jql`,
      {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
      }
    );

    if (!response.ok) {
      throw new Error(
        `Jira project search failed: ${response.status}`
      );
    }

    const page = await response.json();
    const pageIssues = Array.isArray(page.issues) ? page.issues : [];

    issues.push(...pageIssues.slice(0, remaining));

    nextPageToken = page.nextPageToken || null;

    if (!nextPageToken || issues.length >= MAX_ISSUES) {
      break;
    }
  } while (issues.length < MAX_ISSUES);

  const truncated = issues.length >= MAX_ISSUES && Boolean(nextPageToken);

  const normalizedIssues = issues.map(issue => ({
    ...issue,
    fields: {
      ...(issue.fields || {}),
      description: extractAdfText(issue.fields?.description)
        .replace(/\s+/g, ' ')
        .trim(),
    },
  }));

  const analysis = analyzeProjectIssues(normalizedIssues, decisions);

  return {
    projectKey,
    ...analysis,
    truncated,
    isComplete: !truncated,
    scanLimit: MAX_ISSUES,
  };
});

resolver.define('createDecision', async (req) => {
  const projectKey = await getCurrentProjectKey(req);

  return createDecision(
    req.payload || {},
    projectKey
  );
});

resolver.define('listDecisions', async (req) => {
  const projectKey = await getCurrentProjectKey(req);

  return listDecisions(projectKey);
});

resolver.define('approveDecision', async (req) => {
  const decisionId = req.payload?.id;

  if (!decisionId) {
    throw new Error('Decision ID is required.');
  }

  const { projectKey, actor } = await verifyProjectAdmin(req);

  await verifyDecisionProject(decisionId, projectKey);

  return approveDecision(decisionId, actor);
});

resolver.define('retireDecision', async (req) => {
  const decisionId = req.payload?.id;

  if (!decisionId) {
    throw new Error('Decision ID is required.');
  }

  const { projectKey, actor } = await verifyProjectAdmin(req);

  await verifyDecisionProject(decisionId, projectKey);

  return retireDecision(decisionId, actor);
});

export const handler = resolver.getDefinitions();
