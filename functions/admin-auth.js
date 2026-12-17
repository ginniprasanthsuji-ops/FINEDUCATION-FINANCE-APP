'use strict';

function configuredAdminUid(env=process.env) {
  return String(env.ADMIN_UID || '').trim();
}

function isConfiguredAdmin(uid, env=process.env) {
  const expected = configuredAdminUid(env);
  return Boolean(expected && typeof uid === 'string' && uid.length > 0 && uid === expected);
}

// Firebase custom claims are set only by trusted Admin SDK code.
// The configured UID remains a backwards-compatible, fail-closed Admin path.
function roleOf(user, env=process.env) {
  if (!user || typeof user.uid !== 'string' || !user.uid) return 'anonymous';
  if (isConfiguredAdmin(user.uid, env) || user.role === 'admin') return 'admin';
  if (user.role === 'staff' || user.role === 'rm') return user.role;
  return 'customer';
}

function canAccessAssignedRecord(user, record, env=process.env) {
  const role = roleOf(user, env);
  if (role === 'admin') return true;
  return (role === 'staff' || role === 'rm') &&
    Boolean(record && typeof record.assignedTo === 'string' &&
      record.assignedTo === user.uid);
}

module.exports = { configuredAdminUid, isConfiguredAdmin, roleOf, canAccessAssignedRecord };
