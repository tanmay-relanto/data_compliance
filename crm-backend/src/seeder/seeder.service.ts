import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Tenant } from '../tenants/entities/tenant.entity';
import { Account, AccountStage } from '../accounts/entities/account.entity';
import { Deal, DealStage } from '../deals/entities/deal.entity';
import { Interaction, InteractionType, Sentiment, ComplianceStatus } from '../interactions/entities/interaction.entity';

@Injectable()
export class SeederService implements OnModuleInit {
  constructor(
    @InjectRepository(Tenant)
    private readonly tenantRepo: Repository<Tenant>,
    @InjectRepository(Account)
    private readonly accountRepo: Repository<Account>,
    @InjectRepository(Deal)
    private readonly dealRepo: Repository<Deal>,
    @InjectRepository(Interaction)
    private readonly interactionRepo: Repository<Interaction>,
  ) {}

  async onModuleInit() {
    const existing = await this.tenantRepo.findOne({ where: { name: 'Acme Corp' } });
    if (existing) return;

    const tenant = await this.tenantRepo.save(
      this.tenantRepo.create({ name: 'Acme Corp', plan: 'Enterprise', region: 'us-east-1' }),
    );

    const [acc1, acc2] = await this.accountRepo.save([
      this.accountRepo.create({
        tenantId: tenant.id,
        name: 'NovaTech Solutions',
        industry: 'SaaS',
        arr: 240000,
        stage: AccountStage.CUSTOMER,
        website: 'novatech.io',
        healthScore: 87,
      }),
      this.accountRepo.create({
        tenantId: tenant.id,
        name: 'BrightWave Media',
        industry: 'Media',
        arr: 180000,
        stage: AccountStage.NEGOTIATION,
        website: 'brightwave.co',
        healthScore: 62,
      }),
    ]);

    const [deal1, deal2, deal3] = await this.dealRepo.save([
      this.dealRepo.create({
        tenantId: tenant.id,
        accountId: acc1.id,
        name: 'NovaTech Platform Expansion',
        value: 85000,
        stage: DealStage.PROPOSAL_SENT,
        closeDate: '2026-06-30',
        probability: 75,
        owner: 'Alex Turner',
      }),
      this.dealRepo.create({
        tenantId: tenant.id,
        accountId: acc2.id,
        name: 'BrightWave Annual Renewal',
        value: 180000,
        stage: DealStage.NEGOTIATION,
        closeDate: '2026-05-31',
        probability: 60,
        owner: 'Maria Gomez',
      }),
      this.dealRepo.create({
        tenantId: tenant.id,
        accountId: acc1.id,
        name: 'NovaTech Add-On Modules',
        value: 45000,
        stage: DealStage.DISCOVERY,
        closeDate: '2026-07-31',
        probability: 30,
        owner: 'Sam Liu',
      }),
    ]);

    try {
      await this.interactionRepo.save([
        this.interactionRepo.create({
          tenantId: tenant.id,
          accountId: acc1.id,
          dealId: deal1.id,
          type: InteractionType.CALL,
          source: 'Zoom',
          title: 'NovaTech Platform Expansion — Discovery Call',
          summary: 'Discussed Q3 expansion plans. High intent signal detected.',
          duration: 45,
          timestamp: new Date('2026-05-01T14:00:00Z'),
          sentiment: Sentiment.POSITIVE,
          keyTopics: ['analytics', 'API limits', 'pricing'],
          aiContext: 'High intent signal. Buyer discussed budget for H2.',
          complianceStatus: ComplianceStatus.CLEAN,
        }),
        this.interactionRepo.create({
          tenantId: tenant.id,
          accountId: acc2.id,
          dealId: deal2.id,
          type: InteractionType.EMAIL,
          source: 'Gmail',
          title: 'BrightWave Renewal — Pricing Follow-up',
          summary: 'Lisa Park requested revised pricing and mentioned competitor evaluation.',
          timestamp: new Date('2026-04-28T09:15:00Z'),
          sentiment: Sentiment.NEUTRAL,
          keyTopics: ['pricing', 'competitor', 'renewal'],
          aiContext: 'Risk of churn detected.',
          complianceStatus: ComplianceStatus.BLOCKED,
          complianceNote: 'Contact has opted out. No reply should be sent.',
        }),
        this.interactionRepo.create({
          tenantId: tenant.id,
          accountId: acc1.id,
          dealId: deal3.id,
          type: InteractionType.MEETING,
          source: 'Google Meet',
          title: 'NovaTech — Commercial Terms Review',
          summary: 'Agreed on 2-year contract structure with optional year 3.',
          duration: 30,
          timestamp: new Date('2026-05-02T16:00:00Z'),
          sentiment: Sentiment.POSITIVE,
          keyTopics: ['contract', 'terms', '2-year', 'pricing'],
          aiContext: 'Deal velocity increasing. Push for signature by EOQ.',
          complianceStatus: ComplianceStatus.FLAGGED,
          complianceNote: 'PII detected in notes. Review before storing.',
        }),
      ]);
    } catch {
      console.warn('[Seeder] Skipped interactions — run ALTER TABLE interactions ALTER COLUMN contact_id DROP NOT NULL; in Supabase first.');
    }
  }
}
