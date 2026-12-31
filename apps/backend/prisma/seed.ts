import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

const DEFAULT_CATEGORIES: Array<{ name: string; color: string; icon: string }> = [
  { name: 'Personal', color: '#128C7E', icon: 'user' },
  { name: 'Work', color: '#075E54', icon: 'briefcase' },
  { name: 'Academic', color: '#2563EB', icon: 'graduation-cap' },
  { name: 'Health', color: '#22C55E', icon: 'heart-pulse' },
  { name: 'Finance', color: '#F59E0B', icon: 'wallet' },
  { name: 'Shopping', color: '#EC4899', icon: 'shopping-cart' },
  { name: 'Meetings', color: '#8B5CF6', icon: 'users' },
  { name: 'Development', color: '#0EA5E9', icon: 'code' },
  { name: 'Others', color: '#74847E', icon: 'tag' },
];

async function main() {
  // Postgres treats NULL as distinct in unique constraints, so userId=null rows
  // can't rely on @@unique([userId, name]) for idempotency — check explicitly instead.
  for (const cat of DEFAULT_CATEGORIES) {
    const existing = await prisma.category.findFirst({
      where: { userId: null, name: cat.name },
    });
    if (!existing) {
      await prisma.category.create({ data: { ...cat, userId: null, isDefault: true } });
    }
  }
  console.log(`Seeded ${DEFAULT_CATEGORIES.length} default categories.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
