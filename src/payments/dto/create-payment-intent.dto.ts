import { IsIn, IsInt, Min } from 'class-validator';

export class CreatePaymentIntentDto {
  @IsInt()
  @Min(1)
  orderId: number;

  @IsInt()
  @Min(50)
  amount: number;

  @IsIn(['brl', 'usd'])
  currency: string = 'brl';
}
