import url from 'node:url';
import quote from './serverless/quote.js';
import fundamentals from './serverless/fundamentals.js';

import search from './serverless/search.js';

export default function financeProxy() {
  return {
    name: 'finance-proxy',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        try {
          const parsedUrl = url.parse(req.originalUrl || req.url, true);
          let handler;
          if (parsedUrl.pathname === '/api/quote') handler = quote.handler;
          else if (parsedUrl.pathname === '/api/fundamentals') handler = fundamentals.handler;
          else if (parsedUrl.pathname === '/api/search-stocks') handler = search.handler;
          else return next();

          const event = {
            httpMethod: req.method,
            queryStringParameters: parsedUrl.query,
          };

          const result = await handler(event);
          
          res.statusCode = result.statusCode || 200;
          if (result.headers) {
            for (const [key, value] of Object.entries(result.headers)) {
              res.setHeader(key, value);
            }
          }
          res.end(result.body);
        } catch (err) {
          console.error('Finance Proxy Error:', err);
          res.statusCode = 500;
          res.end(JSON.stringify({ error: 'Internal Server Error' }));
        }
      });
    }
  };
}
