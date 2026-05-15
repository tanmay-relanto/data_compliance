import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Tenant } from '../../tenants/entities/tenant.entity';

@Entity('forecast_submissions')
export class ForecastSubmission {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'user_id' })
  userId: string;

  @ManyToOne(() => Tenant, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: Tenant;

  @Column({ name: 'submit_by_user_id', length: 255 })
  submitByUserId: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
