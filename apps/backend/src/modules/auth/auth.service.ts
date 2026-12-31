import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { OAuth2Client } from 'google-auth-library';
import bcrypt from 'bcryptjs';
import { PrismaService } from '../../prisma/prisma.service.js';
import { TokenService } from './token.service.js';
import type { AppConfig } from '../../config/configuration.js';
import type { GoogleLoginDto, LoginDto, RegisterDto } from './auth.schema.js';
import type { TokenPair } from './auth.types.js';

@Injectable()
export class AuthService {
  private readonly googleClient: OAuth2Client;

  constructor(
    private readonly prisma: PrismaService,
    private readonly tokens: TokenService,
    private readonly config: ConfigService<AppConfig, true>,
  ) {
    this.googleClient = new OAuth2Client();
  }

  private async issueAndPersist(userId: string, email: string): Promise<TokenPair> {
    const pair = this.tokens.issuePair(userId, email);
    const refreshTokenHash = await bcrypt.hash(pair.refreshToken, 10);
    await this.prisma.user.update({ where: { id: userId }, data: { refreshTokenHash } });
    return pair;
  }

  private async ensurePreference(userId: string) {
    await this.prisma.userPreference.upsert({
      where: { userId },
      update: {},
      create: { userId },
    });
  }

  async register(dto: RegisterDto): Promise<{ user: { id: string; email: string; name: string | null }; tokens: TokenPair }> {
    const existing = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (existing) throw new ConflictException('An account with this email already exists');

    const passwordHash = await bcrypt.hash(dto.password, 10);
    const user = await this.prisma.user.create({
      data: {
        email: dto.email,
        name: dto.name ?? null,
        passwordHash,
        timezone: dto.timezone ?? 'UTC',
      },
    });
    await this.ensurePreference(user.id);

    const tokens = await this.issueAndPersist(user.id, user.email);
    return { user: { id: user.id, email: user.email, name: user.name }, tokens };
  }

  async login(dto: LoginDto): Promise<{ user: { id: string; email: string; name: string | null }; tokens: TokenPair }> {
    const user = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (!user?.passwordHash) throw new UnauthorizedException('Invalid email or password');

    const valid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!valid) throw new UnauthorizedException('Invalid email or password');

    const tokens = await this.issueAndPersist(user.id, user.email);
    return { user: { id: user.id, email: user.email, name: user.name }, tokens };
  }

  async loginWithGoogle(dto: GoogleLoginDto): Promise<{ user: { id: string; email: string; name: string | null }; tokens: TokenPair }> {
    const { clientIdWeb, clientIdAndroid } = this.config.get('google', { infer: true });
    const audience = [clientIdWeb, clientIdAndroid].filter(Boolean);

    const ticket = await this.googleClient.verifyIdToken({ idToken: dto.idToken, audience });
    const payload = ticket.getPayload();
    if (!payload?.email || !payload.email_verified) {
      throw new UnauthorizedException('Google account email is not verified');
    }

    let user = await this.prisma.user.findFirst({ where: { googleId: payload.sub } });

    if (!user) {
      // Don't auto-link a Google identity to an existing account found only by
      // email match: that account could belong to someone else who registered
      // with this email/password (nothing currently verifies email ownership
      // at password registration), which would hand them a Google-verified
      // account they don't own. Require the user to authenticate with the
      // existing credential instead of silently merging identities.
      const existingByEmail = await this.prisma.user.findUnique({ where: { email: payload.email } });
      if (existingByEmail) {
        throw new ConflictException('An account with this email already exists. Log in with your password instead.');
      }

      user = await this.prisma.user.create({
        data: {
          email: payload.email,
          name: payload.name ?? null,
          avatarUrl: payload.picture ?? null,
          googleId: payload.sub,
          timezone: dto.timezone ?? 'UTC',
        },
      });
      await this.ensurePreference(user.id);
    }

    const tokens = await this.issueAndPersist(user.id, user.email);
    return { user: { id: user.id, email: user.email, name: user.name }, tokens };
  }

  async refresh(refreshToken: string): Promise<TokenPair> {
    let claims;
    try {
      claims = this.tokens.verifyRefreshToken(refreshToken);
    } catch {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    const user = await this.prisma.user.findUnique({ where: { id: claims.sub } });
    if (!user?.refreshTokenHash) throw new UnauthorizedException('Refresh token has been revoked');

    const matches = await bcrypt.compare(refreshToken, user.refreshTokenHash);
    if (!matches) throw new UnauthorizedException('Refresh token has been revoked');

    return this.issueAndPersist(user.id, user.email);
  }

  async logout(userId: string): Promise<void> {
    await this.prisma.user.update({ where: { id: userId }, data: { refreshTokenHash: null } });
  }
}
