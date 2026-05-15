import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Account } from './entities/account.entity';
import { CreateAccountDto } from './dto/create-account.dto';
import { UpdateAccountDto } from './dto/update-account.dto';

@Injectable()
export class AccountsService {
  constructor(
    @InjectRepository(Account)
    private readonly repo: Repository<Account>,
  ) {}

  create(dto: CreateAccountDto): Promise<Account> {
    const account = this.repo.create(dto);
    return this.repo.save(account);
  }

  findAllByTenant(tenantId: string): Promise<Account[]> {
    return this.repo.find({
      where: { tenantId },
      relations: ['contacts', 'deals', 'interactions'],
      order: { createdAt: 'DESC' },
    });
  }

  async findOne(id: string): Promise<Account> {
    const account = await this.repo.findOne({
      where: { id },
      relations: ['contacts', 'deals', 'interactions'],
    });
    if (!account) throw new NotFoundException(`Account ${id} not found`);
    return account;
  }

  async update(id: string, dto: UpdateAccountDto): Promise<Account> {
    const account = await this.findOne(id);
    Object.assign(account, dto);
    return this.repo.save(account);
  }

  async remove(id: string): Promise<void> {
    const account = await this.findOne(id);
    await this.repo.remove(account);
  }

  async getDashboardStats(tenantId: string) {
    const accounts = await this.repo.find({ where: { tenantId } });
    const totalARR = accounts.reduce((sum, a) => sum + Number(a.arr), 0);
    const atRisk = accounts.filter((a) => a.healthScore < 60).length;
    return {
      totalAccounts: accounts.length,
      totalARR,
      atRiskAccounts: atRisk,
    };
  }
}
