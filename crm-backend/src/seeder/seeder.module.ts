import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Tenant } from '../tenants/entities/tenant.entity';
import { Account } from '../accounts/entities/account.entity';
import { Deal } from '../deals/entities/deal.entity';
import { Interaction } from '../interactions/entities/interaction.entity';
import { SeederService } from './seeder.service';

@Module({
  imports: [TypeOrmModule.forFeature([Tenant, Account, Deal, Interaction])],
  providers: [SeederService],
})
export class SeederModule {}
