'use strict';

function configuredAdminUid(env=process.env) {
  return String(env.ADMIN_UID || '').trim();
}

function isConfiguredAdmin(uid, env=process.env) {
  const expected = configuredAdminUid(env);
  return Boolean(expected && typeof uid === 'string' && uid.length > 0 && uid === expected);
}

module.exports = { configuredAdminUid, isConfiguredAdmin };
