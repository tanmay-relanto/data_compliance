import { IsUUID, IsString, IsEmail, IsEnum, IsOptional, IsNumber, IsArray, Min } from 'class-validator';
import { InteractionType, Sentiment, ComplianceStatus } from '../../interactions/entities/interaction.entity';

export class ManualCaptureDto {
  @IsUUID()
  tenantId: string;

  @IsString()
  accountName: string;

  @IsOptional()
  @IsString()
  contactName?: string;

  @IsOptional()
  @IsEmail()
  contactEmail?: string;

  @IsOptional()
  @IsString()
  contactRole?: string;

  @IsOptional()
  @IsString()
  dealName?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  dealValue?: number;

  @IsString()
  title: string;

  @IsString()
  summary: string;

  @IsEnum(InteractionType)
  type: InteractionType;

  @IsString()
  source: string;

  @IsOptional()
  @IsNumber()
  duration?: number;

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
