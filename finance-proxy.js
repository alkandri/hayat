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
          
          let handlerPath;
          if (parsedUrl.pathname === '/api/quote') handlerPath = './api/quote.js';
          else if (parsedUrl.pathname === '/api/fundamentals') handlerPath = './api/fundamentals.js';
          else if (parsedUrl.pathname === '/api/search') handlerPath = './api/search.js';
          else if (parsedUrl.pathname === '/api/ai') handlerPath = './api/ai.js';
          else if (parsedUrl.pathname === '/api/news') handlerPath = './api/news.js';
          else return next();

          // Load the Vercel-style handler
          const absolutePath = process.cwd() + handlerPath.substring(1); // converts './api/ai.js' to 'C:/.../api/ai.js'
          const module = await import(url.pathToFileURL(absolutePath).href);
          const handler = module.default;

          // Read body for POST requests
          let body = null;
          if (req.method === 'POST') {
            const buffers = [];
            for await (const chunk of req) buffers.push(chunk);
            const rawBody = Buffer.concat(buffers).toString();
            try { body = rawBody ? JSON.parse(rawBody) : {}; } catch (e) { body = {}; }
          }

          // Mock Vercel req/res
          const mockReq = {
            method: req.method,
            query: parsedUrl.query,
            body
          };

          const mockRes = {
            statusCode: 200,
            headers: {},
            status(code) { this.statusCode = code; return this; },
            setHeader(key, value) { this.headers[key] = value; return this; },
            json(data) {
              res.statusCode = this.statusCode;
              for (const [k, v] of Object.entries(this.headers)) res.setHeader(k, v);
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify(data));
            }
          };

          await handler(mockReq, mockRes);
        } catch (err) {
          console.error('Finance Proxy Error:', err);
          res.statusCode = 500;
          res.end(JSON.stringify({ error: err.message || 'Internal Server Error' }));
        }
      });
    }
  };
}
