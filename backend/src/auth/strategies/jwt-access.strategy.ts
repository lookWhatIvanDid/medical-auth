import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { SessionService } from '../session.service';
import type { AccessTokenPayload } from '../token.service';

export interface RequestUser {
  id: string;
  role: 'PATIENT' | 'DOCTOR' | 'ADMIN';
  sessionId: string;
}

@Injectable()
export class JwtAccessStrategy extends PassportStrategy(
  Strategy,
  'jwt-access',
) {
  constructor(
    config: ConfigService,
    private readonly sessions: SessionService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: config.getOrThrow<string>('JWT_ACCESS_SECRET'),
    });
  }

  async validate(payload: AccessTokenPayload): Promise<RequestUser> {
    // Cross-check Redis so a revoked/logged-out session can't keep using a
    // still-unexpired access token (instant revocation requirement).
    const session = await this.sessions.getSession(payload.sid);
    if (!session || session.userId !== payload.sub) {
      throw new UnauthorizedException('Session revoked');
    }
    return { id: payload.sub, role: payload.role, sessionId: payload.sid };
  }
}
