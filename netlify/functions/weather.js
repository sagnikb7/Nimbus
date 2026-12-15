const { getWeatherResponse } = require('../../server/routes/weather-response');

exports.handler = async (event) => {
  // The multi-value form preserves repeated parameters for the shared validator.
  const query = event.multiValueQueryStringParameters
    ? Object.fromEntries(Object.entries(event.multiValueQueryStringParameters)
        .map(([key, values]) => [key, values.length === 1 ? values[0] : values]))
    : event.queryStringParameters;
  const { status, body } = await getWeatherResponse(query ?? {});
  return {
    statusCode: status,
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify(body),
  };
};
