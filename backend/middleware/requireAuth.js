import { extractTokenFromRequest, verifyAuthToken } from '../utils/auth.js';

export function requireAuth(req, res, next) {
  const token = extractTokenFromRequest(req);
  const payload = verifyAuthToken(token);

  if (!payload || !payload.sub) {
    return res.status(401).json({ error: 'Please log in to continue.' });
  }

  req.user = {
    id: payload.sub,
    name: payload.name,
  };
  next();
}
