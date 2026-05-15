import { Injectable, InternalServerErrorException } from '@nestjs/common';
import axios from 'axios';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Deal } from '../deals/entities/deal.entity';
import { Tenant } from '../tenants/entities/tenant.entity';

@Injectable()
export class HubSpotSyncService {
  constructor(
    @InjectRepository(Deal) private readonly dealRepo: Repository<Deal>,
    @InjectRepository(Tenant) private readonly tenantRepo: Repository<Tenant>,
  ) {}

  private readonly baseUrl = 'https://api.hubapi.com';

  private get headers() {
    return {
      Authorization: `Bearer ${process.env.HUBSPOT_ACCESS_TOKEN}`,
      'Content-Type': 'application/json',
    };
  }

  async searchDealByName(dealName: string): Promise<any | null> {
    try {
      const response = await axios.post(
        `${this.baseUrl}/crm/v3/objects/deals/search`,
        {
          filterGroups: [
            {
              filters: [
                {
                  propertyName: 'dealname',
                  operator: 'EQ',
                  value: dealName,
                },
              ],
            },
          ],
        },
        { headers: this.headers },
      );

      if (response.data.total > 0) {
        return response.data.results[0];
      }
      return null;
    } catch (error) {
      return null;
    }
  }

  async upsertDeal(localDeal: any): Promise<any> {
    try {
      const payload = {
        properties: {
          dealname: localDeal.name,
          amount: localDeal.value ? localDeal.value.toString() : '0',
          closedate: localDeal.closeDate
            ? new Date(localDeal.closeDate).toISOString()
            : new Date().toISOString(),
        },
      };

      let existingDeal: any = null;

      if (localDeal.hubspotId) {
        existingDeal = { id: localDeal.hubspotId };
      } else if (localDeal.name) {
        existingDeal = await this.searchDealByName(localDeal.name);
      }

      if (existingDeal && existingDeal.id) {
        const response = await axios.patch(
          `${this.baseUrl}/crm/v3/objects/deals/${existingDeal.id}`,
          payload,
          { headers: this.headers },
        );
        return response.data;
      } else {
        const response = await axios.post(
          `${this.baseUrl}/crm/v3/objects/deals`,
          payload,
          { headers: this.headers },
        );
        return response.data;
      }
    } catch (error) {
      return null;
    }
  }

  async syncAllDeals(): Promise<number> {
    const token = process.env.HUBSPOT_ACCESS_TOKEN;
    if (!token) {
      throw new InternalServerErrorException('HUBSPOT_ACCESS_TOKEN is missing from the environment');
    }

    const response = await axios.get(
      `${this.baseUrl}/crm/v3/objects/deals?properties=dealname,amount,closedate`,
      { headers: { Authorization: `Bearer ${token}` } },
    );

    console.log('[HUBSPOT_RAW_RESPONSE]', JSON.stringify(response.data, null, 2));

    const tenant = await this.tenantRepo.findOne({ where: {} });
    if (!tenant) throw new InternalServerErrorException('No tenant found in database');

    const deals = response.data.results || [];
    let count = 0;

    for (const hubspotDeal of deals) {
      try {
        const hubspotId = String(hubspotDeal.id);
        const name = hubspotDeal.properties.dealname || 'Untitled Deal';
        const amount = hubspotDeal.properties.amount ? Number(hubspotDeal.properties.amount) : 0;
        let closeDate: string | null = null;
        if (hubspotDeal.properties.closedate) {
          closeDate = new Date(hubspotDeal.properties.closedate).toISOString().split('T')[0];
        }

        let localDeal = await this.dealRepo.findOne({ where: { hubspotId } });
        if (localDeal) {
          await this.dealRepo.update(localDeal.id, { name, value: amount, closeDate, tenantId: tenant.id });
        } else {
          localDeal = this.dealRepo.create({
            hubspotId,
            name,
            value: amount,
            closeDate,
            tenantId: tenant.id,
            accountId: null,
            owner: null,
          });
          await this.dealRepo.save(localDeal);
        }
        count++;
      } catch (dealError) {
        console.error(`[SYNC_DEAL_FAIL] hubspotId=${hubspotDeal.id}`, dealError);
      }
    }
    return count;
  }
}
