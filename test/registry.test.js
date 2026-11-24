const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const PREFIX = 'decisionlock:decision:';

function createRegistry() {
  const store = new Map();

  const kvs = {
    async set(key, value, options = {}) {
      if (options.keyPolicy === 'FAIL_IF_EXISTS' && store.has(key)) {
        throw new Error('Key already exists');
      }
      store.set(key, value);
    },

    async get(key) {
      return store.get(key) || null;
    },

    query() {
      let prefix = '';
      let pageSize = 100;
      let offset = 0;

      const builder = {
        where(field, condition) {
          prefix = condition.values[0];
          return builder;
        },
        limit(value) {
          pageSize = value;
          return builder;
        },
        cursor(value) {
          offset = Number(value);
          return builder;
        },
        async getMany() {
          const entries = [...store.entries()]
            .filter(([key]) => key.startsWith(prefix));

          const results = entries
            .slice(offset, offset + pageSize)
            .map(([key, value]) => ({ key, value }));

          const nextOffset = offset + results.length;

          return {
            results,
            nextCursor: nextOffset < entries.length
              ? String(nextOffset)
              : undefined,
          };
        },
      };

      return builder;
    },
  };

  const source = fs.readFileSync(
    'src/decisions/registry.js',
    'utf8'
  )
    .replace(
      "import { kvs, WhereConditions } from '@forge/kvs';",
      'const { kvs, WhereConditions } = require("@forge/kvs");'
    )
    .replace(/export async function/g, 'async function')
    + `
      module.exports = {
        createDecision,
        getDecision,
        listDecisions,
        approveDecision,
        retireDecision,
      };
    `;

  const sandbox = {
    module: { exports: {} },
    require: () => ({
      kvs,
      WhereConditions: {
        beginsWith: value => ({
          condition: 'BEGINS_WITH',
          values: [value],
        }),
      },
    }),
  };

  vm.runInNewContext(source, sandbox);

  return sandbox.module.exports;
}

const validInput = {
  title: 'Database decision',
  rationale: 'The project requires reliable database transactions.',
  requirements: ['Must support database transactions'],
};

test('creation and listing require a project key', async () => {
  const registry = createRegistry();

  await assert.rejects(
    registry.createDecision(validInput),
    /verified Jira project key/
  );

  await assert.rejects(
    registry.listDecisions(),
    /verified Jira project key/
  );
});

test('decisions are isolated by project', async () => {
  const registry = createRegistry();

  const projectA = await registry.createDecision(
    validInput,
    'BAS'
  );

  const projectB = await registry.createDecision(
    validInput,
    'PAY'
  );

  const basDecisions = await registry.listDecisions('BAS');
  const payDecisions = await registry.listDecisions('PAY');

  assert.deepEqual(
    Array.from(basDecisions, item => item.id),
    [projectA.id]
  );

  assert.deepEqual(
    Array.from(payDecisions, item => item.id),
    [projectB.id]
  );
});

test('pagination retrieves more than 100 decisions', async () => {
  const registry = createRegistry();

  for (let i = 0; i < 105; i++) {
    await registry.createDecision(
      { ...validInput, title: `Decision ${i}` },
      'BAS'
    );
  }

  const decisions = await registry.listDecisions('BAS');

  assert.equal(decisions.length, 105);
});

test('approval and retirement preserve audit history', async () => {
  const registry = createRegistry();

  const created = await registry.createDecision(
    validInput,
    'BAS'
  );

  const approved = await registry.approveDecision(
    created.id,
    'Project Admin'
  );

  assert.equal(approved.status, 'APPROVED');
  assert.deepEqual(
    Array.from(approved.history, entry => entry.action),
    ['CREATED', 'APPROVED']
  );

  const retired = await registry.retireDecision(
    created.id,
    'Project Admin'
  );

  assert.equal(retired.status, 'RETIRED');
  assert.deepEqual(
    Array.from(retired.history, entry => entry.action),
    ['CREATED', 'APPROVED', 'RETIRED']
  );
});

test('retired decisions cannot be approved again', async () => {
  const registry = createRegistry();

  const created = await registry.createDecision(
    validInput,
    'BAS'
  );

  await registry.approveDecision(created.id, 'Admin');
  await registry.retireDecision(created.id, 'Admin');

  await assert.rejects(
    registry.approveDecision(created.id, 'Admin'),
    /retired decision cannot be approved/
  );
});

test('unapproved decisions cannot be retired', async () => {
  const registry = createRegistry();

  const created = await registry.createDecision(
    validInput,
    'BAS'
  );

  await assert.rejects(
    registry.retireDecision(created.id, 'Admin'),
    /Only approved decisions/
  );
});
