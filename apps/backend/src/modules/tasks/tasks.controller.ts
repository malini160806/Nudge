import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { CreateTaskDtoSchema, UpdateTaskDtoSchema, type CreateTaskDto, type UpdateTaskDto } from '@nudge/shared';
import { TasksService } from './tasks.service.js';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import {
  AddSubtaskSchema,
  TaskFilterSchema,
  UpdateSubtaskSchema,
  type TaskFilterDto,
} from './tasks.schema.js';
import { z } from 'zod';
import type { AuthenticatedUser } from '../auth/auth.types.js';

@Controller('tasks')
export class TasksController {
  constructor(private readonly tasks: TasksService) {}

  @Get()
  list(@CurrentUser() user: AuthenticatedUser, @Query({ schema: TaskFilterSchema }) query: TaskFilterDto) {
    return this.tasks.list(user.id, query);
  }

  @Get(':id')
  get(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.tasks.getByIdOrThrow(user.id, id);
  }

  @Post()
  create(@CurrentUser() user: AuthenticatedUser, @Body({ schema: CreateTaskDtoSchema }) body: CreateTaskDto) {
    return this.tasks.create(user.id, body);
  }

  @Patch(':id')
  update(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string, @Body({ schema: UpdateTaskDtoSchema }) body: UpdateTaskDto) {
    return this.tasks.update(user.id, id, body);
  }

  @Post(':id/complete')
  complete(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.tasks.update(user.id, id, { status: 'COMPLETED' });
  }

  @Patch(':id/pin')
  pin(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string, @Body({ schema: z.object({ isPinned: z.boolean() }) }) body: { isPinned: boolean }) {
    return this.tasks.setPinned(user.id, id, body.isPinned);
  }

  @Delete(':id')
  remove(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.tasks.remove(user.id, id);
  }

  @Post(':id/subtasks')
  addSubtask(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string, @Body({ schema: AddSubtaskSchema }) body: { title: string }) {
    return this.tasks.addSubtask(user.id, id, body.title);
  }

  @Patch(':id/subtasks/:subtaskId')
  updateSubtask(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Param('subtaskId') subtaskId: string,
    @Body({ schema: UpdateSubtaskSchema }) body: { title?: string; isCompleted?: boolean; position?: number },
  ) {
    return this.tasks.updateSubtask(user.id, id, subtaskId, body);
  }

  @Delete(':id/subtasks/:subtaskId')
  removeSubtask(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string, @Param('subtaskId') subtaskId: string) {
    return this.tasks.removeSubtask(user.id, id, subtaskId);
  }
}
