import {
  IsString,
  IsNumber,
  IsEnum,
  IsOptional,
  IsDateString,
  Min,
  Max,
  MaxLength,
} from 'class-validator';
import { DealStage } from '../entities/deal.entity';

export class CreateDealDto {
  @IsString()
  tenantId: string;

  @IsString()
  accountId: string;

  @IsString()
  @MaxLength(255)
  name: string;

  @IsNumber()
  @Min(0)
  value: number;

  @IsEnum(DealStage)
  stage: DealStage;

  @IsDateString()
  closeDate: string;

  @IsNumber()
  @Min(0)
  @Max(100)
  probability: number;

  @IsString()
  @MaxLength(255)
  owner: string;
}
