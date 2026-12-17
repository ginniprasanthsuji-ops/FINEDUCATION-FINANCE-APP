'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { customerRequestView } = require('../customer-request-view');

test('customer request projection returns only customer-safe fields', () => {
  const result = customerRequestView('req-1', {
    ticketId: 'FE-2026-00001', type: 'sip_doubt', subject: 'SIP question', description: 'Please call',
    details: { schemeName: 'Example Fund' }, status: 'In Progress',
    createdAtIso: '2026-12-17T10:00:00.000Z', updatedAtIso: '2026-12-17T11:00:00.000Z',
    customerUid: 'private-uid', customerPhone: '9999999999', customerEmail: 'private@example.com',
    assignedTo: 'staff-1', adminNote: 'Internal note', updatedBy: 'admin-1',
  });
  assert.deepEqual(Object.keys(result).sort(), ['createdAtIso','description','details','requestId','status','subject','ticketId','type','updatedAtIso'].sort());
  assert.equal(result.requestId, 'req-1');
  assert.equal(result.ticketId, 'FE-2026-00001');
  assert.equal(result.status, 'In Progress');
  assert.equal('adminNote' in result, false);
  assert.equal('assignedTo' in result, false);
  assert.equal('customerPhone' in result, false);
  assert.equal('customerUid' in result, false);
});

test('customer request projection safely defaults malformed details and missing fields', () => {
  assert.deepEqual(customerRequestView('req-2', { details: ['not-an-object'] }), {
    requestId: 'req-2', ticketId: '', type: '', subject: '', description: '', details: {}, status: 'New', createdAtIso: null, updatedAtIso: null,
  });
});
