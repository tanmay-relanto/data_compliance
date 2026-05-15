import {
  IsString,
  IsNumber,
  IsEnum,
  IsOptional,
  IsArray,
  IsDateString,
  Min,
  MaxLength,
} from 'class-validator';
import { InteractionType, Sentiment, ComplianceStatus } from '../entities/interaction.entity';

export class CreateInteractionDto {
  @IsString()
  tenantId: string;

  @IsString()
  accountId: string;

  @IsString()
  contactId: string;

  @IsOptional()
  @IsString()
  dealId?: string;

  @IsOptional()
  @IsString()
  conversationKey?: string;

  @IsEnum(InteractionType)
  type: InteractionType;

  @IsString()
  @MaxLength(100)
  source: string;

  @IsString()
  @MaxLength(500)
  title: string;

  @IsOptional()
  @IsString()
  summary?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  duration?: number;

  @IsDateString()
  timestamp: string;

  @IsEnum(Sentiment)
  sentiment: Sentiment;

  @IsArray()
  @IsString({ each: true })
  keyTopics: string[];

  @IsOptional()
  @IsString()
  aiContext?: string;

  @IsEnum(ComplianceStatus)
  complianceStatus: ComplianceStatus;

  @IsOptional()
  @IsString()
  complianceNote?: string;
}
