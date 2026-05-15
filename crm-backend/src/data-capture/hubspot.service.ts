import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Account, AccountStage } from '../accounts/entities/account.entity';
import { Deal, DealStage } from '../deals/entities/deal.entity';

@Injectable()
export class HubSpotService {
  private readonly baseUrl = 'https://api.hubapi.com';

  constructor(
    private readonly config: ConfigService,
    @InjectRepository(Account)
    private readonly accountRepo: Repository<Account>,
    @InjectRepository(Deal)
    private readonly dealRepo: Repository<Deal>,
  ) {}

  private headers() {
    return { Authorization: `Bearer ${this.config.get<string>('HUBSPOT_TOKEN')}` };
  }

  async syncCompanies(tenantId: string): Promise<Account[]> {
    const res = await axios.get(`${this.baseUrl}/crm/v3/objects/companies`, {
      headers: this.headers(),
      params: { limit: 100, properties: 'name,industry,annualrevenue,hs_lead_status,domain' },
    });
    const saved: Account[] = [];
    for (const obj of res.data.results) {
      const p = obj.properties;
      let account = await this.accountRepo.findOne({ where: { tenantId, name: p.name } });
      if (!account) {
        account = this.accountRepo.create({
          tenantId,
          name: p.name ?? 'Unknown',
          industry: p.industry ?? 'Unknown',
          arr: parseFloat(p.annualrevenue ?? '0') || 0,
          stage: AccountStage.PROSPECT,
          website: p.domain ?? undefined,
          healthScore: 50,
        });
      } else {
        account.industry = p.industry ?? account.industry;
        account.arr = parseFloat(p.annualrevenue ?? '0') || account.arr;
        account.website = p.domain ?? account.website;
      }
      saved.push(await this.accountRepo.save(account));
    }
    return saved;
  }

  async syncDeals(tenantId: string): Promise<Deal[]> {
    const res = await axios.get(`${this.baseUrl}/crm/v3/objects/deals`, {
      headers: this.headers(),
      params: { limit: 100, properties: 'dealname,amount,dealstage,closedate,pipeline,hubspot_owner_id' },
    });
    const saved: Deal[] = [];
    for (const obj of res.data.results) {
      const p = obj.properties;
      const accounts = await this.accountRepo.find({ where: { tenantId } });
      if (accounts.length === 0) continue;
      const account = accounts[0];
      const stageMap: Record<string, DealStage> = {
        appointmentscheduled: DealStage.DISCOVERY,
        qualifiedtobuy: DealStage.PROPOSAL_SENT,
        presentationscheduled: DealStage.PROPOSAL_SENT,
        decisionmakerboughtin: DealStage.NEGOTIATION,
        contractsent: DealStage.NEGOTIATION,
        closedwon: DealStage.CLOSED_WON,
        closedlost: DealStage.CLOSED_LOST,
      };
      const deal = this.dealRepo.create({
        tenantId,
        accountId: account.id,
        name: p.dealname ?? 'HubSpot Deal',
        value: parseFloat(p.amount ?? '0') || 0,
        stage: stageMap[p.dealstage] ?? DealStage.DISCOVERY,
        closeDate: p.closedate ? p.closedate.split('T')[0] : '2026-12-31',
        probability: p.dealstage === 'closedwon' ? 100 : p.dealstage === 'closedlost' ? 0 : 50,
        owner: p.hubspot_owner_id ?? 'HubSpot Owner',
      });
      saved.push(await this.dealRepo.save(deal));
    }
    return saved;
  }

  async pullAll(tenantId: string) {
    const [accounts, deals] = await Promise.all([
      this.syncCompanies(tenantId),
      this.syncDeals(tenantId),
    ]);
    return { synced: { accounts: accounts.length, deals: deals.length } };
  }
}
