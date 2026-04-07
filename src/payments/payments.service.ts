import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from 'src/prisma/prisma.service';
import Stripe from 'stripe';

@Injectable()
export class PaymentsService {
  private stripe: Stripe;
  private prisma: PrismaService;
  constructor(private configService: ConfigService) {
    const key = this.configService.get<string>('STRIPE_API_KEY');
    if (!key) {
      throw new Error('Stripe API key not found');
    }
    this.stripe = new Stripe(key);
  }

  async createPaymentIntent(orderId: number, amount: number) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
    });

    if (!order) throw new NotFoundException(`Order #${orderId} not found`);

    if (order.status !== 'created') {
      throw new BadRequestException(`Order #${orderId} already has a payment`);
    }

    const paymentIntent = await this.stripe.paymentIntents.create({
      amount,
      currency: 'brl',
      automatic_payment_methods: {
        enabled: true,
      },
    });

    await this.prisma.order.update({
      where: { id: orderId },
      data: {
        paymentID: paymentIntent.id,
        status: 'pending_payment',
      },
    });

    return {
      paymentId: paymentIntent.id,
      status: paymentIntent.status,
      amount: paymentIntent.amount,
      currency: paymentIntent.currency,
    };
  }
}
