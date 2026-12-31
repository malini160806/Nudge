import { Controller, Get, Post, Body, Query } from '@nestjs/common';
import { z } from 'zod';
import { SyncPushSchema, type SyncPushRequest } from '@nudge/shared';
import { SyncService } from './sync.service.js';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import type { AuthenticatedUser } from '../auth/auth.types.js';

const PullQuerySchema = z.object({ since: z.string().datetime().nullable().optional() });

@Controller('sync')
export class SyncController {
  constructor(private readonly sync: SyncService) {}

  @Post('push')
  push(@CurrentUser() user: AuthenticatedUser, @Body({ schema: SyncPushSchema }) body: SyncPushRequest) {
    return this.sync.push(user.id, body);
  }

  @Get('pull')
  pull(@CurrentUser() user: AuthenticatedUser, @Query({ schema: PullQuerySchema }) query: z.infer<typeof PullQuerySchema>) {
    return this.sync.pull(user.id, query.since ?? null);
  }
}
