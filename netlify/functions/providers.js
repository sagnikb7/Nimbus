// Netlify equivalent of GET /api/providers — the client's capability list.
// Returns public capabilities only.
const { listProviders } = require('../../server/adapters');

exports.handler = async () => ({
  statusCode: 200,
  headers: { 'Content-Type': 'application/json; charset=utf-8' },
  body: JSON.stringify(listProviders()),
});
