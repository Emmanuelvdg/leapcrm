import { Field, InputType } from '@nestjs/graphql';

import {
  ArrayMaxSize,
  ArrayNotEmpty,
  IsArray,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';

import { UUIDScalarType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/scalars';
import {
  APPLICATION_EMAIL_HTML_MAX_LENGTH,
  APPLICATION_EMAIL_MAX_RECIPIENTS,
  APPLICATION_EMAIL_SUBJECT_MAX_LENGTH,
  APPLICATION_EMAIL_TEXT_MAX_LENGTH,
} from 'src/engine/core-modules/application/application-email/constants/application-email.constant';

@InputType('SendApplicationEmailInput')
export class SendApplicationEmailInputDTO {
  @IsArray()
  @ArrayNotEmpty()
  @ArrayMaxSize(APPLICATION_EMAIL_MAX_RECIPIENTS)
  @IsUUID('all', { each: true })
  @Field(() => [UUIDScalarType])
  recipientWorkspaceMemberIds: string[];

  @IsString()
  @IsNotEmpty()
  @MaxLength(APPLICATION_EMAIL_SUBJECT_MAX_LENGTH)
  @Field()
  subject: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(APPLICATION_EMAIL_TEXT_MAX_LENGTH)
  @Field()
  text: string;

  @IsString()
  @IsOptional()
  @MaxLength(APPLICATION_EMAIL_HTML_MAX_LENGTH)
  @Field(() => String, { nullable: true })
  html?: string | null;
}
