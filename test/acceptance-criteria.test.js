const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const source = fs.readFileSync(
  'src/engine/acceptance-criteria.js',
  'utf8'
);

const compatibleSource = source.replace(
  'export function hasAcceptanceCriteria',
  'function hasAcceptanceCriteria'
) + '\nmodule.exports = { hasAcceptanceCriteria };';

const sandbox = { module: { exports: {} } };
vm.runInNewContext(compatibleSource, sandbox);

const { hasAcceptanceCriteria } = sandbox.module.exports;

test('placeholder TBD is not accepted as criteria', () => {
  assert.equal(
    hasAcceptanceCriteria('Acceptance Criteria: TBD'),
    false
  );
});

test('empty acceptance criteria heading is not accepted', () => {
  assert.equal(
    hasAcceptanceCriteria('Acceptance Criteria:'),
    false
  );
});

test('a statement that criteria have not been agreed is not accepted', () => {
  assert.equal(
    hasAcceptanceCriteria('No acceptance criteria have been agreed yet.'),
    false
  );
});

test('substantive must-style criteria are accepted', () => {
  assert.equal(
    hasAcceptanceCriteria(
      'Acceptance Criteria: Each product search result must display the product name.'
    ),
    true
  );
});

test('complete Given When Then criteria are accepted', () => {
  assert.equal(
    hasAcceptanceCriteria(
      'Given a user searches, when results are returned, then each result displays a product name.'
    ),
    true
  );
});

test('a placeholder followed by a real criterion is accepted', () => {
  assert.equal(
    hasAcceptanceCriteria(
      'Acceptance Criteria: TBD. Each product search result must display the product price.'
    ),
    true
  );
});
