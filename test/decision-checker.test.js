const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const source = fs.readFileSync(
  'src/engine/decision-checker.js',
  'utf8'
);

const compatibleSource = source.replace(
  'export function analyzeApprovedDecisions',
  'function analyzeApprovedDecisions'
) + '\nmodule.exports = { analyzeApprovedDecisions };';

const sandbox = { module: { exports: {} } };
vm.runInNewContext(compatibleSource, sandbox);

const { analyzeApprovedDecisions } = sandbox.module.exports;

const approvedDecision = {
  id: 'decision-1',
  title: 'Database requirements',
  status: 'APPROVED',
  requirements: [
    'Must support database transactions',
  ],
};

test('explicit contradiction returns CONFLICT', () => {
  const result = analyzeApprovedDecisions(
    [approvedDecision],
    'The service does not support database transactions.'
  );

  assert.equal(result.conflictCount, 1);
  assert.equal(result.hasConflict, true);
  assert.equal(result.results[0].status, 'CONFLICT');
});

test('positive matching evidence returns SATISFIED', () => {
  const result = analyzeApprovedDecisions(
    [approvedDecision],
    'The service supports database transactions.'
  );

  assert.equal(result.satisfiedCount, 1);
  assert.equal(result.results[0].status, 'SATISFIED');
});

test('missing evidence returns UNVERIFIED', () => {
  const result = analyzeApprovedDecisions(
    [approvedDecision],
    'The service provides a web interface.'
  );

  assert.equal(result.unverifiedCount, 1);
  assert.equal(result.results[0].status, 'UNVERIFIED');
});

test('retired decisions are ignored', () => {
  const retired = {
    ...approvedDecision,
    status: 'RETIRED',
  };

  const result = analyzeApprovedDecisions(
    [retired],
    'The service does not support database transactions.'
  );

  assert.equal(result.checkedDecisionCount, 0);
  assert.equal(result.totalRequirements, 0);
  assert.equal(result.hasConflict, false);
});

test('unparseable requirements return UNVERIFIED', () => {
  const decision = {
    ...approvedDecision,
    requirements: ['Database performance should be reliable'],
  };

  const result = analyzeApprovedDecisions(
    [decision],
    'The database is reliable.'
  );

  assert.equal(result.unverifiedCount, 1);
  assert.equal(result.results[0].status, 'UNVERIFIED');
});

test('conflict result includes supporting evidence', () => {
  const result = analyzeApprovedDecisions(
    [approvedDecision],
    'The service does not support database transactions.'
  );

  assert.equal(
    result.results[0].evidenceText,
    'The service does not support database transactions.'
  );
});

test('display requirement with matching evidence returns SATISFIED', () => {
  const decision = {
    ...approvedDecision,
    requirements: ['Must display product names'],
  };

  const result = analyzeApprovedDecisions(
    [decision],
    'The search results display product names.'
  );

  assert.equal(result.satisfiedCount, 1);
  assert.equal(result.results[0].status, 'SATISFIED');
});

test('explicit failure to display required content returns CONFLICT', () => {
  const decision = {
    ...approvedDecision,
    requirements: ['Must display product names'],
  };

  const result = analyzeApprovedDecisions(
    [decision],
    'The search results do not display product names.'
  );

  assert.equal(result.conflictCount, 1);
  assert.equal(result.results[0].status, 'CONFLICT');
});

test('subject-first display requirements with matching evidence return SATISFIED', () => {
  const decision = {
    ...approvedDecision,
    requirements: [
      'Product search results must display product names.',
      'Product search results must display prices.',
    ],
  };

  const result = analyzeApprovedDecisions(
    [decision],
    'The search results display product names and prices.'
  );

  assert.equal(result.satisfiedCount, 2);
  assert.equal(result.unverifiedCount, 0);
});

test('subject-first display requirement with explicit contradiction returns CONFLICT', () => {
  const decision = {
    ...approvedDecision,
    requirements: [
      'Product search results must display product names.',
    ],
  };

  const result = analyzeApprovedDecisions(
    [decision],
    'The search results do not display product names.'
  );

  assert.equal(result.conflictCount, 1);
  assert.equal(result.results[0].status, 'CONFLICT');
});

test('subject-first display requirement without evidence returns UNVERIFIED', () => {
  const decision = {
    ...approvedDecision,
    requirements: [
      'Product search results must display product names.',
    ],
  };

  const result = analyzeApprovedDecisions(
    [decision],
    'Users can browse products after searching.'
  );

  assert.equal(result.unverifiedCount, 1);
  assert.equal(result.results[0].status, 'UNVERIFIED');
});

test('singular product name and price evidence satisfies plural requirements', () => {
  const decision = {
    ...approvedDecision,
    requirements: [
      'Product search results must display product names.',
      'Product search results must display prices.',
    ],
  };

  const result = analyzeApprovedDecisions(
    [decision],
    'Each product search result displays the product name.\n' +
    'Each product search result displays the product price.'
  );

  assert.equal(result.satisfiedCount, 2);
  assert.equal(result.unverifiedCount, 0);
  assert.equal(result.conflictCount, 0);
});

test('singular contradictory evidence returns CONFLICT for plural requirements', () => {
  const decision = {
    ...approvedDecision,
    requirements: [
      'Product search results must display product names.',
      'Product search results must display prices.',
    ],
  };

  const result = analyzeApprovedDecisions(
    [decision],
    'The search results do not display the product name.\n' +
    'The search results do not display the product price.'
  );

  assert.equal(result.conflictCount, 2);
  assert.equal(result.satisfiedCount, 0);
});

test('singular matching evidence is included in evidenceText', () => {
  const decision = {
    ...approvedDecision,
    requirements: ['Product search results must display product names.'],
  };

  const result = analyzeApprovedDecisions(
    [decision],
    'Each product search result displays the product name.'
  );

  assert.equal(result.results[0].evidenceText,
    'Each product search result displays the product name.');
});

test('conflict evidence selects the contradictory sentence, not earlier matching text', () => {
  const decision = {
    ...approvedDecision,
    requirements: [
      'Each product search result must display the product name.',
    ],
  };

  const result = analyzeApprovedDecisions(
    [decision],
    'Product search results must display the product name.\n' +
    'Product search results must not display the product name.'
  );

  assert.equal(result.results[0].status, 'CONFLICT');
  assert.equal(
    result.results[0].evidenceText,
    'Product search results must not display the product name.'
  );
});
