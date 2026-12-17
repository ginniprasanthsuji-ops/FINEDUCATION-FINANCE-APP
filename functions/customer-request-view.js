'use strict';

// Explicit customer-facing projection: never expose staff assignments or internal notes.
function customerRequestView(id, data = {}) {
  return {
    requestId: id,
    ticketId: data.ticketId || '',
    type: data.type || '',
    subject: data.subject || '',
    description: data.description || '',
    details: data.details && typeof data.details === 'object' && !Array.isArray(data.details) ? data.details : {},
    status: data.status || 'New',
    createdAtIso: data.createdAtIso || null,
    updatedAtIso: data.updatedAtIso || null,
  };
}

module.exports = { customerRequestView };
