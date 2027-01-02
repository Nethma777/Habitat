import express from 'express';
import { join } from 'node:path';

// Tells the browser to run only Habitat's own code, and never to show Habitat inside another website.
// React and the writing editor set styles on the page, so styles may also be written inside it.
// On Vercel the same headers come from vercel.json, and a test compares the two.
export const SAFE = {
  'Content-Security-Policy': [
    "default-src 'self'", "script-src 'self'", "style-src 'self' 'unsafe-inline'", "img-src 'self' data: blob:", "font-src 'self' data:",
    "connect-src 'self'", "object-src 'none'", "base-uri 'none'", "form-action 'self'", "frame-ancestors 'none'",
  ].join('; '),
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'same-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
};

export const safeHeaders = ({ isHttps }) => (req, res, next) => {
  res.set(SAFE);
  if (isHttps) res.set('Strict-Transport-Security', 'max-age=31536000');
  next();
};

// The built screens. Files in assets have a new name after every change, so a browser may keep them.
export function screens(folder) {
  const routes = express.Router();
  routes.use('/assets', express.static(join(folder, 'assets'), { immutable: true, maxAge: '1y', index: false }));
  routes.use(express.static(folder, { setHeaders: (res) => res.set('Cache-Control', 'no-cache') }));
  return routes;
}
