import { Injectable, BadRequestException, InternalServerErrorException, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as fs from 'fs';
import Groq from 'groq-sdk';
import MsgReader from '@kenjiuno/msgreader';
import { ConfigService } from '@nestjs/config';
import { Account, AccountStage } from '../accounts/entities/account.entity';
import { Interaction, InteractionType, Sentiment, ComplianceStatus } from '../interactions/entities/interaction.entity';
import { Tenant } from '../tenants/entities/tenant.entity';
import { Contact } from '../contacts/entities/contact.entity';
import { Deal, DealStage } from '../deals/entities/deal.entity';
import { ManualCaptureDto } from './dto/manual-capture.dto';
import { CaptureResultDto } from './dto/capture-result.dto';
import { MaskingService } from '../masking/masking.service';
import { LlmExtractionService } from './llm-extraction.service';

@Injectable()
export class DataCaptureService {
  private groq: Groq;
  private readonly logger = new Logger(DataCaptureService.name);

  constructor(
    @InjectRepository(Account)
    private readonly accountRepo: Repository<Account>,
    @InjectRepository(Interaction)
    private readonly interactionRepo: Repository<Interaction>,
    @InjectRepository(Tenant)
    private readonly tenantRepo: Repository<Tenant>,
    @InjectRepository(Contact)
    private readonly contactRepo: Repository<Contact>,
    @InjectRepository(Deal)
    private readonly dealRepo: Repository<Deal>,
    private readonly config: ConfigService,
    private readonly maskingService: MaskingService,
    private readonly llmExtractionService: LlmExtractionService,
  ) {
    this.groq = new Groq({ apiKey: this.config.get<string>('GROQ_API_KEY') });
  }

  private sanitizeText(text: string): string {
    let sanitized = text.replace(/\b\d{3}[-.\s]?\d{2}[-.\s]?\d{4}\b/g, '[REDACTED_PII]');
    sanitized = sanitized.replace(/\b(?:\d{4}[-.\s]?){3}\d{4}\b/g, '[REDACTED_PII]');
    return sanitized;
  }

  private async extractFieldsFromText(rawText: string): Promise<Partial<CaptureResultDto>> {
    const { maskedText, tokenMap } = this.maskingService.maskText(rawText);
    this.logger.log(`[STAGE 3: NLP & MASKING] [MASKING_MAP] \n${JSON.stringify(tokenMap, null, 2)}`);
    this.logger.log(`[STAGE 3: NLP & MASKING] [MASKED_PAYLOAD] \n${maskedText}`);

    this.logger.log(`[STAGE 4: LLM EXTRACTION] Dispatching payload to Groq`);
    const extraction = await this.llmExtractionService.extractFromMaskedText(maskedText);
    this.logger.log(`[STAGE 4: LLM EXTRACTION] Received JSON response`);

    const unmaskedContext = this.maskingService.unmaskPayload(extraction.crmContext, tokenMap) as {
      accountName: string | null;
      dealName: string | null;
      dealValue: string | null;
      competitorName: string | null;
    };

    const unmaskedParticipants = this.maskingService.unmaskPayload(extraction.participants, tokenMap) as Array<{
      name: string | null;
      email: string | null;
      role: string | null;
    }>;

    this.logger.log(`[STAGE 5: HYDRATION] [HYDRATION_COMPLETE] Unmasked context and participants`);

    const primaryParticipant = unmaskedParticipants.find((p) => p.name) ?? null;

    const dealValueRaw = unmaskedContext.dealValue;
    const dealValueNumber = dealValueRaw
      ? parseFloat(dealValueRaw.replace(/[^0-9.]/g, ''))
      : undefined;

    const sentimentMap: Record<string, Sentiment> = {
      Positive: Sentiment.POSITIVE,
      Neutral: Sentiment.NEUTRAL,
      Negative: Sentiment.NEGATIVE,
      'At-Risk': Sentiment.NEGATIVE,
    };

    const typeMap: Record<string, InteractionType> = {
      Email: InteractionType.EMAIL,
      Call: InteractionType.CALL,
      Meeting: InteractionType.MEETING,
    };

    const scorecardTopics = extraction.scorecardEvaluations.map((e) => e.topic);

    return {
      accountName: unmaskedContext.accountName ?? '',
      contactName: primaryParticipant?.name ?? undefined,
      contactEmail: primaryParticipant?.email ?? undefined,
      contactRole: primaryParticipant?.role ?? undefined,
      dealName: unmaskedContext.dealName ?? undefined,
      dealValue: Number.isNaN(dealValueNumber) ? undefined : dealValueNumber,
      title: extraction.interactionDetails.summary?.split('.')[0] ?? '',
      summary: extraction.interactionDetails.summary ?? '',
      sentiment: sentimentMap[extraction.interactionDetails.sentiment ?? ''] ?? Sentiment.NEUTRAL,
      type: typeMap[extraction.interactionDetails.conversationType ?? ''] ?? InteractionType.CALL,
      keyTopics: scorecardTopics,
    };
  }

  async processEmail(file: Express.Multer.File, tenantId: string): Promise<CaptureResultDto> {
    if (!file.originalname.endsWith('.msg')) {
      throw new BadRequestException('Only .msg files are accepted for email capture');
    }
    this.logger.log(`[STAGE 1: EMAIL UPLOAD] Received file: ${file.originalname}, Size: ${file.size} bytes`);

    const arrayBuffer = file.buffer.buffer.slice(file.buffer.byteOffset, file.buffer.byteOffset + file.buffer.byteLength) as ArrayBuffer;
    const reader = new MsgReader(arrayBuffer);
    const fileData = reader.getFileData();
    const body: string = (fileData as { body?: string }).body ?? file.originalname;
    const sanitizedText = this.sanitizeText(body);
    const extracted = await this.extractFieldsFromText(sanitizedText);
    const result: CaptureResultDto = {
      tenantId,
      type: InteractionType.EMAIL,
      source: 'Email Upload',
      complianceStatus: ComplianceStatus.CLEAN,
      sentiment: Sentiment.NEUTRAL,
      keyTopics: [],
      title: '',
      summary: '',
      accountName: '',
      contactEmail: '',
      contactRole: '',
      ...extracted,
    };
    return this.persistCapture(result);
  }

  async processCall(file: Express.Multer.File, tenantId: string): Promise<CaptureResultDto> {
    if (!file.originalname.endsWith('.mp3')) {
      throw new BadRequestException('Only .mp3 files are accepted for call recording capture');
    }
    this.logger.log(`[STAGE 1: AUDIO UPLOAD] Received file: ${file.originalname}, Size: ${file.size} bytes`);
    const tmpPath = `${process.env.TEMP ?? '/tmp'}/${Date.now()}-${file.originalname}`;
    fs.writeFileSync(tmpPath, file.buffer);
    let transcript = '';
    try {
      this.logger.log(`[STAGE 2: TRANSCRIPTION] Sending audio to Whisper`);
      const transcription = await this.groq.audio.transcriptions.create({
        file: fs.createReadStream(tmpPath) as unknown as File,
        model: 'whisper-large-v3',
      });
      transcript = transcription.text;
      this.logger.log(`[STAGE 2: TRANSCRIPTION] Received transcript`);
    } finally {
      if (fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath);
    }
    const sanitizedText = this.sanitizeText(transcript);
    const extracted = await this.extractFieldsFromText(sanitizedText);
    const result: CaptureResultDto = {
      tenantId,
      type: InteractionType.CALL,
      source: 'Call Recording Upload',
      complianceStatus: ComplianceStatus.CLEAN,
      sentiment: Sentiment.NEUTRAL,
      keyTopics: [],
      title: '',
      summary: '',
      accountName: '',
      contactEmail: '',
      contactRole: '',
      ...extracted,
    };
    return this.persistCapture(result);
  }

  async processManual(dto: ManualCaptureDto): Promise<CaptureResultDto> {
    const result: CaptureResultDto = { ...dto };
    return this.persistCapture(result);
  }

  private async persistCapture(result: CaptureResultDto): Promise<CaptureResultDto> {
    try {
      this.logger.log('[STAGE 6: DATABASE UPSERT] [DB_TRANSACTION_START]');
      const tenant = await this.tenantRepo.findOne({ where: { id: result.tenantId } });
      if (!tenant) {
        throw new BadRequestException(`Tenant with UUID ${result.tenantId} not found`);
      }

      let account = await this.accountRepo.findOne({ where: { tenantId: result.tenantId, name: result.accountName } });
      if (!account) {
        account = await this.accountRepo.save(
          this.accountRepo.create({
            tenantId: result.tenantId,
            name: result.accountName,
            industry: 'Unknown',
            arr: result.dealValue ?? 0,
            stage: AccountStage.PROSPECT,
            healthScore: 50,
          }),
        );
      } else if (result.dealValue && result.dealValue > 0) {
        account.arr = (Number(account.arr) || 0) + result.dealValue;
        account = await this.accountRepo.save(account);
      }

      if (account.healthScore < 20) {
        result.complianceStatus = ComplianceStatus.BLOCKED;
        const note = 'SYSTEM ENFORCEMENT: Account health critically low. Automated outreach blocked.';
        result.complianceNote = result.complianceNote ? `${result.complianceNote} | ${note}` : note;
      }

      let contact: Contact | null = null;
      if (result.contactEmail) {
        contact = await this.contactRepo.findOne({ where: { email: result.contactEmail, tenantId: result.tenantId } });
        if (!contact) {
          contact = await this.contactRepo.save(
            this.contactRepo.create({
              tenantId: result.tenantId,
              accountId: account.id,
              name: result.contactName || 'Unknown Contact',
              email: result.contactEmail,
              role: result.contactRole || 'Unknown',
            }),
          );
        }
      }

      let deal: Deal | null = null;
      if (result.dealName) {
        deal = await this.dealRepo.findOne({ where: { tenantId: result.tenantId, accountId: account.id, name: result.dealName } });
        if (!deal) {
          const closeDate = new Date();
          closeDate.setMonth(closeDate.getMonth() + 3);
          deal = await this.dealRepo.save(
            this.dealRepo.create({
              tenantId: result.tenantId,
              accountId: account.id,
              name: result.dealName,
              value: result.dealValue ?? 0,
              stage: DealStage.DISCOVERY,
              closeDate: closeDate.toISOString().split('T')[0],
              probability: 10,
              owner: result.contactName || 'Auto-Captured',
            }),
          );
        }
      }

      await this.interactionRepo.save(
        this.interactionRepo.create({
          tenantId: result.tenantId,
          accountId: account.id,
          contactId: contact?.id || null,
          dealId: deal?.id || null,
          type: result.type,
          source: result.source,
          title: result.title,
          summary: result.summary,
          duration: result.duration,
          timestamp: new Date(),
          sentiment: result.sentiment as Sentiment,
          keyTopics: result.keyTopics,
          aiContext: result.aiContext,
          complianceStatus: result.complianceStatus as ComplianceStatus,
          complianceNote: result.complianceNote,
        }),
      );

      this.logger.log('[STAGE 6: DATABASE UPSERT] [DB_TRANSACTION_COMMIT]');
      return result;
    } catch (err) {
      if (err instanceof BadRequestException) throw err;
      throw new InternalServerErrorException(`Failed to persist capture: ${(err as Error).message}`);
    }
  }
}
