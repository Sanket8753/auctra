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
  const demoBuyerPasswordHash = await bcrypt.hash('Buyer@123', 12);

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
    update: { passwordHash: demoBuyerPasswordHash },
    create: {
      email: 'buyer@auctra.local',
      displayName: 'Demo Buyer',
      passwordHash: demoBuyerPasswordHash,
      roleId: roleByName.get(RoleName.BUYER)!,
    },
  });

  const bidderRecords = await Promise.all(
    [
      ['maya@auctra.local', 'Maya Patel'],
      ['arjun@auctra.local', 'Arjun Shah'],
      ['neha@auctra.local', 'Neha Kapoor'],
    ].map(([email, displayName]) =>
      prisma.user.upsert({
        where: { email },
        update: {},
        create: {
          email,
          displayName,
          passwordHash: demoBuyerPasswordHash,
          roleId: roleByName.get(RoleName.BUYER)!,
        },
      }),
    ),
  );

  const demoSeller = await prisma.user.findUniqueOrThrow({
    where: { email: 'seller@auctra.local' },
  });
  const now = new Date();
  const liveStartsAt = new Date(now.getTime() - 10 * 60 * 1000);
  const liveEndsAt = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  const scheduledStartsAt = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  const scheduledEndsAt = new Date(now.getTime() + 48 * 60 * 60 * 1000);
  const liveEndsLater = new Date(now.getTime() + 6 * 60 * 60 * 1000);

  const samples = [
    {
      title: 'Vintage Camera Collection',
      description:
        'A carefully maintained collection of vintage film cameras with original lenses and carrying case.',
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
      title: 'Mid-Century Brass Floor Lamp',
      description:
        'A restored brass floor lamp with an original weighted base and a freshly re-lined linen shade.',
      category: 'Home & Design',
      startingPrice: 4200,
      reservePrice: 6000,
      currentPrice: 4200,
      minimumIncrement: 200,
      status: 'LIVE' as const,
      startsAt: liveStartsAt,
      endsAt: liveEndsLater,
    },
    {
      title: 'Signed Cricket Memorabilia Set',
      description:
        'A framed signed cricket bat and match programme with provenance notes from the original collector.',
      category: 'Sports memorabilia',
      startingPrice: 7500,
      reservePrice: 10500,
      currentPrice: 7500,
      minimumIncrement: 250,
      status: 'LIVE' as const,
      startsAt: liveStartsAt,
      endsAt: liveEndsAt,
    },
    {
      title: 'Limited Edition Art Print',
      description:
        'A numbered archival art print in excellent condition, professionally mounted and ready to frame.',
      category: 'Art',
      startingPrice: 3000,
      reservePrice: 4500,
      currentPrice: 3000,
      minimumIncrement: 150,
      status: 'PENDING_REVIEW' as const,
      startsAt: null,
      endsAt: null,
    },
    {
      title: 'Teak Reading Chair',
      description:
        'A comfortable vintage teak reading chair with recently renewed upholstery and solid joinery.',
      category: 'Furniture',
      startingPrice: 9000,
      reservePrice: 13000,
      currentPrice: 9000,
      minimumIncrement: 500,
      status: 'PENDING_REVIEW' as const,
      startsAt: null,
      endsAt: null,
    },
    {
      title: 'Mechanical Watch Collection',
      description:
        'A two-watch mechanical collection with service records, original straps, and presentation cases.',
      category: 'Collectibles',
      startingPrice: 16000,
      reservePrice: 22000,
      currentPrice: 16000,
      minimumIncrement: 500,
      status: 'APPROVED' as const,
      startsAt: null,
      endsAt: null,
    },
    {
      title: 'Studio Pottery Vase',
      description:
        'A hand-thrown studio pottery vase with a textured glaze and artist stamp on its base.',
      category: 'Art',
      startingPrice: 2800,
      reservePrice: 4000,
      currentPrice: 2800,
      minimumIncrement: 100,
      status: 'APPROVED' as const,
      startsAt: null,
      endsAt: null,
    },
    {
      title: 'Handcrafted Walnut Desk',
      description:
        'A solid walnut writing desk with three drawers, hand-finished surface, and a classic contemporary design.',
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
    const existing = await prisma.auction.findFirst({
      where: { title: sample.title, sellerId: demoSeller.id },
    });
    if (!existing)
      await prisma.auction.create({
        data: { ...sample, sellerId: demoSeller.id },
      });
  }

  const liveSamples = await prisma.auction.findMany({
    where: {
      sellerId: demoSeller.id,
      status: 'LIVE',
      title: {
        in: samples
          .filter((sample) => sample.status === 'LIVE')
          .map((sample) => sample.title),
      },
    },
  });
  for (const [index, auction] of liveSamples.entries()) {
    const bidCount = await prisma.bid.count({
      where: { auctionId: auction.id },
    });
    if (bidCount > 0) continue;
    const first = bidderRecords[index % bidderRecords.length];
    const second = bidderRecords[(index + 1) % bidderRecords.length];
    const firstAmount =
      Number(auction.startingPrice) + Number(auction.minimumIncrement);
    const secondAmount = firstAmount + Number(auction.minimumIncrement);
    await prisma.$transaction([
      prisma.bid.create({
        data: {
          auctionId: auction.id,
          bidderId: first.id,
          amount: firstAmount,
        },
      }),
      prisma.bid.create({
        data: {
          auctionId: auction.id,
          bidderId: second.id,
          amount: secondAmount,
        },
      }),
      prisma.auction.update({
        where: { id: auction.id },
        data: { currentPrice: secondAmount },
      }),
    ]);
  }
}

main()
  .then(() => console.log('Database seed completed.'))
  .finally(() => prisma.$disconnect());
