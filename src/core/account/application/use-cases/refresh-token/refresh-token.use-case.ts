import { IUseCase } from '../../../../shared/application/use-case.interface';
import { AuthenticationError } from '../../../../shared/domain/errors/authentication.error';
import { DomainEventMediator } from '../../../../shared/domain/events/domain-event-mediator';
import { JwtTokenManager } from '../../gateways/jwt-token-manager.gateway';
import { IUserRepository } from '../../../domain/user.repository';
import { UserId } from '../../../domain/user.aggregate';
import { RefreshTokenInput } from './refresh-token.input';
import { RefreshTokenOutput } from './refresh-token.output';

export class RefreshTokenUseCase
  implements IUseCase<RefreshTokenInput, RefreshTokenOutput>
{
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly jwtTokenManager: JwtTokenManager,
    private readonly domainEventMediator: DomainEventMediator,
  ) {}

  async execute(input: RefreshTokenInput): Promise<RefreshTokenOutput> {
    try {
      const payload = await this.jwtTokenManager.verifyRefreshToken(
        input.refresh_token,
      );

      const user = await this.userRepository.findById(
        new UserId(payload.sub as string),
      );

      if (!user || !user.is_email_verified) {
        throw new AuthenticationError('Invalid token');
      }

      const newPayload = {
        sub: user.user_id.id,
        email: user.email.value,
        name: user.name.value,
        is_email_verified: user.is_email_verified,
      };

      const accessToken = await this.jwtTokenManager.signAccessToken({
        payload: newPayload,
      });
      const refreshToken = await this.jwtTokenManager.signRefreshToken({
        payload: newPayload,
      });

      await this.domainEventMediator.publish(user);
      await this.domainEventMediator.publishIntegrationEvents(user);

      return {
        access_token: accessToken.token,
        refresh_token: refreshToken.token,
        expires_in: accessToken.expires_in,
      };
    } catch (error) {
      throw new AuthenticationError('Invalid token');
    }
  }
}
