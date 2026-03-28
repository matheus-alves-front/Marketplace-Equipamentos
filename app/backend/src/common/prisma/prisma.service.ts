import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import { AppConfigService } from '../configs/app-config.service';
import { createPrismaClientOptions } from './prisma-client-options';
import type { Pool } from 'pg';

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  private readonly pool?: Pool;

  constructor(config: AppConfigService) {
    const { options, pool } = createPrismaClientOptions(
      config.databaseUrl,
      config.nodeEnv,
    );
    super(options);
    this.pool = pool;
  }

  async onModuleInit() {
    await this.$connect();
  }

  async onModuleDestroy() {
    await this.$disconnect();
    await this.pool?.end();
  }
}
