import path from 'node:path';
import express, { Router } from 'express';

const SERVER_PATHS = /^\/(api|assets|health)(\/|$)/;

export function serveClient(directory) {
  const router = Router();
  router.use('/assets', express.static(path.join(directory, 'assets'), { maxAge: '1y', immutable: true }));
  router.use(express.static(directory));
  router.use((req, res, next) => {
    if (req.method !== 'GET' || SERVER_PATHS.test(req.path)) return next();
    res.sendFile('index.html', { root: directory });
  });
  return router;
}
