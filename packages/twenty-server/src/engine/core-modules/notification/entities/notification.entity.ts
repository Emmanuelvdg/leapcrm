import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { WorkspaceRelatedEntity } from 'src/engine/workspace-manager/types/workspace-related-entity';

// Lives in core rather than as a workspace object so that reads can be pinned
// to the caller's workspace member: object-level permissions cannot restrict a
// user to rows addressed to them.
@Index('IDX_NOTIFICATION_WORKSPACE_ID_RECIPIENT_CREATED_AT', [
  'workspaceId',
  'recipientWorkspaceMemberId',
  'createdAt',
])
@Index('IDX_NOTIFICATION_CREATED_AT', ['createdAt'])
@Entity({ name: 'notification', schema: 'core' })
export class NotificationEntity extends WorkspaceRelatedEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  // References workspaceMember in the workspace schema, so no foreign key.
  @Column({ type: 'uuid', nullable: false })
  recipientWorkspaceMemberId: string;

  @Column({ type: 'varchar', nullable: false })
  title: string;

  @Column({ type: 'text', nullable: true })
  body: string | null;

  @Column({ type: 'varchar', nullable: true })
  link: string | null;

  @Column({ type: 'varchar', nullable: true })
  source: string | null;

  @Column({ type: 'timestamptz', nullable: true })
  readAt: Date | null;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;
}
