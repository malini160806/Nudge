import { Body, Controller, Get, Post } from '@nestjs/common';
import { z } from 'zod';
import { CategoriesService } from './categories.service.js';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import type { AuthenticatedUser } from '../auth/auth.types.js';

const CreateCategorySchema = z.object({
  name: z.string().min(1).max(50),
  color: z.string().max(20).optional(),
  icon: z.string().max(30).optional(),
});

@Controller('categories')
export class CategoriesController {
  constructor(private readonly categories: CategoriesService) {}

  @Get()
  list(@CurrentUser() user: AuthenticatedUser) {
    return this.categories.list(user.id);
  }

  @Post()
  create(@CurrentUser() user: AuthenticatedUser, @Body({ schema: CreateCategorySchema }) body: z.infer<typeof CreateCategorySchema>) {
    return this.categories.create(user.id, body.name, body.color, body.icon);
  }
}
