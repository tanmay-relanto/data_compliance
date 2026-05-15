import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Conversation } from './conversation.entity';

@Entity('conversation_participants')
export class ConversationParticipant {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'conversation_key', length: 255 })
  conversationKey: string;

  @ManyToOne(() => Conversation, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'conversation_key', referencedColumnName: 'conversationKey' })
  conversation: Conversation;

  @Column({ name: 'user_id', type: 'bigint' })
  userId: number;

  @Column({ name: 'speaker_id', length: 255, nullable: true })
  speakerId: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
