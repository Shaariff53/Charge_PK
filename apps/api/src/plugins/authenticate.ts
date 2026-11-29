import type { FastifyReply, FastifyRequest } from 'fastify';
import { Errors } from '../lib/errors';
import type { AccessClaims, TokenService } from '../modules/auth/token.service';

declare module 'fastify' {
  interface FastifyRequest {
    auth?: AccessClaims;
  }
}

/**
 * preHandler for routes that need a signed-in user. The user's identity comes only from
 * the verified access token, never from ids in the URL or body.
 */
export function makeAuthenticate(tokens: TokenService) {
  return async function authenticate(req: FastifyRequest, _reply: FastifyReply): Promise<void> {
    const header = req.headers.authorization;
    if (!header?.startsWith('Bearer ')) throw Errors.unauthorized();
    const token = header.slice(7).trim();
    if (token.length === 0 || token.length > 2048) throw Errors.unauthorized();
    req.auth = await tokens.verifyAccessToken(token);
  };
}

/** Use inside a handler that ran `authenticate`. */
export function requireAuth(req: FastifyRequest): AccessClaims {
  if (!req.auth) throw Errors.unauthorized();
  return req.auth;
}
