import { Inject, Injectable } from '@nestjs/common';
import type Redis from 'ioredis';
import { randomUUID } from 'node:crypto';
import { REDIS } from '../redis/redis.module';

export interface SessionRecord {
  userId: string;
  role: 'PATIENT' | 'DOCTOR' | 'ADMIN';
  email: string;
}

const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // matches refresh token lifetime

function sessionKey(sessionId: string) {
  return `session:${sessionId}`;
}

function userSessionsKey(userId: string) {
  return `user-sessions:${userId}`;
}

/**
 * Redis-backed session registry. Access/refresh JWTs carry a session id (sid);
 * every request re-checks this registry so logout / password-change can
 * instantly invalidate already-issued tokens (plain JWT exp alone can't do that).
 */
@Injectable()
export class SessionService {
  constructor(@Inject(REDIS) private readonly redis: Redis) {}

  async createSession(record: SessionRecord): Promise<string> {
    const sessionId = randomUUID();
    await this.redis
      .multi()
      .set(
        sessionKey(sessionId),
        JSON.stringify(record),
        'EX',
        SESSION_TTL_SECONDS,
      )
      .sadd(userSessionsKey(record.userId), sessionId)
      .expire(userSessionsKey(record.userId), SESSION_TTL_SECONDS)
      .exec();
    return sessionId;
  }

  async getSession(sessionId: string): Promise<SessionRecord | null> {
    const raw = await this.redis.get(sessionKey(sessionId));
    return raw ? (JSON.parse(raw) as SessionRecord) : null;
  }

  async revokeSession(sessionId: string, userId: string): Promise<void> {
    await this.redis
      .multi()
      .del(sessionKey(sessionId))
      .srem(userSessionsKey(userId), sessionId)
      .exec();
  }

  /** Call on logout-all-devices and on password change. */
  async revokeAllSessions(userId: string): Promise<void> {
    const sessionIds = await this.redis.smembers(userSessionsKey(userId));
    if (sessionIds.length === 0) return;
    const pipeline = this.redis.multi();
    for (const id of sessionIds) pipeline.del(sessionKey(id));
    pipeline.del(userSessionsKey(userId));
    await pipeline.exec();
  }
}
