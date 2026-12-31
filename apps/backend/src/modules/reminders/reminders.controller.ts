import { Body, Controller, Param, Patch, Post } from '@nestjs/common';
import { z } from 'zod';
import { RemindersService } from './reminders.service.js';

const SnoozeSchema = z.object({ minutes: z.union([z.literal(5), z.literal(10), z.literal(30)]) });

@Controller('reminders')
export class RemindersController {
  constructor(private readonly reminders: RemindersService) {}

  @Patch(':id/snooze')
  snooze(@Param('id') id: string, @Body({ schema: SnoozeSchema }) body: { minutes: 5 | 10 | 30 }) {
    return this.reminders.snooze(id, body.minutes);
  }

  @Post(':id/cancel')
  cancel(@Param('id') id: string) {
    return this.reminders.cancelOne(id);
  }
}
