import { Entity, PrimaryColumn, Column } from 'typeorm';

@Entity('scorecard_questions')
export class ScorecardQuestion {
  @PrimaryColumn({ name: 'scorecard_id', length: 255 })
  scorecardId: string;

  @PrimaryColumn({ name: 'question_id', length: 255 })
  questionId: string;

  @Column({ name: 'workspace_id', length: 255 })
  workspaceId: string;
}
