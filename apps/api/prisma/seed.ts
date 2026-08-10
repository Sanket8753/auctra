import { PrismaClient, RoleName } from '@prisma/client';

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

  await prisma.user.upsert({
    where: { email: 'seller@auctra.local' },
    update: {},
    create: {
      email: 'seller@auctra.local',
      displayName: 'Demo Seller',
      passwordHash: 'development-only-placeholder-not-a-real-password',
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
}

main()
  .then(() => console.log('Database seed completed.'))
  .finally(() => prisma.$disconnect());
