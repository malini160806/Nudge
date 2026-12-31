import { Module } from '@nestjs/common';
import { TasksController } from './tasks.controller.js';
import { TasksService } from './tasks.service.js';
import { TaskActivityService } from './task-activity.service.js';
import { CategoriesModule } from '../categories/categories.module.js';
import { RemindersModule } from '../reminders/reminders.module.js';
import { RecurrenceModule } from '../recurrence/recurrence.module.js';

@Module({
  imports: [CategoriesModule, RemindersModule, RecurrenceModule],
  controllers: [TasksController],
  providers: [TasksService, TaskActivityService],
  exports: [TasksService, TaskActivityService],
})
export class TasksModule {}
