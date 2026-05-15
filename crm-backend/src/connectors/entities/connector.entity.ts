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

export enum ConnectorType {
  CRM = 'crm',
  EMAIL = 'email',
  CONFERENCING = 'conferencing',
  CALENDAR = 'calendar',
}

export enum ConnectorStatus {
  CONNECTED = 'connected',
  DISCONNECTED = 'disconnected',
  SYNCING = 'syncing',
  ERROR = 'error',
}

@Entity('connectors')
export class Connector {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'tenant_id' })
  tenantId: string;

  @ManyToOne(() => Tenant, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'tenant_id' })
  tenant: Tenant;

  @Column({ length: 255 })
  name: string;

  @Column({ type: 'enum', enum: ConnectorType })
  type: ConnectorType;

  @Column({ length: 100 })
  provider: string;

  @Column({ type: 'enum', enum: ConnectorStatus, default: ConnectorStatus.DISCONNECTED })
  status: ConnectorStatus;

  @Column({ name: 'last_sync', type: 'timestamptz', nullable: true })
  lastSync: Date;

  @Column({ name: 'records_synced', default: 0 })
  recordsSynced: number;

  @Column({ length: 50, nullable: true })
  logo: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
