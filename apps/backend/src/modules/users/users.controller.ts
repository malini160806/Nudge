import { Body, Controller, Get, Patch } from '@nestjs/common';
import { UsersService } from './users.service.js';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { UpdatePreferenceSchema, UpdateProfileSchema, type UpdatePreferenceDto, type UpdateProfileDto } from './users.schema.js';
import type { AuthenticatedUser } from '../auth/auth.types.js';

@Controller('users/me')
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Get()
  getMe(@CurrentUser() user: AuthenticatedUser) {
    return this.users.getMe(user.id);
  }

  @Patch()
  updateProfile(@CurrentUser() user: AuthenticatedUser, @Body({ schema: UpdateProfileSchema }) body: UpdateProfileDto) {
    return this.users.updateProfile(user.id, body);
  }

  @Get('preferences')
  getPreference(@CurrentUser() user: AuthenticatedUser) {
    return this.users.getPreference(user.id);
  }

  @Patch('preferences')
  updatePreference(
    @CurrentUser() user: AuthenticatedUser,
    @Body({ schema: UpdatePreferenceSchema }) body: UpdatePreferenceDto,
  ) {
    return this.users.updatePreference(user.id, body);
  }
}
