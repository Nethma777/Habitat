import { ipKeyGenerator, rateLimit } from 'express-rate-limit';
import { readEmail } from './fields.js';

const shared = {
  windowMs: 15 * 60 * 1000,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Too many tries. Please wait 15 minutes and try again.' },
};

// perUpload: photos from one person. perAddress: all account requests from one internet address. perLogin: wrong passwords for one email from that address.
export const createLimits = ({ perAddress = 60, perLogin = 10, perUpload = 60, perExport = 10 } = {}) => ({
  perAddress: rateLimit({ ...shared, limit: perAddress }),
  perUpload: rateLimit({
    ...shared,
    limit: perUpload,
    keyGenerator: (req) => String(req.user.id),
    message: { error: 'That was a lot of photos. Please wait 15 minutes before adding more.' },
  }),
  perExport: rateLimit({
    ...shared,
    limit: perExport,
    keyGenerator: (req) => String(req.user.id),
    message: { error: 'You downloaded your journal many times. Please wait 15 minutes.' },
  }),
  // Wrong passwords and PINs from someone already logged in.
  perPassword: rateLimit({ ...shared, limit: perLogin, skipSuccessfulRequests: true, keyGenerator: (req) => String(req.user.id) }),
  perLogin: rateLimit({
    ...shared,
    limit: perLogin,
    skipSuccessfulRequests: true,
    keyGenerator: (req) => `${ipKeyGenerator(req.ip)} ${readEmail(req.body?.email)}`,
  }),
});
