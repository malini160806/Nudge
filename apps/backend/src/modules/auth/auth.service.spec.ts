import { Test } from '@nestjs/testing';
import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { OAuth2Client } from 'google-auth-library';
import { AuthService } from './auth.service.js';
import { TokenService } from './token.service.js';
import { PrismaService } from '../../prisma/prisma.service.js';

function googlePayload(overrides: Partial<Record<string, unknown>> = {}) {
  return {
    sub: 'google-sub-123',
    email: 'demo@nudge.app',
    email_verified: true,
    name: 'Demo User',
    picture: null,
    ...overrides,
  };
}

describe('AuthService.loginWithGoogle', () => {
  let service: AuthService;
  let prisma: {
    user: {
      findFirst: ReturnType<typeof vi.fn>;
      findUnique: ReturnType<typeof vi.fn>;
      create: ReturnType<typeof vi.fn>;
      update: ReturnType<typeof vi.fn>;
    };
    userPreference: { upsert: ReturnType<typeof vi.fn> };
  };
  let verifyIdToken: ReturnType<typeof vi.spyOn>;

  beforeEach(async () => {
    prisma = {
      user: {
        findFirst: vi.fn(),
        findUnique: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
      },
      userPreference: { upsert: vi.fn().mockResolvedValue(undefined) },
    };

    const moduleRef = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PrismaService, useValue: prisma },
        {
          provide: TokenService,
          useValue: {
            issuePair: vi.fn().mockReturnValue({ accessToken: 'access', refreshToken: 'refresh', accessTokenExpiresIn: '15m' }),
          },
        },
        {
          provide: ConfigService,
          useValue: { get: vi.fn().mockReturnValue({ clientIdWeb: 'web-client-id', clientIdAndroid: 'android-client-id' }) },
        },
      ],
    }).compile();

    service = moduleRef.get(AuthService);
    verifyIdToken = vi.spyOn(OAuth2Client.prototype, 'verifyIdToken');
  });

  afterEach(() => {
    verifyIdToken.mockRestore();
  });

  it('rejects a Google account whose email is not verified', async () => {
    verifyIdToken.mockResolvedValue({ getPayload: () => googlePayload({ email_verified: false }) } as never);

    await expect(service.loginWithGoogle({ idToken: 'token', timezone: 'UTC' })).rejects.toThrow(UnauthorizedException);
    expect(prisma.user.create).not.toHaveBeenCalled();
  });

  it('creates a new user on first Google sign-in', async () => {
    verifyIdToken.mockResolvedValue({ getPayload: () => googlePayload() } as never);
    prisma.user.findFirst.mockResolvedValue(null); // no existing googleId match
    prisma.user.findUnique.mockResolvedValueOnce(null); // no existing email match either
    prisma.user.create.mockResolvedValue({ id: 'user-1', email: 'demo@nudge.app', name: 'Demo User' });
    prisma.user.update.mockResolvedValue({ id: 'user-1', email: 'demo@nudge.app', name: 'Demo User' });

    const result = await service.loginWithGoogle({ idToken: 'token', timezone: 'Asia/Kolkata' });

    expect(prisma.user.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ email: 'demo@nudge.app', googleId: 'google-sub-123' }) }),
    );
    expect(result.user.id).toBe('user-1');
  });

  it('logs in directly when the Google identity is already linked', async () => {
    verifyIdToken.mockResolvedValue({ getPayload: () => googlePayload() } as never);
    prisma.user.findFirst.mockResolvedValue({ id: 'user-1', email: 'demo@nudge.app', name: 'Demo User', googleId: 'google-sub-123' });

    const result = await service.loginWithGoogle({ idToken: 'token', timezone: 'UTC' });

    expect(prisma.user.create).not.toHaveBeenCalled();
    expect(prisma.user.update).not.toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ googleId: expect.anything() }) }));
    expect(result.user.id).toBe('user-1');
  });

  it('refuses to silently link a Google identity to an existing password account with the same email', async () => {
    verifyIdToken.mockResolvedValue({ getPayload: () => googlePayload() } as never);
    prisma.user.findFirst.mockResolvedValue(null); // no googleId match
    prisma.user.findUnique.mockResolvedValue({
      id: 'victim-1',
      email: 'demo@nudge.app',
      passwordHash: 'some-bcrypt-hash',
      googleId: null,
    });

    await expect(service.loginWithGoogle({ idToken: 'token', timezone: 'UTC' })).rejects.toThrow(ConflictException);
    expect(prisma.user.create).not.toHaveBeenCalled();
    expect(prisma.user.update).not.toHaveBeenCalled();
  });
});
