import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto';
import { ApiError } from '../lib/api-error';

const TOKEN_TTL_SECONDS = 15 * 60;
const HEADER = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');

export interface AccessClaims {
  sub: string;
  role: 'admin';
  iat: number;
  exp: number;
  jti: string;
}

function signature(input: string, secret: string): string {
  return createHmac('sha256', secret).update(input).digest('base64url');
}

export function createAccessToken(subject: string, secret: string, now = Date.now()): string {
  const issuedAt = Math.floor(now / 1000);
  const claims: AccessClaims = {
    sub: subject,
    role: 'admin',
    iat: issuedAt,
    exp: issuedAt + TOKEN_TTL_SECONDS,
    jti: randomUUID(),
  };
  const payload = Buffer.from(JSON.stringify(claims)).toString('base64url');
  const input = `${HEADER}.${payload}`;
  return `${input}.${signature(input, secret)}`;
}

export function verifyAccessToken(token: string, secret: string, now = Date.now()): AccessClaims {
  const parts = token.split('.');
  if (parts.length !== 3 || parts[0] !== HEADER) {
    throw new ApiError(401, 'UNAUTHENTICATED', 'A valid admin access token is required');
  }
  const input = `${parts[0]}.${parts[1]}`;
  const expected = Buffer.from(signature(input, secret));
  const actual = Buffer.from(parts[2]);
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) {
    throw new ApiError(401, 'UNAUTHENTICATED', 'A valid admin access token is required');
  }
  try {
    const claims = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8')) as AccessClaims;
    if (
      typeof claims.sub !== 'string' ||
      claims.role !== 'admin' ||
      !Number.isInteger(claims.exp) ||
      claims.exp <= Math.floor(now / 1000)
    ) {
      throw new Error('Invalid token claims');
    }
    return claims;
  } catch {
    throw new ApiError(401, 'UNAUTHENTICATED', 'A valid admin access token is required');
  }
}
