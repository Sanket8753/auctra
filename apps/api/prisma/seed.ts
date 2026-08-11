import { PrismaClient, RoleName } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const roles = await Promise.all(
    Object.values(RoleName).map((name) =>
      prisma.role.upsert({
        where: { name },
        update: {},
        create: { name },
      }),
    ),
  );

  const roleByName = new Map(roles.map((role) => [role.name, role.id]));
  const adminPasswordHash = await bcrypt.hash('Admin@123', 12);
  const demoSellerPasswordHash = await bcrypt.hash('Seller@123', 12);

  await prisma.user.upsert({
    where: { email: 'admin@auctra.local' },
    update: {},
    create: {
      email: 'admin@auctra.local',
      displayName: 'Local Admin',
      passwordHash: adminPasswordHash,
      roleId: roleByName.get(RoleName.ADMIN)!,
    },
  });

  await prisma.user.upsert({
    where: { email: 'seller@auctra.local' },
    update: { passwordHash: demoSellerPasswordHash },
    create: {
      email: 'seller@auctra.local',
      displayName: 'Demo Seller',
      passwordHash: demoSellerPasswordHash,
      roleId: roleByName.get(RoleName.SELLER)!,
    },
  });

  await prisma.user.upsert({
    where: { email: 'buyer@auctra.local' },
    update: {},
    create: {
      email: 'buyer@auctra.local',
      displayName: 'Demo Buyer',
      passwordHash: 'development-only-placeholder-not-a-real-password',
      roleId: roleByName.get(RoleName.BUYER)!,
    },
  });

  const demoSeller = await prisma.user.findUniqueOrThrow({ where: { email: 'seller@auctra.local' } });
  const now = new Date();
  const liveStartsAt = new Date(now.getTime() - 10 * 60 * 1000);
  const liveEndsAt = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  const scheduledStartsAt = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  const scheduledEndsAt = new Date(now.getTime() + 48 * 60 * 60 * 1000);

  const samples = [
    {
      title: 'Vintage Camera Collection',
      description: 'A carefully maintained collection of vintage film cameras with original lenses and carrying case.',
      category: 'Collectibles',
      startingPrice: 5000,
      reservePrice: 8500,
      currentPrice: 5000,
      minimumIncrement: 250,
      status: 'LIVE' as const,
      startsAt: liveStartsAt,
      endsAt: liveEndsAt,
    },
    {
      title: 'Handcrafted Walnut Desk',
      description: 'A solid walnut writing desk with three drawers, hand-finished surface, and a classic contemporary design.',
      category: 'Furniture',
      startingPrice: 12000,
      reservePrice: 18000,
      currentPrice: 12000,
      minimumIncrement: 500,
      status: 'SCHEDULED' as const,
      startsAt: scheduledStartsAt,
      endsAt: scheduledEndsAt,
    },
  ];

  for (const sample of samples) {
    const existing = await prisma.auction.findFirst({ where: { title: sample.title, sellerId: demoSeller.id } });
    if (!existing) await prisma.auction.create({ data: { ...sample, sellerId: demoSeller.id } });
  }
}

main()
  .then(() => console.log('Database seed completed.'))
  .finally(() => prisma.$disconnect());
