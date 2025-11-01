import jwt, { SignOptions, VerifyOptions } from 'jsonwebtoken';
import {
  JwtPayload,
  JwtTokenManager,
  SignedToken,
  SignTokenInput,
} from '../../application/gateways/jwt-token-manager.gateway';

export type JwtTokenManagerConfig = {
  accessTokenSecret: string;
  refreshTokenSecret: string;
  accessTokenExpiresIn?: number | string; // Accepts both seconds (number) and timespan (string like "15m", "7d")
  refreshTokenExpiresIn?: number | string; // Accepts both seconds (number) and timespan (string like "15m", "7d")
  issuer?: string;
  audience?: string;
  algorithm?: jwt.Algorithm;
};

export class JwtTokenManagerImpl implements JwtTokenManager {
  private readonly accessTokenExpiresIn: number | string;
  private readonly refreshTokenExpiresIn: number | string;
  private readonly verifyOptions: VerifyOptions;
  private readonly algorithm: jwt.Algorithm;

  constructor(private readonly config: JwtTokenManagerConfig) {
    // Accept both number (seconds) and string (timespan like "15m", "7d")
    this.accessTokenExpiresIn = config.accessTokenExpiresIn ?? 15 * 60;
    this.refreshTokenExpiresIn = config.refreshTokenExpiresIn ?? 7 * 24 * 60 * 60;
    this.verifyOptions = {
      issuer: config.issuer,
      audience: config.audience,
      algorithms: [config.algorithm ?? 'HS256'],
    };
    this.algorithm = config.algorithm ?? 'HS256';
  }

  async signAccessToken(input: SignTokenInput): Promise<SignedToken> {
    return this.signToken({
      input,
      secret: this.config.accessTokenSecret,
      expiresInDefault: this.accessTokenExpiresIn,
    });
  }

  async signRefreshToken(input: SignTokenInput): Promise<SignedToken> {
    return this.signToken({
      input,
      secret: this.config.refreshTokenSecret,
      expiresInDefault: this.refreshTokenExpiresIn,
    });
  }

  async verifyAccessToken(token: string): Promise<JwtPayload> {
    return this.verifyToken(token, this.config.accessTokenSecret);
  }

  async verifyRefreshToken(token: string): Promise<JwtPayload> {
    return this.verifyToken(token, this.config.refreshTokenSecret);
  }

  private async signToken({
    input,
    secret,
    expiresInDefault,
  }: {
    input: SignTokenInput;
    secret: string;
    expiresInDefault: number | string;
  }): Promise<SignedToken> {
    const expiresIn = input.expiresIn ?? expiresInDefault;
    const payload: JwtPayload = {
      ...input.payload,
    };

    if (!payload.sub && input.subject) {
      payload.sub = input.subject;
    }
    const options: SignOptions = {
      algorithm: this.algorithm,
      issuer: this.config.issuer,
      audience: input.audience ?? this.config.audience,
      expiresIn,
    };

    const token = jwt.sign(payload, secret, options);

    return {
      token,
      expires_in:
        typeof expiresIn === 'string'
          ? this.secondsFromTimespan(expiresIn)
          : expiresIn,
    };
  }

  private secondsFromTimespan(timespan: string): number {
    const match = /^([0-9]+)([smhd])$/.exec(timespan);
    if (!match) {
      // Return default of 15 minutes if parsing fails
      return 15 * 60;
    }
    const value = Number(match[1]);
    const unit = match[2];
    switch (unit) {
      case 's':
        return value;
      case 'm':
        return value * 60;
      case 'h':
        return value * 60 * 60;
      case 'd':
        return value * 24 * 60 * 60;
      default:
        // Return default of 15 minutes if unit is unknown
        return 15 * 60;
    }
  }

  private async verifyToken(
    token: string,
    secret: string,
  ): Promise<JwtPayload> {
    try {
      const decoded = jwt.verify(token, secret, this.verifyOptions);
      if (typeof decoded === 'string') {
        throw new Error('Invalid token payload');
      }
      return decoded as JwtPayload;
    } catch (error: any) {
      throw new Error(error?.message ?? 'Invalid or expired token');
    }
  }
}
