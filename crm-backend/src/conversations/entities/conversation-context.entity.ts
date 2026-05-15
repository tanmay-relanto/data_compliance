import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Conversation } from './conversation.entity';

@Entity('conversation_contexts')
export class ConversationContext {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'conversation_key', length: 255 })
  conversationKey: string;

  @ManyToOne(() => Conversation, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'conversation_key', referencedColumnName: 'conversationKey' })
  conversation: Conversation;

  @Column({ name: 'conversation_id', type: 'bigint' })
  conversationId: number;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
