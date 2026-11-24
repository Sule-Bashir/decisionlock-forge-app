import { kvs, WhereConditions } from '@forge/kvs';

const PREFIX = 'decisionlock:decision:';
const PAGE_SIZE = 100;

function validateDecision(input = {}) {
  const title = String(input.title || '').trim();
  const rationale = String(input.rationale || '').trim();
  const requirements = Array.isArray(input.requirements)
    ? input.requirements.map(item => String(item).trim()).filter(Boolean)
    : [];

  if (!title) throw new Error('Decision title is required.');
  if (!rationale) throw new Error('Decision rationale is required.');
  if (title.length > 200) throw new Error('Decision title must be 200 characters or fewer.');
  if (rationale.length > 2000) throw new Error('Rationale must be 2000 characters or fewer.');
  if (requirements.length > 20) throw new Error('A decision can have at most 20 requirements.');

  if (requirements.some(item => item.length > 300)) {
    throw new Error('Each requirement must be 300 characters or fewer.');
  }

  return { title, rationale, requirements };
}

function requireProjectKey(projectKey) {
  const key = String(projectKey || '').trim();

  if (!key) {
    throw new Error('A verified Jira project key is required.');
  }

  return key;
}

function auditEntry(action, actor, timestamp) {
  return {
    action,
    actor: actor || 'Unknown user',
    timestamp,
  };
}

export async function createDecision(input = {}, projectKey) {
  const details = validateDecision(input);
  const verifiedProjectKey = requireProjectKey(projectKey);

  const now = new Date().toISOString();
  const id = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

  const decision = {
    id,
    ...details,
    projectKey: verifiedProjectKey,
    status: 'DRAFT',
    createdAt: now,
    updatedAt: now,
    history: [
      auditEntry('CREATED', 'System', now),
    ],
  };

  await kvs.set(`${PREFIX}${id}`, decision, {
    keyPolicy: 'FAIL_IF_EXISTS',
  });

  return decision;
}

export async function getDecision(id) {
  if (!id || typeof id !== 'string') {
    throw new Error('A valid decision ID is required.');
  }

  return (await kvs.get(`${PREFIX}${id}`)) || null;
}

export async function listDecisions(projectKey) {
  const verifiedProjectKey = requireProjectKey(projectKey);

  const decisions = [];
  let cursor;

  do {
    let query = kvs.query()
      .where('key', WhereConditions.beginsWith(PREFIX))
      .limit(PAGE_SIZE);

    if (cursor) {
      query = query.cursor(cursor);
    }

    const page = await query.getMany();

    for (const item of page.results || []) {
      const decision = item.value;

      if (
        decision &&
        decision.projectKey === verifiedProjectKey
      ) {
        decisions.push(decision);
      }
    }

    cursor = page.nextCursor;
  } while (cursor);

  return decisions.sort((a, b) =>
    String(b.updatedAt || '').localeCompare(String(a.updatedAt || ''))
  );
}

export async function approveDecision(id, actor = 'Unknown user') {
  const decision = await getDecision(id);

  if (!decision) throw new Error('Decision not found.');
  if (decision.status === 'RETIRED') {
    throw new Error('A retired decision cannot be approved.');
  }
  if (decision.status === 'APPROVED') {
    throw new Error('This decision is already approved.');
  }

  const now = new Date().toISOString();

  const updated = {
    ...decision,
    status: 'APPROVED',
    approvedAt: now,
    approvedBy: actor,
    updatedAt: now,
    history: [
      ...(decision.history || []),
      auditEntry('APPROVED', actor, now),
    ],
  };

  await kvs.set(`${PREFIX}${id}`, updated);
  return updated;
}

export async function retireDecision(id, actor = 'Unknown user') {
  const decision = await getDecision(id);

  if (!decision) throw new Error('Decision not found.');
  if (decision.status !== 'APPROVED') {
    throw new Error('Only approved decisions can be retired.');
  }

  const now = new Date().toISOString();

  const updated = {
    ...decision,
    status: 'RETIRED',
    retiredAt: now,
    retiredBy: actor,
    updatedAt: now,
    history: [
      ...(decision.history || []),
      auditEntry('RETIRED', actor, now),
    ],
  };

  await kvs.set(`${PREFIX}${id}`, updated);
  return updated;
}
