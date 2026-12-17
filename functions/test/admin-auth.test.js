'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { configuredAdminUid, isConfiguredAdmin } = require('../admin-auth');

test('admin access fails closed when ADMIN_UID is missing', () => {
  assert.equal(configuredAdminUid({}), '');
  assert.equal(isConfiguredAdmin('any-user', {}), false);
});

test('only the configured UID is treated as admin', () => {
  const env = { ADMIN_UID: 'admin-uid-123' };
  assert.equal(isConfiguredAdmin('admin-uid-123', env), true);
  assert.equal(isConfiguredAdmin('staff-uid-456', env), false);
  assert.equal(isConfiguredAdmin('', env), false);
  assert.equal(isConfiguredAdmin(null, env), false);
});

test('whitespace around configured UID is normalized', () => {
  assert.equal(configuredAdminUid({ ADMIN_UID: '  admin-uid-123  ' }), 'admin-uid-123');
  assert.equal(isConfiguredAdmin('admin-uid-123', { ADMIN_UID: '  admin-uid-123  ' }), true);
});
