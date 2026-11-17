import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'chessverse_super_secret_jwt_key_2026_futuristic_arena';
const JWT_EXPIRES_IN = '7d';

export function signToken(payload) {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
}

export function verifyToken(token) {
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch (err) {
    return null;
  }
}
