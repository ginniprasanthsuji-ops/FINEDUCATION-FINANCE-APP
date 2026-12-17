'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { configuredAdminUid, isConfiguredAdmin, roleOf, canAccessAssignedRecord } = require('../admin-auth');

test('admin access fails closed when ADMIN_UID is missing', () => {
  assert.equal(configuredAdminUid({}), '');
  assert.equal(isConfiguredAdmin('any-user', {}), false);
});

test('only the configured UID is treated as admin', () => {
  const env = { ADMIN_UID: 'admin-uid-123' };
  assert.equal(isConfiguredAdmin('admin-uid-123', env), true);
  assert.equal(isConfiguredAdmin('staff-uid-456', env), false);
});

test('trusted custom claims distinguish Admin, Staff, RM and Customer', () => {
  assert.equal(roleOf({uid:'a1',role:'admin'},{}), 'admin');
  assert.equal(roleOf({uid:'s1',role:'staff'},{}), 'staff');
  assert.equal(roleOf({uid:'r1',role:'rm'},{}), 'rm');
  assert.equal(roleOf({uid:'c1'},{}), 'customer');
  assert.equal(roleOf(null,{}), 'anonymous');
});

test('Staff and RM access only records assigned to their UID', () => {
  assert.equal(canAccessAssignedRecord({uid:'s1',role:'staff'},{assignedTo:'s1'}), true);
  assert.equal(canAccessAssignedRecord({uid:'s1',role:'staff'},{assignedTo:'s2'}), false);
  assert.equal(canAccessAssignedRecord({uid:'r1',role:'rm'},{assignedTo:'r1'}), true);
  assert.equal(canAccessAssignedRecord({uid:'c1'},{assignedTo:'c1'}), false);
});

test('Admin can access any assignment', () => {
  assert.equal(canAccessAssignedRecord({uid:'a1',role:'admin'},{assignedTo:'s1'}), true);
});
