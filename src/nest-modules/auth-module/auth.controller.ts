import {
  Body,
  Controller,
  Get,
  Logger,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from './auth.guard';
import { RegisterUserDto } from './dto/register-user.dto';
import { LoginUserDto } from './dto/login-user.dto';
import { VerifyEmailDto } from './dto/verify-email.dto';
import { RefreshTokenDto } from './dto/refresh-token.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { RegisterUserUseCase } from '../../core/account/application/use-cases/register-user/register-user.use-case';
import { VerifyEmailUseCase } from '../../core/account/application/use-cases/verify-email/verify-email.use-case';
import { LoginUserUseCase } from '../../core/account/application/use-cases/login-user/login-user.use-case';
import { RefreshTokenUseCase } from '../../core/account/application/use-cases/refresh-token/refresh-token.use-case';
import { ForgotPasswordUseCase } from '../../core/account/application/use-cases/forgot-password/forgot-password.use-case';
import { ResetPasswordUseCase } from '../../core/account/application/use-cases/reset-password/reset-password.use-case';
import { GetAuthenticatedProfileUseCase } from '../../core/account/application/use-cases/get-authenticated-profile/get-authenticated-profile.use-case';
import { Request } from 'express';
import { randomUUID } from 'crypto';
import { AuthPresenter } from './presenters/auth.presenter';

@Controller('auth')
export class AuthController {
  private readonly logger = new Logger(AuthController.name);

  constructor(
    private readonly registerUserUseCase: RegisterUserUseCase,
    private readonly verifyEmailUseCase: VerifyEmailUseCase,
    private readonly loginUserUseCase: LoginUserUseCase,
    private readonly refreshTokenUseCase: RefreshTokenUseCase,
    private readonly forgotPasswordUseCase: ForgotPasswordUseCase,
    private readonly resetPasswordUseCase: ResetPasswordUseCase,
    private readonly getAuthenticatedProfileUseCase: GetAuthenticatedProfileUseCase,
  ) {}

  @Post('register')
  async register(@Body() body: RegisterUserDto, @Req() req: Request) {
    const context = this.buildLogContext(req, { email: body.email });
    this.logger.log({ message: 'register.request', ...context });
    const output = await this.registerUserUseCase.execute(body);
    this.logger.log({
      message: 'register.success',
      ...context,
      userId: output.user.id,
    });
    return AuthPresenter.presentRegistration(output);
  }

  @Post('verify-email')
  async verifyEmail(@Body() body: VerifyEmailDto, @Req() req: Request) {
    const context = this.buildLogContext(req);
    this.logger.log({ message: 'verify-email.request', ...context });
    const output = await this.verifyEmailUseCase.execute(body);
    this.logger.log({
      message: 'verify-email.success',
      ...context,
      userId: output.user.id,
    });
    return output;
  }

  @Post('login')
  async login(@Body() body: LoginUserDto, @Req() req: Request) {
    const context = this.buildLogContext(req, { email: body.email });
    this.logger.log({ message: 'login.request', ...context });
    const output = await this.loginUserUseCase.execute(body);
    this.logger.log({
      message: 'login.success',
      ...context,
      userId: output.user.id,
    });
    return AuthPresenter.presentLogin(output);
  }

  @Post('refresh')
  async refresh(@Body() body: RefreshTokenDto, @Req() req: Request) {
    const context = this.buildLogContext(req);
    this.logger.log({ message: 'refresh.request', ...context });
    const output = await this.refreshTokenUseCase.execute(body);
    this.logger.log({ message: 'refresh.success', ...context });
    return AuthPresenter.presentTokens(output);
  }

  @Post('forgot-password')
  async forgotPassword(@Body() body: ForgotPasswordDto, @Req() req: Request) {
    const context = this.buildLogContext(req, { email: body.email });
    this.logger.log({ message: 'forgot-password.request', ...context });
    await this.forgotPasswordUseCase.execute(body);
    return { message: 'If the email exists, a reset link has been sent.' };
  }

  @Post('reset-password')
  async resetPassword(@Body() body: ResetPasswordDto, @Req() req: Request) {
    const context = this.buildLogContext(req);
    this.logger.log({ message: 'reset-password.request', ...context });
    await this.resetPasswordUseCase.execute(body);
    this.logger.log({ message: 'reset-password.success', ...context });
    return { message: 'Password updated successfully.' };
  }

  @UseGuards(AuthGuard)
  @Get('me')
  async me(@Req() req: Request) {
    const user = req['user'] as { sub: string };
    const context = this.buildLogContext(req, { userId: user?.sub });
    this.logger.log({ message: 'profile.request', ...context });
    return this.getAuthenticatedProfileUseCase.execute({
      user_id: user.sub,
    });
  }

  private buildLogContext(req: Request, extra: Record<string, unknown> = {}) {
    const requestId =
      (req.headers['x-request-id'] as string | undefined) ?? randomUUID();
    const ip = req.ip ?? req.socket?.remoteAddress;
    return {
      requestId,
      ip,
      userAgent: req.headers['user-agent'],
      ...extra,
    };
  }
}
