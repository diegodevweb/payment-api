import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service';
import Stripe from 'stripe';

@Injectable()
export class PaymentsService {
  private stripe: Stripe;
  constructor(
    private configService: ConfigService,
    private prisma: PrismaService,
  ) {
    const key = this.configService.get<string>('STRIPE_API_KEY');
    if (!key) {
      throw new Error('Stripe API key not found');
    }
    this.stripe = new Stripe(key);
  }

  async createPaymentIntent(orderId: number) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
    });

    if (!order) throw new NotFoundException(`Order #${orderId} not found`);

    if (order.status !== 'created') {
      throw new BadRequestException(`Order #${orderId} already has a payment`);
    }

    const paymentIntent = await this.stripe.paymentIntents.create({
      amount: order.amount,
      currency: 'brl',
      automatic_payment_methods: {
        enabled: true,
        allow_redirects: 'never',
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

  async handleWebhook(signature: string, rawBody: Buffer) {
    const webhookSecret = this.configService.get<string>(
      'STRIPE_WEBHOOK_SECRET',
    );

    let event: Stripe.Event;

    try {
      event = this.stripe.webhooks.constructEvent(
        rawBody,
        signature,
        webhookSecret!,
      );
    } catch {
      throw new BadRequestException('Invalid webhook signature');
    }

    switch (event.type) {
      case 'payment_intent.succeeded':
        await this.handlePaymentSucceeded(event.data.object);
        break;
      case 'payment_intent.payment_failed':
        await this.handlePaymentFailed(event.data.object);
        break;
    }

    return { received: true };
  }

  private async handlePaymentSucceeded(paymentIntent: Stripe.PaymentIntent) {
    await this.prisma.order.updateMany({
      where: { paymentID: paymentIntent.id },
      data: { status: 'paid' },
    });
  }

  private async handlePaymentFailed(paymentIntent: Stripe.PaymentIntent) {
    await this.prisma.order.updateMany({
      where: { paymentID: paymentIntent.id },
      data: { status: 'failed' },
    });
  }

  async confirmPaymentIntent(paymentIntentId: string) {
    try {
      const paymentIntent = await this.stripe.paymentIntents.confirm(
        paymentIntentId,
        {
          payment_method: 'pm_card_visa',
        },
      );

      return {
        paymentID: paymentIntent.id,
        status: paymentIntent.status,
        amount: paymentIntent.amount,
        currency: paymentIntent.currency,
      };
    } catch (error) {
      if (
        error &&
        typeof error === 'object' &&
        'code' in error &&
        error.code === 'payment_intent_unexpected_state'
      ) {
        throw new ConflictException('Payment already completed');
      }

      throw new BadRequestException('Unable to confirm payment');
    }
  }
}
