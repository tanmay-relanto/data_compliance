import {
  Controller,
  Post,
  Body,
  Query,
  UploadedFile,
  UseInterceptors,
  Logger,
  BadRequestException,
  Headers,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { DataCaptureService } from './data-capture.service';
import { HubSpotService } from './hubspot.service';
import { ManualCaptureDto } from './dto/manual-capture.dto';
import { DataIngestionOrchestrator } from './data-ingestion.orchestrator';
import MsgReader from '@kenjiuno/msgreader';

@Controller('capture')
export class DataCaptureController {
  private readonly logger = new Logger(DataCaptureController.name);

  constructor(
    private readonly dataCaptureService: DataCaptureService,
    private readonly hubSpotService: HubSpotService,
    private readonly dataIngestionOrchestrator: DataIngestionOrchestrator,
  ) {}

  @Post('email')
  @UseInterceptors(FileInterceptor('file', { storage: memoryStorage() }))
  async uploadEmail(
    @UploadedFile() file: Express.Multer.File,
    @Headers('x-tenant-id') tenantId: string,
    @Body('explicitDealId') explicitDealId?: string,
  ) {
    if (!tenantId) {
      throw new BadRequestException('x-tenant-id header is required');
    }
    if (!file.originalname.endsWith('.msg')) {
      throw new BadRequestException('Only .msg files are accepted for email capture');
    }

    const arrayBuffer = file.buffer.buffer.slice(
      file.buffer.byteOffset,
      file.buffer.byteOffset + file.buffer.byteLength,
    ) as ArrayBuffer;
    const reader = new MsgReader(arrayBuffer);
    const fileData = reader.getFileData();
    const emailBody: string = (fileData as { body?: string }).body ?? file.originalname;

    this.logger.log(`[STAGE 1: EMAIL INGESTION]\n${emailBody}`);

    const result = await this.dataIngestionOrchestrator.processRawInput(emailBody, 'EMAIL', tenantId, explicitDealId);

    return {
      accountName: result.account?.name || '',
      dealName: result.deal?.name || '',
      summary: result.interaction.summary || '',
      sentiment: result.interaction.sentiment || '',
      keyTopics: result.interaction.keyTopics || [],
      participants: result.contacts.map((c) => c.name || c.email || ''),
      contactName: result.contacts.length > 0 ? (result.contacts[0].name || result.contacts[0].email) : '',
      title: result.interaction.title || '',
      type: result.interaction.type || '',
      source: result.interaction.source || '',
      complianceStatus: result.interaction.complianceStatus || '',
    };
  }

  @Post('call')
  @UseInterceptors(FileInterceptor('file', { storage: memoryStorage() }))
  uploadCall(
    @UploadedFile() file: Express.Multer.File,
    @Headers('x-tenant-id') tenantId: string,
  ) {
    if (!tenantId) {
      throw new BadRequestException('x-tenant-id header is required');
    }
    return this.dataCaptureService.processCall(file, tenantId);
  }

  @Post('manual')
  captureManual(@Body() dto: ManualCaptureDto) {
    return this.dataCaptureService.processManual(dto);
  }

  @Post('hubspot-sync')
  hubSpotSync(@Headers('x-tenant-id') tenantId: string) {
    if (!tenantId) {
      throw new BadRequestException('x-tenant-id header is required');
    }
    return this.hubSpotService.pullAll(tenantId);
  }
}
