export type JwtPayload = {
  sub: string;
  email: string;
  name: string;
  is_email_verified: boolean;
  [key: string]: unknown;
};

export type SignTokenInput = {
  payload: JwtPayload;
  expiresIn?: number;
  subject?: string;
  audience?: string;
};

export type SignedToken = {
  token: string;
  expires_in: number;
};

export interface JwtTokenManager {
  signAccessToken(input: SignTokenInput): Promise<SignedToken>;
  signRefreshToken(input: SignTokenInput): Promise<SignedToken>;
  verifyAccessToken(token: string): Promise<JwtPayload>;
  verifyRefreshToken(token: string): Promise<JwtPayload>;
}
