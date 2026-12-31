export interface AuthenticatedUser {
  id: string;
  email: string;
}

export interface AccessTokenClaims {
  sub: string;
  email: string;
  type: 'access';
}

export interface RefreshTokenClaims {
  sub: string;
  type: 'refresh';
  jti: string;
}

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
  accessTokenExpiresIn: string;
}
