import type { Prisma } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';

export type PrismaClientOptionsWithOptionalPool = {
  options: Prisma.PrismaClientOptions;
  pool?: Pool;
};

export function createPrismaClientOptions(databaseUrl: string, nodeEnv: string) {
  const log: Prisma.LogLevel[] =
    nodeEnv === 'development' ? ['warn', 'error'] : ['error'];

  if (databaseUrl.startsWith('prisma+postgres://') || databaseUrl.startsWith('prisma://')) {
    const options: Prisma.PrismaClientOptions = {
      accelerateUrl: databaseUrl,
      log,
    };
    return { options } satisfies PrismaClientOptionsWithOptionalPool;
  }

  const pool = new Pool({ connectionString: databaseUrl });
  const adapter = new PrismaPg(pool);

  const options: Prisma.PrismaClientOptions = {
    adapter,
    log,
  };

  return { options, pool } satisfies PrismaClientOptionsWithOptionalPool;
}
