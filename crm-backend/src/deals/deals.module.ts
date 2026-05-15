import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Deal } from './entities/deal.entity';
import { DealsService } from './deals.service';
import { DealsController } from './deals.controller';

import { DataCaptureModule } from '../data-capture/data-capture.module';

@Module({
  imports: [TypeOrmModule.forFeature([Deal]), DataCaptureModule],
  controllers: [DealsController],
  providers: [DealsService],
  exports: [DealsService],
})
export class DealsModule {}
