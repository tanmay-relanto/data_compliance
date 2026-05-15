import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Account } from '../accounts/entities/account.entity';
import { Deal } from '../deals/entities/deal.entity';
import { Interaction } from '../interactions/entities/interaction.entity';
import { Tenant } from '../tenants/entities/tenant.entity';
import { Contact } from '../contacts/entities/contact.entity';
import { DataCaptureService } from './data-capture.service';
import { DataCaptureController } from './data-capture.controller';
import { HubSpotService } from './hubspot.service';
import { LlmExtractionService } from './llm-extraction.service';
import { MaskingModule } from '../masking/masking.module';
import { DataIngestionOrchestrator } from './data-ingestion.orchestrator';
import { WhisperService } from './whisper.service';
import { AudioIngestionController } from './audio-ingestion.controller';
import { HubSpotSyncService } from './hubspot-sync.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([Account, Deal, Interaction, Tenant, Contact]),
    MaskingModule,
  ],
  controllers: [DataCaptureController, AudioIngestionController],
  providers: [DataCaptureService, HubSpotService, HubSpotSyncService, LlmExtractionService, DataIngestionOrchestrator, WhisperService],
  exports: [HubSpotSyncService],
})
export class DataCaptureModule {}
