import http from 'node:http';
import { config } from './config.js';
import { analyzeReviewsHandler } from './controllers/reviewController.js';
import { handleOptions, parseJsonBody, sendJson } from './utils/http.js';
import { logger } from './utils/logger.js';

const routes = {
  GET: {
    '/healthz': async (_req, res) => {
      sendJson(res, 200, { status: 'ok', timestamp: new Date().toISOString() });
    }
  },
  POST: {
    '/api/reviews/analyze': async (req, res) => {
      try {
        const body = await parseJsonBody(req);
        const result = await analyzeReviewsHandler(body);
        sendJson(res, 200, result);
      } catch (error) {
        const status = error.statusCode || 500;
        logger.error('Analysis endpoint error', { message: error.message, status });
        sendJson(res, status, {
          error: error.message || '服务器错误'
        });
      }
    }
  }
};

const requestListener = async (req, res) => {
  if (handleOptions(req, res)) {
    return;
  }

  const methodRoutes = routes[req.method];
  if (!methodRoutes) {
    sendJson(res, 404, { error: 'Not Found' });
    return;
  }

  const handler = methodRoutes[req.url];
  if (!handler) {
    sendJson(res, 404, { error: 'Not Found' });
    return;
  }

  await handler(req, res);
};

export const server = http.createServer(requestListener);

if (process.env.NODE_ENV !== 'test') {
  server.listen(config.port, () => {
    logger.info('Server started', { port: config.port });
  });
}
