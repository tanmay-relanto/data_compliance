import {
  Entity,
  PrimaryColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Tenant } from '../../tenants/entities/tenant.entity';

export enum ConversationType {
  CALL = 'call',
  EMAIL = 'email',
  MEETING = 'meeting',
}

@Entity('conversations')
export class Conversation {
  @PrimaryColumn({ name: 'conversation_key', length: 255 })
  conversationKey: string;

  @Column({ name: 'conversation_id', type: 'bigint' })
  conversationId: number;

  @Column({ name: 'tenant_id' })
  tenantId: string;

  @ManyToOne(() => Tenant, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'tenant_id' })
  tenant: Tenant;

  @Column({ name: 'workspace_ids', type: 'text', array: true, default: '{}' })
  workspaceIds: string[];

  @Column({ name: 'conversation_type', type: 'enum', enum: ConversationType })
  conversationType: ConversationType;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
