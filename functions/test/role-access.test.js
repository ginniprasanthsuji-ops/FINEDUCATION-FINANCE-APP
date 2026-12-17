'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {configuredAdminUid,isConfiguredAdmin,roleOf,canAccessAssignedRecord}=require('../admin-auth');

test('Admin UID fails closed when missing',()=>{
 assert.equal(configuredAdminUid({}),'');
 assert.equal(isConfiguredAdmin('any-user',{}),false);
});
test('configured UID remains Admin',()=>{
 const env={ADMIN_UID:'admin-1'};
 assert.equal(isConfiguredAdmin('admin-1',env),true);
 assert.equal(roleOf({uid:'admin-1',role:'customer'},env),'admin');
});
test('Firebase custom claims distinguish staff, RM and customer',()=>{
 assert.equal(roleOf({uid:'s1',role:'staff'},{}),'staff');
 assert.equal(roleOf({uid:'r1',role:'rm'},{}),'rm');
 assert.equal(roleOf({uid:'c1'},{}),'customer');
});
test('Staff and RM are limited to assigned records',()=>{
 assert.equal(canAccessAssignedRecord({uid:'s1',role:'staff'},{assignedTo:'s1'}),true);
 assert.equal(canAccessAssignedRecord({uid:'s1',role:'staff'},{assignedTo:'s2'}),false);
 assert.equal(canAccessAssignedRecord({uid:'r1',role:'rm'},{assignedTo:'r1'}),true);
 assert.equal(canAccessAssignedRecord({uid:'c1'},{assignedTo:'c1'}),false);
});
test('Admin can access any record',()=>{
 assert.equal(canAccessAssignedRecord({uid:'admin-1'}, {}, {ADMIN_UID:'admin-1'}),true);
});
