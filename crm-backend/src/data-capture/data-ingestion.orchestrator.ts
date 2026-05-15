import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { MaskingService } from '../masking/masking.service';
import { LlmExtractionService, CrmExtractionResult } from './llm-extraction.service';
import { Account } from '../accounts/entities/account.entity';
import { Deal } from '../deals/entities/deal.entity';
import { Contact } from '../contacts/entities/contact.entity';
import { Interaction, InteractionType, Sentiment } from '../interactions/entities/interaction.entity';
import { HubSpotSyncService } from './hubspot-sync.service';
import { ReconciliationUtil } from './reconciliation.util';

@Injectable()
export class DataIngestionOrchestrator {
  private readonly logger = new Logger(DataIngestionOrchestrator.name);
  constructor(
    private readonly maskingService: MaskingService,
    private readonly llmExtractionService: LlmExtractionService,
    @InjectRepository(Account) private readonly accountRepository: Repository<Account>,
    @InjectRepository(Deal) private readonly dealRepository: Repository<Deal>,
    @InjectRepository(Contact) private readonly contactRepository: Repository<Contact>,
    @InjectRepository(Interaction) private readonly interactionRepository: Repository<Interaction>,
    private readonly dataSource: DataSource,
    private readonly hubSpotSyncService: HubSpotSyncService,
  ) {}

  async processRawInput(rawText: string, sourceType: string, tenantId: string, explicitDealId?: string): Promise<{ success: boolean; interactionId: string; unmaskedData: any; account: Account | null; deal: Deal | null; contacts: Contact[]; interaction: Interaction }> {
    const { maskedText, tokenMap } = this.maskingService.maskText(rawText);
    const rawEntities = Object.values(tokenMap);
    this.logger.log(`[STAGE 3: NLP & MASKING] [RAW_ENTITIES] \n${JSON.stringify(rawEntities, null, 2)}`);
    this.logger.log(`[STAGE 3: NLP & MASKING] [MASKING_MAP] \n${JSON.stringify(tokenMap, null, 2)}`);
    this.logger.log(`[STAGE 3: NLP & MASKING] [MASKED_PAYLOAD] \n${maskedText}`);

    this.logger.log(`[STAGE 4: LLM EXTRACTION] [GROQ_NETWORK_OUT] Dispatching exact payload to Groq: \n${maskedText}`);
    const llmJson = await this.llmExtractionService.extractFromMaskedText(maskedText, !!explicitDealId);
    this.logger.log(`[STAGE 4: LLM EXTRACTION] [GROQ_NETWORK_IN] Received raw JSON response: \n${JSON.stringify(llmJson, null, 2)}`);

    let hydratedData = this.maskingService.unmaskPayload(llmJson, tokenMap) as CrmExtractionResult;
    hydratedData = JSON.parse(JSON.stringify(hydratedData).replace(/\{\{[^}]+\}\}/g, 'Unknown'));
    this.logger.log(`[STAGE 5: HYDRATION] [HYDRATION_COMPLETE] \n${JSON.stringify(hydratedData, null, 2)}`);

