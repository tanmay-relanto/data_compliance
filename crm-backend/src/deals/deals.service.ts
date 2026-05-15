import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Deal } from './entities/deal.entity';
import { CreateDealDto } from './dto/create-deal.dto';
import { UpdateDealDto } from './dto/update-deal.dto';

@Injectable()
export class DealsService {
  constructor(
    @InjectRepository(Deal)
    private readonly repo: Repository<Deal>,
  ) {}

  create(dto: CreateDealDto): Promise<Deal> {
    const deal = this.repo.create(dto);
    return this.repo.save(deal);
  }

  findAllByTenant(tenantId: string): Promise<Deal[]> {
    return this.repo.find({
      where: { tenantId },
      relations: ['account'],
      order: { closeDate: 'ASC' },
    });
  }

  findSimpleByTenant(tenantId?: string): Promise<Partial<Deal>[]> {
    if (tenantId) {
      return this.repo.find({
        where: { tenantId },
        select: ['id', 'name'],
      });
    }
    return this.repo.find({
      select: ['id', 'name'],
    });
  }

  async findOne(id: string): Promise<Deal> {
    const deal = await this.repo.findOne({
      where: { id },
      relations: ['account'],
    });
    if (!deal) throw new NotFoundException(`Deal ${id} not found`);
    return deal;
  }

  async update(id: string, dto: UpdateDealDto): Promise<Deal> {
    const deal = await this.findOne(id);
    Object.assign(deal, dto);
    return this.repo.save(deal);
  }

  async remove(id: string): Promise<void> {
    const deal = await this.findOne(id);
    await this.repo.remove(deal);
  }

  async getPipelineStats(tenantId: string) {
    const deals = await this.repo.find({ where: { tenantId } });
    const pipelineValue = deals.reduce((sum, d) => sum + Number(d.value), 0);
    const activeDeals = deals.filter((d) => d.stage !== 'Closed Won' && d.stage !== 'Closed Lost').length;
    const closedWon = deals.filter((d) => d.stage === 'Closed Won');
    const winRate = deals.length > 0 ? Math.round((closedWon.length / deals.length) * 100) : 0;
    const avgDealSize = closedWon.length > 0
      ? Math.round(closedWon.reduce((s, d) => s + Number(d.value), 0) / closedWon.length)
      : 0;
    return { pipelineValue, activeDeals, winRate, avgDealSize };
  }
}
