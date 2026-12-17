'use strict';

function formatTicketId(year, sequence) {
  if (!Number.isInteger(year) || year < 2000 || year > 9999) throw new TypeError('Invalid ticket year');
  if (!Number.isSafeInteger(sequence) || sequence < 1) throw new TypeError('Invalid ticket sequence');
  return 'FE-' + year + '-' + String(sequence).padStart(5, '0');
}

module.exports = { formatTicketId };