    return this.dataSource.transaction(async (manager) => {
      this.logger.log('[STAGE 6: DATABASE UPSERT] [DB_TRANSACTION_START]');

      this.logger.log('[STAGE 6: DATABASE UPSERT] [DB_UPSERT_ACCOUNT]');
      let account: Account | null = null;
      if (hydratedData.crmContext.accountName) {
        account = await manager.findOne(Account, {
          where: { name: hydratedData.crmContext.accountName, tenantId },
        });
        if (!account) {
          account = manager.create(Account, {
            name: hydratedData.crmContext.accountName,
            tenantId,
            industry: hydratedData.crmContext.industry || 'Unknown',
          });
          this.logger.log(`[STAGE 6: DATABASE UPSERT] [DB_UPSERT_ACCOUNT] Payload: \n${JSON.stringify(account, null, 2)}`);
          account = await manager.save(Account, account);
        }
      }

      let deal: Deal | null = null;
      this.logger.log('[STAGE 6: DATABASE UPSERT] [DB_UPSERT_DEAL]');
      if (explicitDealId) {
        deal = await manager.findOne(Deal, {
          where: { id: explicitDealId, tenantId },
          relations: ['account'],
        });
        if (deal && deal.account && !account) {
          account = deal.account;
        }
      } else if (hydratedData.crmContext.dealName && account) {
        deal = await manager.findOne(Deal, {
          where: { name: hydratedData.crmContext.dealName, accountId: account.id, tenantId },
        });
        if (!deal) {
          let value = 0;
          if (hydratedData.crmContext.dealValue) {
            const parsed = parseFloat(hydratedData.crmContext.dealValue.replace(/[^0-9.-]+/g, ''));
            if (!isNaN(parsed)) value = parsed;
          }

          const llmDeal = {
            name: hydratedData.crmContext.dealName,
            value,
            closeDate: hydratedData.crmContext.closeDate || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
          };

          const hubspotDeal = await this.hubSpotSyncService.searchDealByName(llmDeal.name);
          this.logger.log(`[STAGE 6: DATABASE UPSERT] [DB_UPSERT_DEAL] [HUBSPOT_PULL] \n${JSON.stringify(hubspotDeal, null, 2)}`);

          const merged = ReconciliationUtil.mergeDealState(hubspotDeal, llmDeal);
          this.logger.log(`[STAGE 6: DATABASE UPSERT] [DB_UPSERT_DEAL] [RECONCILED] \n${JSON.stringify(merged, null, 2)}`);

          const mergedValue = merged.amount ? parseFloat(merged.amount) || value : value;
          const mergedCloseDate = merged.closedate || llmDeal.closeDate;
          const mergedName = merged.dealname || llmDeal.name;

          deal = manager.create(Deal, {
            name: mergedName,
            value: mergedValue,
            accountId: account.id,
            tenantId,
            closeDate: mergedCloseDate,
            owner: 'System',
          });
          this.logger.log(`[STAGE 6: DATABASE UPSERT] [DB_UPSERT_DEAL] Payload: \n${JSON.stringify(deal, null, 2)}`);
          deal = await manager.save(Deal, deal);
        }
      }

      const contacts: Contact[] = [];
      this.logger.log('[STAGE 6: DATABASE UPSERT] [DB_UPSERT_CONTACTS]');
      for (const participant of hydratedData.participants) {
        if (!participant.name && !participant.email) continue;
        
        let contact: Contact | null = null;
        if (participant.email) {
          contact = await manager.findOne(Contact, {
            where: { email: participant.email, tenantId },
          });
        }
        if (!contact && participant.name) {
          contact = await manager.findOne(Contact, {
            where: { name: participant.name, tenantId },
          });
        }
        
        if (!contact) {
          contact = manager.create(Contact, {
            name: participant.name || 'Unknown',
            email: participant.email || `${Math.random().toString(36).substring(7)}@example.com`,
            role: participant.role || undefined,
            accountId: account ? account.id : undefined,
            tenantId,
          });
          this.logger.log(`[STAGE 6: DATABASE UPSERT] [DB_UPSERT_CONTACTS] Payload: \n${JSON.stringify(contact, null, 2)}`);
          contact = await manager.save(Contact, contact);
        } else if (account && !contact.accountId) {
          contact.accountId = account.id;
          this.logger.log(`[STAGE 6: DATABASE UPSERT] [DB_UPSERT_CONTACTS] Linking to account Payload: \n${JSON.stringify(contact, null, 2)}`);
          contact = await manager.save(Contact, contact);
        }
        contacts.push(contact);
      }

      let interactionType = InteractionType.MEETING;
      if (sourceType.toLowerCase().includes('call')) interactionType = InteractionType.CALL;
      if (sourceType.toLowerCase().includes('email')) interactionType = InteractionType.EMAIL;
      if (hydratedData.interactionDetails.conversationType?.toLowerCase() === 'call') interactionType = InteractionType.CALL;
      if (hydratedData.interactionDetails.conversationType?.toLowerCase() === 'email') interactionType = InteractionType.EMAIL;

      let sentiment = Sentiment.NEUTRAL;
      if (hydratedData.interactionDetails.sentiment?.toLowerCase() === 'positive') sentiment = Sentiment.POSITIVE;
      if (hydratedData.interactionDetails.sentiment?.toLowerCase() === 'negative') sentiment = Sentiment.NEGATIVE;
      if (hydratedData.interactionDetails.sentiment?.toLowerCase() === 'at-risk') sentiment = Sentiment.NEGATIVE;

      this.logger.log('[STAGE 6: DATABASE UPSERT] [DB_INSERT_INTERACTION]');
      const interaction = manager.create(Interaction, {
        tenantId,
        accountId: account ? account.id : undefined,
        dealId: deal ? deal.id : undefined,
        contactId: contacts.length > 0 ? contacts[0].id : undefined,
        type: interactionType,
        source: sourceType,
        title: hydratedData.interactionDetails?.title || `${interactionType} with ${contacts.length > 0 ? contacts[0].name : 'Unknown'}`,
        summary: hydratedData.interactionDetails?.summary || rawText.substring(0, 500),
        sentiment,
      });

      this.logger.log(`[STAGE 6: DATABASE UPSERT] [DB_INSERT_INTERACTION] Payload: \n${JSON.stringify(interaction, null, 2)}`);
      this.logger.log('[STAGE 6: DATABASE UPSERT] [DB_TRANSACTION_COMMIT]');
      const savedInteraction = await manager.save(Interaction, interaction);

      if (deal) {
        const hubspotRes = await this.hubSpotSyncService.upsertDeal(deal);
        if (hubspotRes && hubspotRes.id && !deal.hubspotId) {
          deal.hubspotId = hubspotRes.id;
          await manager.save(Deal, deal);
        }
      }

      return {
        success: true,
        interactionId: savedInteraction.id,
        unmaskedData: hydratedData,
        account,
        deal,
        contacts,
        interaction: savedInteraction,
      };
    });
  }
}
