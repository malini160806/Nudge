import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { AuthService } from './auth.service.js';
import { Public } from '../../common/decorators/public.decorator.js';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import {
  GoogleLoginSchema,
  LoginSchema,
  RefreshSchema,
  RegisterSchema,
  type GoogleLoginDto,
  type LoginDto,
  type RefreshDto,
  type RegisterDto,
} from './auth.schema.js';
import type { AuthenticatedUser } from './auth.types.js';

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Public()
  @Post('register')
  register(@Body({ schema: RegisterSchema }) body: RegisterDto) {
    return this.auth.register(body);
  }

  @Public()
  @Post('login')
  @HttpCode(200)
  login(@Body({ schema: LoginSchema }) body: LoginDto) {
    return this.auth.login(body);
  }

  @Public()
  @Post('google')
  @HttpCode(200)
  loginWithGoogle(@Body({ schema: GoogleLoginSchema }) body: GoogleLoginDto) {
    return this.auth.loginWithGoogle(body);
  }

  @Public()
  @Post('refresh')
  @HttpCode(200)
  refresh(@Body({ schema: RefreshSchema }) body: RefreshDto) {
    return this.auth.refresh(body.refreshToken);
  }

  @Post('logout')
  @HttpCode(204)
  async logout(@CurrentUser() user: AuthenticatedUser) {
    await this.auth.logout(user.id);
  }
}
