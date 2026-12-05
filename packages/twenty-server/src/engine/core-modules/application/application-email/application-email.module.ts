import { Module } from '@nestjs/common';

import { ApplicationEmailResolver } from 'src/engine/core-modules/application/application-email/application-email.resolver';
import { ApplicationEmailService } from 'src/engine/core-modules/application/application-email/services/application-email.service';

@Module({
  providers: [ApplicationEmailService, ApplicationEmailResolver],
  exports: [ApplicationEmailService],
})
export class ApplicationEmailModule {}
