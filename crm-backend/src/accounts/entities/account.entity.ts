import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  OneToMany,
  JoinColumn,
  Check,
} from 'typeorm';
import { Tenant } from '../../tenants/entities/tenant.entity';
import { Contact } from '../../contacts/entities/contact.entity';
import { Deal } from '../../deals/entities/deal.entity';
import { Interaction } from '../../interactions/entities/interaction.entity';

export enum AccountStage {
  PROSPECT = 'Prospect',
  NEGOTIATION = 'Negotiation',
  RENEWAL = 'Renewal',
  CUSTOMER = 'Customer',
  CHURNED = 'Churned',
}

@Entity('accounts')
@Check(`"health_score" >= 0 AND "health_score" <= 100`)
export class Account {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid', name: 'tenant_id' })
  tenantId: string;

  @ManyToOne(() => Tenant, (tenant) => tenant.accounts, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'tenant_id' })
  tenant: Tenant;

  @Column({ type: 'varchar', length: 255 })
  name: string;

  @Column({ type: 'varchar', length: 100, nullable: true, default: 'Unknown' })
  industry: string;

  @Column({ type: 'numeric', precision: 15, scale: 2, default: 0 })
  arr: number;

  @Column({ type: 'enum', enum: AccountStage, default: AccountStage.PROSPECT })
  stage: AccountStage;

  @Column({ type: 'varchar', length: 255, nullable: true })
  website: string;

  @Column({ name: 'health_score', type: 'smallint', default: 0 })
  healthScore: number;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @OneToMany(() => Contact, (contact) => contact.account)
  contacts: Contact[];

  @OneToMany(() => Deal, (deal) => deal.account)
  deals: Deal[];

  @OneToMany(() => Interaction, (interaction) => interaction.account)
  interactions: Interaction[];
}
