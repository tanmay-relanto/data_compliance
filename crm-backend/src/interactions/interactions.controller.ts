import { Controller, Get, Post, Patch, Delete, Param, Body, Query } from '@nestjs/common';
import { InteractionsService } from './interactions.service';
import { CreateInteractionDto } from './dto/create-interaction.dto';
import { UpdateInteractionDto } from './dto/update-interaction.dto';

@Controller('interactions')
export class InteractionsController {
  constructor(private readonly interactionsService: InteractionsService) {}

  @Post()
  create(@Body() dto: CreateInteractionDto) {
    return this.interactionsService.create(dto);
  }

  @Get()
  findAll(
    @Query('tenantId') tenantId: string,
    @Query('type') type?: string,
    @Query('complianceStatus') complianceStatus?: string,
  ) {
    return this.interactionsService.findAllByTenant(tenantId, type, complianceStatus);
  }

  @Get('dashboard-recent')
  getRecentForDashboard(@Query('tenantId') tenantId: string, @Query('limit') limit?: string) {
    return this.interactionsService.getRecentForDashboard(tenantId, limit ? parseInt(limit) : 5);
  }

  @Get('compliance-flags')
  getComplianceFlagCount(@Query('tenantId') tenantId: string) {
    return this.interactionsService.getComplianceFlagCount(tenantId);
  }

  @Get('count-this-month')
  getInteractionCountThisMonth(@Query('tenantId') tenantId: string) {
    return this.interactionsService.getInteractionCountThisMonth(tenantId);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.interactionsService.findOne(id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateInteractionDto) {
    return this.interactionsService.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.interactionsService.remove(id);
  }
}
