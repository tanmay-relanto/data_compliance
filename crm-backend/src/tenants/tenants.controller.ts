import { Controller, Get } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Tenant } from './entities/tenant.entity';

@Controller('tenants')
export class TenantsController {
  constructor(
    @InjectRepository(Tenant)
    private readonly tenantRepo: Repository<Tenant>,
  ) {}

  @Get('context')
  async getContext(): Promise<Tenant> {
    const tenant = await this.tenantRepo.findOne({ where: {}, order: { createdAt: 'ASC' } });
    if (!tenant) {
      throw new Error('No tenant found in database');
    }
    return tenant;
  }
}
