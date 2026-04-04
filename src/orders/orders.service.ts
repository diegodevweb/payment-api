import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateOrderDto } from './dto/create-order.dto';

type OrderStatus = 'created' | 'pending_payment' | 'paid' | 'failed';

export interface Order {
  id: number;
  customerName: string;
  customerEmail: string;
  amount: number;
  status: OrderStatus;
  createdAt: Date;
}

@Injectable()
export class OrdersService {
  private orders: Order[] = [];
  private currentId = 1;

  create(createOrderDto: CreateOrderDto): Order {
    const order: Order = {
      id: this.currentId++,
      customerName: createOrderDto.customerName,
      customerEmail: createOrderDto.customerEmail,
      amount: createOrderDto.amount,
      status: 'created',
      createdAt: new Date(),
    };
    this.orders.push(order);
    return order;
  }

  findAll(): Order[] {
    return this.orders;
  }

  findOne(id: number): Order {
    const order = this.orders.find(o => o.id === id);
    if (!order) throw new NotFoundException(`Order #${id} not found`);
    return order;
  }
}
