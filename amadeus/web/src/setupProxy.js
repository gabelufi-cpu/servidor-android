// Development only: forwards /api to the local Amadeus server (see ../server).
const { createProxyMiddleware } = require('http-proxy-middleware');

module.exports = function setupProxy(app) {
  app.use(
    '/api',
    createProxyMiddleware({
      target: process.env.AMADEUS_API_URL || 'http://127.0.0.1:8787',
      changeOrigin: true,
    })
  );
};
