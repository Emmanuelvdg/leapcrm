import { QueryRunner } from 'typeorm';

import { RegisteredInstanceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-instance-command.decorator';
import { FastInstanceCommand } from 'src/engine/core-modules/upgrade/interfaces/fast-instance-command.interface';

@RegisteredInstanceCommand('2.33.0', 1796094336450)
export class CreateNotificationTableFastInstanceCommand implements FastInstanceCommand {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('CREATE TABLE "core"."notification" ("workspaceId" uuid NOT NULL, "id" uuid NOT NULL DEFAULT uuid_generate_v4(), "recipientWorkspaceMemberId" uuid NOT NULL, "title" character varying NOT NULL, "body" text, "link" character varying, "source" character varying, "readAt" TIMESTAMP WITH TIME ZONE, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_705b6c7cdf9b2c2ff7ac7872cb7" PRIMARY KEY ("id"))');
    await queryRunner.query('CREATE INDEX "IDX_NOTIFICATION_WORKSPACE_ID_RECIPIENT_CREATED_AT" ON "core"."notification" ("workspaceId", "recipientWorkspaceMemberId", "createdAt") ');
    await queryRunner.query('CREATE INDEX "IDX_NOTIFICATION_CREATED_AT" ON "core"."notification" ("createdAt") ');
    await queryRunner.query('ALTER TABLE "core"."notification" ADD CONSTRAINT "FK_972838d477a2be7879a8cfda49a" FOREIGN KEY ("workspaceId") REFERENCES "core"."workspace"("id") ON DELETE CASCADE ON UPDATE NO ACTION');
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('ALTER TABLE "core"."notification" DROP CONSTRAINT "FK_972838d477a2be7879a8cfda49a"');
    await queryRunner.query('DROP INDEX "core"."IDX_NOTIFICATION_CREATED_AT"');
    await queryRunner.query('DROP INDEX "core"."IDX_NOTIFICATION_WORKSPACE_ID_RECIPIENT_CREATED_AT"');
    await queryRunner.query('DROP TABLE "core"."notification"');
  }
}
