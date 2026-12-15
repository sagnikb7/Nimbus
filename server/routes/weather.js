const express = require('express');
const { getWeatherResponse, listProviders } = require('./weather-response');

const router = express.Router();

router.get('/api/weather', async (req, res) => {
  const { status, body } = await getWeatherResponse(req.query);
  res.status(status).json(body);
});

router.get('/api/providers', (req, res) => {
  res.json(listProviders());
});

module.exports = router;
