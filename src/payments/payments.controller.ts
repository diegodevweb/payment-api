import * as common from '@nestjs/common';
import { PaymentsService } from './payments.service';
import { CreatePaymentIntentDto } from './dto/create-payment-intent.dto';

@common.Controller('payments')
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @common.Post('intent')
  createIntent(@common.Body() body: CreatePaymentIntentDto) {
    return this.paymentsService.createPaymentIntent(body.orderId);
  }

  @common.Post(':id/confirm')
  confirmPayment(@common.Param('id') id: string) {
    return this.paymentsService.confirmPaymentIntent(id);
  }

  @common.Post('webhook')
  handleWebhook(
    @common.Headers('stripe-signature') signature: string,
    @common.Req() req: common.RawBodyRequest<Request>,
  ) {
    return this.paymentsService.handleWebhook(signature, req.rawBody!);
  }
}
