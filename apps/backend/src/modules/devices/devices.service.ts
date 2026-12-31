import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import type { RegisterDeviceDto, UpdateDeviceDto } from './devices.schema.js';

@Injectable()
export class DevicesService {
  constructor(private readonly prisma: PrismaService) {}

  async register(userId: string, dto: RegisterDeviceDto) {
    if (dto.pushToken) {
      return this.prisma.device.upsert({
        where: { userId_pushToken: { userId, pushToken: dto.pushToken } },
        update: { ...dto, lastSeenAt: new Date() },
        create: { userId, ...dto, lastSeenAt: new Date() },
      });
    }
    return this.prisma.device.create({ data: { userId, ...dto, lastSeenAt: new Date() } });
  }

  async update(userId: string, deviceId: string, dto: UpdateDeviceDto) {
    return this.prisma.device.update({
      where: { id: deviceId },
      data: { ...dto, lastSeenAt: new Date() },
    });
  }

  list(userId: string) {
    return this.prisma.device.findMany({ where: { userId } });
  }
}
