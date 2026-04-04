import { IsEmail, IsNumber, IsString, IsPositive } from 'class-validator';

export class CreateOrderDto {
  @IsString()
  customerName: string;

  @IsEmail()
  customerEmail: string;

  @IsNumber()
  @IsPositive()
  amount: number;
}
