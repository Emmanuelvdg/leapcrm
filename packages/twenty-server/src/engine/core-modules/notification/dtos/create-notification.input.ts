import { Field, InputType } from '@nestjs/graphql';

import {
  ArrayMaxSize,
  ArrayNotEmpty,
  IsArray,
  IsBoolean,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';

import { UUIDScalarType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/scalars';

@InputType('CreateNotificationInput')
export class CreateNotificationInput {
  @IsArray()
  @ArrayNotEmpty()
  @ArrayMaxSize(500)
  @IsUUID('all', { each: true })
  @Field(() => [UUIDScalarType])
  recipientWorkspaceMemberIds: string[];

  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  @Field()
  title: string;

  @IsString()
  @IsOptional()
  @MaxLength(5000)
  @Field(() => String, { nullable: true })
  body?: string | null;

  @IsString()
  @IsOptional()
  @MaxLength(2048)
  @Field(() => String, { nullable: true })
  link?: string | null;

  @IsBoolean()
  @IsOptional()
  @Field(() => Boolean, { nullable: true })
  shouldSendEmail?: boolean | null;
}
