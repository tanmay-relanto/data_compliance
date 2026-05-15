import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Interaction, ComplianceStatus } from './entities/interaction.entity';
import { CreateInteractionDto } from './dto/create-interaction.dto';
import { UpdateInteractionDto } from './dto/update-interaction.dto';

@Injectable()
export class InteractionsService {
  constructor(
    @InjectRepository(Interaction)
    private readonly repo: Repository<Interaction>,
  ) {}

  create(dto: CreateInteractionDto): Promise<Interaction> {
    const interaction = this.repo.create(dto);
    return this.repo.save(interaction);
  }

  findAllByTenant(tenantId: string, type?: string, complianceStatus?: string): Promise<Interaction[]> {
    const where: Record<string, string> = { tenantId };
    if (type) where.type = type;
    if (complianceStatus) where.complianceStatus = complianceStatus;
    return this.repo.find({
      where,
      relations: ['account', 'contact', 'deal'],
      order: { timestamp: 'DESC' },
    });
  }

  async findOne(id: string): Promise<Interaction> {
    const interaction = await this.repo.findOne({
      where: { id },
      relations: ['account', 'contact', 'deal'],
    });
    if (!interaction) throw new NotFoundException(`Interaction ${id} not found`);
    return interaction;
  }

  async update(id: string, dto: UpdateInteractionDto): Promise<Interaction> {
    const interaction = await this.findOne(id);
    Object.assign(interaction, dto);
    return this.repo.save(interaction);
  }

  async remove(id: string): Promise<void> {
    const interaction = await this.findOne(id);
    await this.repo.remove(interaction);
  }

  async getRecentForDashboard(tenantId: string, limit = 5): Promise<Interaction[]> {
    return this.repo.find({
      where: { tenantId },
      relations: ['account', 'contact'],
      order: { timestamp: 'DESC' },
      take: limit,
    });
  }

  async getComplianceFlagCount(tenantId: string): Promise<number> {
    return this.repo.count({
      where: [
        { tenantId, complianceStatus: ComplianceStatus.FLAGGED },
        { tenantId, complianceStatus: ComplianceStatus.BLOCKED },
      ],
    });
  }

  async getInteractionCountThisMonth(tenantId: string): Promise<number> {
    const start = new Date();
    start.setDate(1);
    start.setHours(0, 0, 0, 0);
    return this.repo
      .createQueryBuilder('i')
      .where('i.tenantId = :tenantId', { tenantId })
      .andWhere('i.timestamp >= :start', { start })
      .getCount();
  }
}
