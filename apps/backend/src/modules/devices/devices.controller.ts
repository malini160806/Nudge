import { Body, Controller, Get, Param, Patch, Post } from '@nestjs/common';
import { DevicesService } from './devices.service.js';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { RegisterDeviceSchema, UpdateDeviceSchema, type RegisterDeviceDto, type UpdateDeviceDto } from './devices.schema.js';
import type { AuthenticatedUser } from '../auth/auth.types.js';

@Controller('devices')
export class DevicesController {
  constructor(private readonly devices: DevicesService) {}

  @Get()
  list(@CurrentUser() user: AuthenticatedUser) {
    return this.devices.list(user.id);
  }

  @Post()
  register(@CurrentUser() user: AuthenticatedUser, @Body({ schema: RegisterDeviceSchema }) body: RegisterDeviceDto) {
    return this.devices.register(user.id, body);
  }

  @Patch(':id')
  update(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string, @Body({ schema: UpdateDeviceSchema }) body: UpdateDeviceDto) {
    return this.devices.update(user.id, id, body);
  }
}
