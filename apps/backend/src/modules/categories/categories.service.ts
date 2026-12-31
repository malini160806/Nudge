import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';

@Injectable()
export class CategoriesService {
  constructor(private readonly prisma: PrismaService) {}

  /** Default (global) categories plus this user's custom ones. */
  list(userId: string) {
    return this.prisma.category.findMany({
      where: { OR: [{ userId: null }, { userId }] },
      orderBy: [{ isDefault: 'desc' }, { name: 'asc' }],
    });
  }

  create(userId: string, name: string, color?: string, icon?: string) {
    return this.prisma.category.create({
      data: { userId, name, color, icon, isDefault: false },
    });
  }

  /** Finds a category by case-insensitive name for this user, creating a custom one if none match. */
  async findOrCreateByName(userId: string, name: string) {
    const existing = await this.prisma.category.findFirst({
      where: {
        OR: [{ userId: null }, { userId }],
        name: { equals: name, mode: 'insensitive' },
      },
    });
    if (existing) return existing;
    return this.create(userId, name);
  }
}
