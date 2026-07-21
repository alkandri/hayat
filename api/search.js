const { handler } = require('../serverless/search.js');

module.exports = async function (req, res) {
  const event = {
    httpMethod: req.method,
    queryStringParameters: req.query || {},
    headers: req.headers || {}
  };

  try {
    const result = await handler(event);
    
    const statusCode = result.statusCode || 200;
    res.status(statusCode);
    
    if (result.headers) {
      for (const [key, value] of Object.entries(result.headers)) {
        res.setHeader(key, value);
      }
    }
    
    res.send(result.body);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};
