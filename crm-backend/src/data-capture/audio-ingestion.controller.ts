import { Controller, Post, UseInterceptors, UploadedFile, InternalServerErrorException, Logger, Headers, BadRequestException, Body } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { WhisperService } from './whisper.service';
import { DataIngestionOrchestrator } from './data-ingestion.orchestrator';

@Controller()
export class AudioIngestionController {
  private readonly logger = new Logger(AudioIngestionController.name);

  constructor(
    private readonly whisperService: WhisperService,
    private readonly dataIngestionOrchestrator: DataIngestionOrchestrator,
  ) {}

  @Post('ingest/audio')
  @UseInterceptors(FileInterceptor('file'))
  async ingestAudio(
    @UploadedFile() file: any, 
    @Headers('x-tenant-id') tenantId: string,
    @Body('explicitDealId') explicitDealId?: string,
  ) {
    if (!tenantId) {
      throw new BadRequestException('x-tenant-id header is required');
    }
    if (!file) {
      throw new InternalServerErrorException('No file uploaded');
    }

    this.logger.log(`[STAGE 1: AUDIO UPLOAD] Received file: ${file.originalname}, MimeType: ${file.mimetype}, Size: ${file.size} bytes`);

    try {
      const transcript = await this.whisperService.processAudio(file.buffer);
      const result = await this.dataIngestionOrchestrator.processRawInput(transcript, 'AUDIO', tenantId, explicitDealId);
      return result;
    } catch (error) {
      if (error instanceof InternalServerErrorException) {
        throw error;
      }
      throw new InternalServerErrorException(error instanceof Error ? error.message : 'Audio ingestion failed');
    }
  }
}

