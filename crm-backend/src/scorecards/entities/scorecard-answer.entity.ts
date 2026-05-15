import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Conversation } from '../../conversations/entities/conversation.entity';

@Entity('scorecard_answers')
export class ScorecardAnswer {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'scorecard_id', length: 255 })
  scorecardId: string;

  @Column({ name: 'conversation_key', length: 255 })
  conversationKey: string;

  @ManyToOne(() => Conversation, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'conversation_key', referencedColumnName: 'conversationKey' })
  conversation: Conversation;

  @Column({ name: 'question_id', length: 255 })
  questionId: string;

  @Column({ name: 'answer_score', type: 'numeric', precision: 5, scale: 2 })
  answerScore: number;
}
