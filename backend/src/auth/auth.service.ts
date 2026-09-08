import {
  ConflictException,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import * as argon2 from 'argon2';
import { authenticator } from 'otplib';
import { eq } from 'drizzle-orm';
import { DB, type Database } from '../db/db.module';
import { users, patientProfiles, doctorProfiles } from '../db/schema';
import { CryptoService } from '../crypto/crypto.service';
import { SessionService } from './session.service';
import { TokenService } from './token.service';
import type { RegisterDto, LoginDto } from './dto/auth.dto';

export interface AuthResult {
  accessToken: string;
  refreshToken: string;
  user: { id: string; email: string; role: 'PATIENT' | 'DOCTOR' | 'ADMIN' };
}

@Injectable()
export class AuthService {
  constructor(
    @Inject(DB) private readonly db: Database,
    private readonly crypto: CryptoService,
    private readonly sessions: SessionService,
    private readonly tokens: TokenService,
  ) {}

  async register(
    dto: RegisterDto,
  ): Promise<{ userId: string; totpProvisioningUri?: string }> {
    const existing = await this.db.query.users.findFirst({
      where: eq(users.email, dto.email),
    });
    if (existing) throw new ConflictException('Email already registered');

    const passwordHash = await argon2.hash(dto.password, {
      type: argon2.argon2id,
    });

    let encryptedTotpSecret: string | undefined;
    let totpProvisioningUri: string | undefined;
    if (dto.role === 'DOCTOR') {
      // 2FA is mandatory for DOCTOR accounts: provision the secret at registration time.
      const secret = authenticator.generateSecret();
      encryptedTotpSecret = this.crypto.encrypt(secret);
      totpProvisioningUri = authenticator.keyuri(
        dto.email,
        'SafeTeleHealth',
        secret,
      );
    }

    const userId = await this.db.transaction(async (tx) => {
      const [user] = await tx
        .insert(users)
        .values({
          email: dto.email,
          passwordHash,
          role: dto.role,
          twoFactorSecret: encryptedTotpSecret ?? null,
        })
        .returning({ id: users.id });

      if (dto.role === 'DOCTOR') {
        await tx.insert(doctorProfiles).values({
          userId: user.id,
          fullName: dto.fullName,
          specialization: 'UNSPECIFIED',
          licenseNumber: 'PENDING_VERIFICATION',
          isVerified: false,
        });
      } else {
        await tx.insert(patientProfiles).values({
          userId: user.id,
          fullName: dto.fullName,
          dateOfBirth: '1970-01-01',
        });
      }
      return user.id;
    });

    return totpProvisioningUri ? { userId, totpProvisioningUri } : { userId };
  }

  async login(dto: LoginDto): Promise<AuthResult> {
    const user = await this.db.query.users.findFirst({
      where: eq(users.email, dto.email),
    });
    // Constant-shape failure path: don't leak whether the email exists.
    if (!user || !(await argon2.verify(user.passwordHash, dto.password))) {
      throw new UnauthorizedException('Invalid credentials');
    }

    if (user.role === 'DOCTOR') {
      if (!user.twoFactorSecret || !dto.totpCode) {
        throw new UnauthorizedException('TOTP code required for this account');
      }
      const secret = this.crypto.decrypt(user.twoFactorSecret);
      const valid = authenticator.verify({ token: dto.totpCode, secret });
      if (!valid) throw new UnauthorizedException('Invalid TOTP code');
    }

    return this.issueTokens(user.id, user.role, user.email);
  }

  async refresh(userId: string, sessionId: string): Promise<AuthResult> {
    const session = await this.sessions.getSession(sessionId);
    if (!session) throw new UnauthorizedException('Session revoked');
    // Deliberately non-rotating: keep the same sid and just re-sign both
    // tokens. SSR prefetch (Server Component) and the browser's own client
    // may both call this for the same session concurrently; destroying the
    // session on every refresh would let one caller invalidate the other.
    // Instant revocation still works via logout()/revokeAllSessions(),
    // which delete the session id outright.
    const accessToken = this.tokens.signAccessToken({
      sub: userId,
      role: session.role,
      sid: sessionId,
    });
    const refreshToken = this.tokens.signRefreshToken({
      sub: userId,
      sid: sessionId,
    });
    return {
      accessToken,
      refreshToken,
      user: { id: userId, email: session.email, role: session.role },
    };
  }

  async logout(userId: string, sessionId: string): Promise<void> {
    await this.sessions.revokeSession(sessionId, userId);
  }

  /** Call whenever a password changes, to kill every other logged-in session. */
  async revokeAllSessions(userId: string): Promise<void> {
    await this.sessions.revokeAllSessions(userId);
  }

  private async issueTokens(
    userId: string,
    role: 'PATIENT' | 'DOCTOR' | 'ADMIN',
    email: string,
  ): Promise<AuthResult> {
    const sessionId = await this.sessions.createSession({
      userId,
      role,
      email,
    });
    const accessToken = this.tokens.signAccessToken({
      sub: userId,
      role,
      sid: sessionId,
    });
    const refreshToken = this.tokens.signRefreshToken({
      sub: userId,
      sid: sessionId,
    });
    return { accessToken, refreshToken, user: { id: userId, email, role } };
  }
}
