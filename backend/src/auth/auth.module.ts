import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { TokenService } from './token.service';
import { SessionService } from './session.service';
import { JwtAccessStrategy } from './strategies/jwt-access.strategy';
import { JwtRefreshStrategy } from './strategies/jwt-refresh.strategy';
import { CryptoModule } from '../crypto/crypto.module';

@Module({
  imports: [PassportModule, JwtModule.register({}), CryptoModule],
  controllers: [AuthController],
  providers: [
    AuthService,
    TokenService,
    SessionService,
    JwtAccessStrategy,
    JwtRefreshStrategy,
  ],
  exports: [AuthService, SessionService],
})
export class AuthModule {}
