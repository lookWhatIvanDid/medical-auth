import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import type { Request } from 'express';
import { Strategy } from 'passport-jwt';
import { SessionService } from '../session.service';
import type { RefreshTokenPayload } from '../token.service';

function extractFromCookie(req: Request): string | null {
  const raw = req?.cookies?.['refresh_token'] as string | undefined;
  return raw ?? null;
}

@Injectable()
export class JwtRefreshStrategy extends PassportStrategy(
  Strategy,
  'jwt-refresh',
) {
  constructor(
    config: ConfigService,
    private readonly sessions: SessionService,
  ) {
    super({
      jwtFromRequest: extractFromCookie,
      ignoreExpiration: false,
      secretOrKey: config.getOrThrow<string>('JWT_REFRESH_SECRET'),
      passReqToCallback: false,
    });
  }

  async validate(payload: RefreshTokenPayload) {
    const session = await this.sessions.getSession(payload.sid);
    if (!session || session.userId !== payload.sub) {
      throw new UnauthorizedException('Session revoked');
    }
    return { id: payload.sub, role: session.role, sessionId: payload.sid };
  }
}
