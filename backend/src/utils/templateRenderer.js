const moment = require('moment');

/**
 * Replace placeholders in a template string
 * Supported: {{name}}, {{date}}, {{subscription}}
 *
 * @param {string} template - The template string
 * @param {Object} data - { name, date, subscription }
 * @returns {string}
 */
const renderTemplate = (template, data) => {
  if (!template) return '';

  return template
    .replace(/\{\{name\}\}/gi, data.name || '')
    .replace(/\{\{date\}\}/gi, data.date ? moment(data.date).format('MMMM D, YYYY') : '')
    .replace(/\{\{subscription\}\}/gi, data.subscription || '');
};

module.exports = { renderTemplate };
