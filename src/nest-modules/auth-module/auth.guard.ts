import {
  CanActivate,
  ExecutionContext,
  Inject,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { Request } from 'express';
import { JwtTokenManager } from '../../core/account/application/gateways/jwt-token-manager.gateway';
import { AuthProviderTokens } from './providers/auth.providers';

@Injectable()
export class AuthGuard implements CanActivate {
  private readonly logger = new Logger(AuthGuard.name);

  constructor(
    @Inject(AuthProviderTokens.JWT_MANAGER)
    private readonly jwtManager: JwtTokenManager,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    if (context.getType() !== 'http') {
      return true;
    }
    const request: Request = context.switchToHttp().getRequest();
    //Bearer XXXXX
    const token = this.extractTokenFromHeader(request);
    if (!token) {
      throw new UnauthorizedException();
    }
    try {
      const payload = await this.jwtManager.verifyAccessToken(token);
      request['user'] = payload;
      return true;
    } catch (e) {
      this.logger.warn({
        message: 'auth.guard.unauthorized',
        reason: e instanceof Error ? e.message : e,
        path: request.url,
      });
      throw new UnauthorizedException();
    }
  }

  private extractTokenFromHeader(request: Request): string | undefined {
    const [type, token] = request.headers.authorization?.split(' ') ?? [];
    return type === 'Bearer' ? token : undefined;
  }
}
