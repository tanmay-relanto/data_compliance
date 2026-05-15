import { Controller, Get, Post, Patch, Delete, Param, Body, Query } from '@nestjs/common';
import { DealsService } from './deals.service';
import { CreateDealDto } from './dto/create-deal.dto';
import { UpdateDealDto } from './dto/update-deal.dto';
import { HubSpotSyncService } from '../data-capture/hubspot-sync.service';

@Controller('deals')
export class DealsController {
  constructor(
    private readonly dealsService: DealsService,
    private readonly hubSpotSyncService: HubSpotSyncService,
  ) {}

  @Post()
  create(@Body() dto: CreateDealDto) {
    return this.dealsService.create(dto);
  }

  @Post('sync')
  async syncDeals() {
    const count = await this.hubSpotSyncService.syncAllDeals();
    return { message: `Synced ${count} deals successfully` };
  }

  @Get()
  findAll(@Query('tenantId') tenantId: string) {
    return this.dealsService.findAllByTenant(tenantId);
  }

  @Get('simple')
  findSimple(@Query('tenantId') tenantId: string) {
    return this.dealsService.findSimpleByTenant(tenantId);
  }

  @Get('pipeline-stats')
  getPipelineStats(@Query('tenantId') tenantId: string) {
    return this.dealsService.getPipelineStats(tenantId);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.dealsService.findOne(id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateDealDto) {
    return this.dealsService.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.dealsService.remove(id);
  }
}
