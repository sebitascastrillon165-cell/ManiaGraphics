#!/usr/bin/env node
const { createApp } = require('./app');
const { APP_NAME, APP_VERSION } = require('./config');

const host = process.env.MANIA_HOST || '127.0.0.1';
const port = Number(process.env.MANIA_PORT || process.env.PORT || 3000);

const app = createApp({ dataDir: process.env.MANIA_DATA_DIR });
const server = app.listen(port, host, () => {
  const address = server.address();
  console.log(`${APP_NAME} v${APP_VERSION}`);
  console.log(`Servidor listo en http://${host}:${address.port}`);
  console.log(`Datos: ${app.locals.dataDir}`);
});

const shutdown = () => {
  server.close(() => {
    app.locals.close();
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 3000).unref();
};
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
