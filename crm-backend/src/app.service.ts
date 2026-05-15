import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Tenant } from './tenants/entities/tenant.entity';

@Injectable()
export class AppService {
  constructor(
    @InjectRepository(Tenant)
    private tenantRepo: Repository<Tenant>,
  ) {}

  async testDbConnection() {
    return this.tenantRepo.find({ order: { createdAt: 'ASC' } });
  }
}