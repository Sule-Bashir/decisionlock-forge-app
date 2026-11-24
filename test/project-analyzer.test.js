const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const checkerSource = fs.readFileSync(
  'src/engine/decision-checker.js',
  'utf8'
).replace(
  'export function analyzeApprovedDecisions',
  'function analyzeApprovedDecisions'
) + '\nmodule.exports = { analyzeApprovedDecisions };';

const checkerSandbox = { module: { exports: {} } };
vm.runInNewContext(checkerSource, checkerSandbox);

const analyzerSource = fs.readFileSync(
  'src/engine/project-analyzer.js',
  'utf8'
)
.replace(
  "import { analyzeApprovedDecisions } from './decision-checker';",
  'const { analyzeApprovedDecisions } = require("./decision-checker");'
)
.replace(
  'export function analyzeProjectIssues',
  'function analyzeProjectIssues'
) + '\nmodule.exports = { analyzeProjectIssues };';

const analyzerSandbox = {
  module: { exports: {} },
  require: () => checkerSandbox.module.exports,
};

vm.runInNewContext(analyzerSource, analyzerSandbox);

const { analyzeProjectIssues } = analyzerSandbox.module.exports;

const decision = {
  id: 'decision-1',
  title: 'Database requirements',
  status: 'APPROVED',
  requirements: [
    'Must support database transactions',
    'Must provide reliable data persistence',
  ],
};

test('project analysis aggregates conflicts and unverified requirements', () => {
  const result = analyzeProjectIssues([
    {
      key: 'BAS-1',
      fields: {
        summary: 'Database implementation',
        description: 'The service does not support database transactions.',
      },
    },
  ], [decision]);

  assert.equal(result.scannedIssueCount, 1);
  assert.equal(result.approvedDecisionCount, 1);
  assert.equal(result.conflictCount, 1);
  assert.equal(result.unverifiedCount, 1);
  assert.equal(result.conflictIssueCount, 1);
  assert.equal(result.unverifiedIssueCount, 1);
  assert.equal(result.findings.length, 1);
  assert.equal(result.findings[0].key, 'BAS-1');
});

test('issues with satisfied requirements are counted without findings', () => {
  const result = analyzeProjectIssues([
    {
      key: 'BAS-2',
      fields: {
        summary: 'Database transaction support',
        description: 'The service supports database transactions. It provides reliable data persistence.',
      },
    },
  ], [decision]);

  assert.equal(result.satisfiedCount, 2);
  assert.equal(result.satisfiedIssueCount, 1);
  assert.equal(result.findings.length, 0);
});

test('retired decisions do not create project findings', () => {
  const retired = { ...decision, status: 'RETIRED' };

  const result = analyzeProjectIssues([
    {
      key: 'BAS-3',
      fields: {
        summary: 'Database implementation',
        description: 'The service does not support database transactions.',
      },
    },
  ], [retired]);

  assert.equal(result.approvedDecisionCount, 0);
  assert.equal(result.conflictCount, 0);
  assert.equal(result.findings.length, 0);
});

test('empty projects return zero counts', () => {
  const result = analyzeProjectIssues([], [decision]);

  assert.equal(result.scannedIssueCount, 0);
  assert.equal(result.approvedDecisionCount, 1);
  assert.equal(result.conflictCount, 0);
  assert.deepEqual(Array.from(result.findings), []);
});
