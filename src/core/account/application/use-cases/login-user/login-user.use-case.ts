import { IUseCase } from '../../../../shared/application/use-case.interface';
import { AuthenticationError } from '../../../../shared/domain/errors/authentication.error';
import { ForbiddenError } from '../../../../shared/domain/errors/forbidden.error';
import { DomainEventMediator } from '../../../../shared/domain/events/domain-event-mediator';
import { UserEmail } from '../../../../shared/domain/value-objects/user-email.vo';
import { PasswordHasher } from '../../gateways/password-hasher.gateway';
import { JwtTokenManager } from '../../gateways/jwt-token-manager.gateway';
import { IUserRepository } from '../../../domain/user.repository';
import { LoginUserInput } from './login-user.input';
import { LoginUserOutput } from './login-user.output';

export class LoginUserUseCase
  implements IUseCase<LoginUserInput, LoginUserOutput>
{
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly passwordHasher: PasswordHasher,
    private readonly jwtTokenManager: JwtTokenManager,
    private readonly domainEventMediator: DomainEventMediator,
  ) {}

  async execute(input: LoginUserInput): Promise<LoginUserOutput> {
    const email = new UserEmail(input.email);
    const user = await this.userRepository.findByEmail(email);

    if (!user) {
      throw new AuthenticationError('Invalid credentials');
    }

    const isPasswordValid = await this.passwordHasher.compare(
      input.password,
      user.password.value,
    );

    if (!isPasswordValid) {
      throw new AuthenticationError('Invalid credentials');
    }

    if (!user.is_email_verified) {
      throw new ForbiddenError('Email not verified');
    }

    const loggedInAt = new Date();
    user.markLoggedIn(loggedInAt);
    await this.userRepository.update(user);

    const payload = {
      sub: user.user_id.id,
      email: user.email.value,
      name: user.name.value,
      is_email_verified: user.is_email_verified,
    };

    const accessToken = await this.jwtTokenManager.signAccessToken({
      payload,
    });
    const refreshToken = await this.jwtTokenManager.signRefreshToken({
      payload,
    });

    await this.domainEventMediator.publish(user);
    await this.domainEventMediator.publishIntegrationEvents(user);

    return {
      user: {
        id: user.user_id.id,
        name: user.name.value,
        email: user.email.value,
        is_email_verified: user.is_email_verified,
      },
      access_token: accessToken.token,
      refresh_token: refreshToken.token,
      expires_in: accessToken.expires_in,
    };
  }
}
