import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import jwt from 'jsonwebtoken';
import { randomUUID } from 'node:crypto';
import type { AccessTokenClaims, RefreshTokenClaims, TokenPair } from './auth.types.js';
import type { AppConfig } from '../../config/configuration.js';

@Injectable()
export class TokenService {
  constructor(private readonly config: ConfigService<AppConfig, true>) {}

  issuePair(userId: string, email: string): TokenPair {
    const jwtConfig = this.config.get('jwt', { infer: true });

    const accessToken = jwt.sign(
      { sub: userId, email, type: 'access' } satisfies AccessTokenClaims,
      jwtConfig.accessSecret,
      { expiresIn: jwtConfig.accessTtl as jwt.SignOptions['expiresIn'] },
    );

    const jti = randomUUID();
    const refreshToken = jwt.sign(
      { sub: userId, type: 'refresh', jti } satisfies RefreshTokenClaims,
      jwtConfig.refreshSecret,
      { expiresIn: jwtConfig.refreshTtl as jwt.SignOptions['expiresIn'] },
    );

    return { accessToken, refreshToken, accessTokenExpiresIn: jwtConfig.accessTtl };
  }

  verifyAccessToken(token: string): AccessTokenClaims {
    const jwtConfig = this.config.get('jwt', { infer: true });
    const payload = jwt.verify(token, jwtConfig.accessSecret) as AccessTokenClaims;
    if (payload.type !== 'access') throw new Error('Not an access token');
    return payload;
  }

  verifyRefreshToken(token: string): RefreshTokenClaims {
    const jwtConfig = this.config.get('jwt', { infer: true });
    const payload = jwt.verify(token, jwtConfig.refreshSecret) as RefreshTokenClaims;
    if (payload.type !== 'refresh') throw new Error('Not a refresh token');
    return payload;
  }
}
