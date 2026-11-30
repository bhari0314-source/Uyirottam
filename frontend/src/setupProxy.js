// Forwards /api to the backend so the browser only ever talks to the frontend port.
const { createProxyMiddleware } = require("http-proxy-middleware");

module.exports = function (app) {
  app.use(
    "/api",
    createProxyMiddleware({
      target: process.env.BACKEND_PROXY_TARGET || "http://localhost:8001",
      changeOrigin: true,
    })
  );
};
