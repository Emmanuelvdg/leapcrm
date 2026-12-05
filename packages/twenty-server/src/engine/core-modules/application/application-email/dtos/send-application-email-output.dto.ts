import { Field, Int, ObjectType } from '@nestjs/graphql';

@ObjectType('SendApplicationEmailOutput')
export class SendApplicationEmailOutputDTO {
  // Recipients that are not workspace members or have no email are left out.
  @Field(() => Int)
  queuedEmailCount: number;
}
