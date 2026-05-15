import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  Check,
} from 'typeorm';
import { Tenant } from '../../tenants/entities/tenant.entity';
import { Account } from '../../accounts/entities/account.entity';

export enum DealStage {
  DISCOVERY = 'Discovery',
  PROPOSAL_SENT = 'Proposal Sent',
  NEGOTIATION = 'Negotiation',
  CLOSED_WON = 'Closed Won',
  CLOSED_LOST = 'Closed Lost',
}

@Entity('deals')
@Check(`"probability" >= 0 AND "probability" <= 100`)
export class Deal {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid', name: 'tenant_id' })
  tenantId: string;

  @ManyToOne(() => Tenant, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'tenant_id' })
  tenant: Tenant;

  @Column({ type: 'uuid', name: 'account_id', nullable: true })
  accountId: string | null;

  @ManyToOne(() => Account, (account) => account.deals, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'account_id' })
  account: Account;

  @Column({ type: 'varchar', length: 255 })
  name: string;

  @Column({ type: 'numeric', precision: 15, scale: 2, default: 0 })
  value: number;

  @Column({ type: 'enum', enum: DealStage, default: DealStage.DISCOVERY })
  stage: DealStage;

  @Column({ name: 'close_date', type: 'date', nullable: true })
  closeDate: string | null;

  @Column({ type: 'smallint', default: 0 })
  probability: number;

  @Column({ type: 'varchar', length: 255, nullable: true })
  owner: string | null;

  @Column({ name: 'hubspot_id', type: 'varchar', length: 255, nullable: true })
  hubspotId: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
