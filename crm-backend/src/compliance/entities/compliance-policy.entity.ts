import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Tenant } from '../../tenants/entities/tenant.entity';

export enum CompliancePolicyType {
  OPT_OUT = 'opt-out',
  RETENTION = 'retention',
  REGION = 'region',
  PII = 'pii',
}

export enum ComplianceAction {
  BLOCK = 'block',
  FLAG = 'flag',
  ANONYMIZE = 'anonymize',
}

@Entity('compliance_policies')
export class CompliancePolicy {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'tenant_id' })
  tenantId: string;

  @ManyToOne(() => Tenant, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'tenant_id' })
  tenant: Tenant;

  @Column({ length: 255 })
  name: string;

  @Column({ type: 'enum', enum: CompliancePolicyType })
  type: CompliancePolicyType;

  @Column({ default: true })
  enabled: boolean;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ type: 'enum', enum: ComplianceAction })
  action: ComplianceAction;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
