import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';
import { createPrismaClientOptions } from '../src/common/prisma/prisma-client-options';

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error('DATABASE_URL não definido.');
}

const { options, pool } = createPrismaClientOptions(databaseUrl, process.env.NODE_ENV ?? 'development');
const prisma = new PrismaClient(options);

async function main() {
  const categories = [
    'Iluminação',
    'Som',
    'Estruturas',
    'Mobiliário',
    'Painéis LED',
  ];

  for (const name of categories) {
    const slug = name
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');

    await prisma.equipmentCategory.upsert({
      where: { slug },
      create: { name, slug, active: true },
      update: { name },
    });
  }

  const supplierEmail = 'supplier@local.dev';
  const clientEmail = 'client@local.dev';
  const passwordHash = await bcrypt.hash('dev123456', 12);

  const supplier = await prisma.account.upsert({
    where: { email: supplierEmail },
    create: {
      email: supplierEmail,
      passwordHash,
      status: 'ACTIVE',
      identityDocument: {
        create: {
          personType: 'PJ',
          cpfCnpj: '11222333000199',
          legalName: 'Fornecedor Demo LTDA',
          tradeName: 'Fornecedor Demo',
        },
      },
      profile: {
        create: { role: 'SUPPLIER' },
      },
      supplierCompany: {
        create: {
          companyName: 'Fornecedor Demo',
          description: 'Fornecedor exemplo para desenvolvimento.',
          serviceRegion: 'São Paulo - SP',
          eventTypes: ['casamento', 'corporativo'],
          operationalRules: 'Retirada e entrega sob consulta.',
          profileCompletionStatus: 'COMPLETE',
        },
      },
    },
    update: {},
    include: { supplierCompany: true },
  });

  const client = await prisma.account.upsert({
    where: { email: clientEmail },
    create: {
      email: clientEmail,
      passwordHash,
      status: 'ACTIVE',
      identityDocument: {
        create: {
          personType: 'PF',
          cpfCnpj: '11122233344',
          legalName: 'Cliente Demo',
        },
      },
      profile: {
        create: { role: 'CLIENT' },
      },
    },
    update: {},
  });

  const anyCategory = await prisma.equipmentCategory.findFirst({
    where: { active: true },
    orderBy: { createdAt: 'asc' },
  });

  if (supplier.supplierCompany && anyCategory) {
    const equipment = await prisma.equipment.create({
      data: {
        supplierCompanyId: supplier.supplierCompany.id,
        categoryId: anyCategory.id,
        name: 'Kit Som + Microfone (Demo)',
        technicalDescription: 'Kit de som para eventos pequenos (demo).',
        dailyPrice: 25000,
        requiresOperator: false,
        region: 'São Paulo - SP',
        status: 'ACTIVE',
        photoCount: 3,
        minPhotosOk: true,
        media: {
          create: [
            { type: 'PHOTO', url: 'https://picsum.photos/seed/1/800/600' },
            { type: 'PHOTO', url: 'https://picsum.photos/seed/2/800/600' },
            { type: 'PHOTO', url: 'https://picsum.photos/seed/3/800/600' },
          ],
        },
      },
    });

    await prisma.favorites.upsert({
      where: {
        clientAccountId_equipmentId: {
          clientAccountId: client.id,
          equipmentId: equipment.id,
        },
      },
      create: { clientAccountId: client.id, equipmentId: equipment.id },
      update: {},
    });
  }
}

main()
  .then(async () => {
    await prisma.$disconnect();
    await pool?.end();
  })
  .catch(async (e) => {
    // eslint-disable-next-line no-console
    console.error(e);
    await prisma.$disconnect();
    await pool?.end();
    process.exit(1);
  });
