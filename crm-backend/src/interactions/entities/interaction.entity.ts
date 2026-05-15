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
import { Account } from '../../accounts/entities/account.entity';
import { Contact } from '../../contacts/entities/contact.entity';
import { Deal } from '../../deals/entities/deal.entity';

export enum InteractionType {
  CALL = 'call',
  EMAIL = 'email',
  MEETING = 'meeting',
  DEMO = 'demo',
}

export enum Sentiment {
  POSITIVE = 'positive',
  NEUTRAL = 'neutral',
  NEGATIVE = 'negative',
}

export enum ComplianceStatus {
  CLEAN = 'clean',
  FLAGGED = 'flagged',
  BLOCKED = 'blocked',
}

@Entity('interactions')
export class Interaction {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid', name: 'tenant_id' })
  tenantId: string;

  @ManyToOne(() => Tenant, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'tenant_id' })
  tenant: Tenant;

  @Column({ type: 'uuid', name: 'account_id', nullable: true })
  accountId: string | null;

  @ManyToOne(() => Account, (account) => account.interactions, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'account_id' })
  account: Account;

  @Column({ type: 'uuid', name: 'contact_id', nullable: true, default: null })
  contactId: string | null;

  @ManyToOne(() => Contact, { onDelete: 'RESTRICT', nullable: true })
  @JoinColumn({ name: 'contact_id' })
  contact: Contact;

  @Column({ type: 'uuid', name: 'deal_id', nullable: true, default: null })
  dealId: string | null;

  @ManyToOne(() => Deal, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'deal_id' })
  deal: Deal;

  @Column({ type: 'varchar', name: 'conversation_key', length: 255, nullable: true })
  conversationKey: string;

  @Column({ type: 'enum', enum: InteractionType })
  type: InteractionType;

  @Column({ type: 'varchar', length: 100 })
  source: string;

  @Column({ type: 'varchar', length: 500 })
  title: string;

  @Column({ type: 'text', nullable: true })
  summary: string;

  @Column({ type: 'integer', nullable: true })
  duration: number;

  @Column({ type: 'timestamptz', default: () => 'NOW()' })
  timestamp: Date;

  @Column({ type: 'enum', enum: Sentiment, default: Sentiment.NEUTRAL })
  sentiment: Sentiment;

  @Column({ name: 'key_topics', type: 'text', array: true, default: '{}' })
  keyTopics: string[];

  @Column({ name: 'ai_context', type: 'text', nullable: true })
  aiContext: string;

  @Column({ name: 'compliance_status', type: 'enum', enum: ComplianceStatus, default: ComplianceStatus.CLEAN })
  complianceStatus: ComplianceStatus;

  @Column({ name: 'compliance_note', type: 'text', nullable: true })
  complianceNote: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
