'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { formatTicketId } = require('../ticket-id');

test('formats the required annual customer ticket identifier', () => {
  assert.equal(formatTicketId(2026, 1), 'FE-2026-00001');
  assert.equal(formatTicketId(2026, 42), 'FE-2026-00042');
  assert.equal(formatTicketId(2026, 100000), 'FE-2026-100000');
});

test('rejects invalid ticket sequence and year', () => {
  assert.throws(() => formatTicketId(1999, 1), TypeError);
  assert.throws(() => formatTicketId(2026, 0), TypeError);
  assert.throws(() => formatTicketId(2026, 1.5), TypeError);
});
