# Payment API

Payment API built with NestJS, Prisma, PostgreSQL and Stripe.

This project implements a simple order and payment flow:

- create an order in the database
- generate a Stripe `PaymentIntent` linked to that order
- confirm the payment
- receive Stripe webhook events
- update the order status

## Stack

- NestJS
- Prisma ORM
- PostgreSQL
- Stripe
- TypeScript

## Purpose

This project was created to study:

- API development with NestJS
- database access with Prisma
- payment gateway integration
- asynchronous flows with webhooks
- modular organization with modules, controllers, services, and DTOs

## Project structure

```text
src/
  orders/
    dto/
    orders.controller.ts
    orders.service.ts
    orders.module.ts
  payments/
    dto/
    payments.controller.ts
    payments.service.ts
    payments.module.ts
  prisma/
    prisma.service.ts
    prisma.module.ts
  app.module.ts
  main.ts

prisma/
  schema.prisma
  migrations/
```

## Main modules

### Orders

Responsible for:

- creating orders
- listing orders
- fetching an order by id

Each order contains:

- customer name
- customer email
- amount in cents
- status
- Stripe payment identifier

### Payments

Responsible for:

- creating `PaymentIntent`s
- confirming payments
- receiving Stripe webhooks

### Prisma

Responsible for exposing the `PrismaClient` for database access.

## Current flow rules

### Order

The order is created first in the database with the status:

```text
created
```

### PaymentIntent

After that, the API creates a Stripe `PaymentIntent` using:

- the order `amount`
- fixed currency `brl`

When the intent is created, the order is updated to:

```text
pending_payment
```

and receives the Stripe `paymentID`.

### Confirmation

The payment can be confirmed through an API endpoint.

When Stripe completes the payment successfully, the webhook updates the order to:

```text
paid
```

If the payment fails, the webhook updates it to:

```text
failed
```

## Possible order statuses

- `created`
- `pending_payment`
- `paid`
- `failed`

## Monetary values

The project works with amounts in cents.

Examples:

- `9900` = BRL 99.00
- `15000` = BRL 150.00

This avoids inconsistencies in calculations and keeps the amount aligned with Stripe's expected format.

## Environment variables

Create a `.env` file in the project root:

```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/payment_api"
STRIPE_API_KEY="sk_test_..."
STRIPE_WEBHOOK_SECRET="whsec_..."
PORT=3000
```

## Installation

```bash
npm install
```

## Important dependencies

In addition to the main dependencies, this project uses:

- `@prisma/client`
- `@prisma/adapter-pg`
- `pg`
- `stripe`
- `class-validator`
- `class-transformer`

## Database

Start PostgreSQL locally and then run the migrations:

```bash
npx prisma migrate dev
```

If you want to inspect the data:

```bash
npx prisma studio
```

## Running the project

Normal mode:

```bash
npm run start
```

Development mode:

```bash
npm run start:dev
```

Build:

```bash
npm run build
```

## Endpoints

### Create order

`POST /orders`

Body:

```json
{
  "customerName": "Order Test",
  "customerEmail": "ordertest@test.com",
  "amount": 15000
}
```

Expected response:

```json
{
  "id": 1,
  "customerName": "Order Test",
  "customerEmail": "ordertest@test.com",
  "amount": 15000,
  "status": "created",
  "paymentID": null,
  "createdAt": "2026-04-07T16:31:47.611Z"
}
```

### List orders

`GET /orders`

### Get order by id

`GET /orders/:id`

### Create PaymentIntent

`POST /payments/intent`

Body:

```json
{
  "orderId": 1
}
```

Expected response:

```json
{
  "paymentId": "pi_xxx",
  "status": "requires_payment_method",
  "amount": 15000,
  "currency": "brl"
}
```

### Confirm payment

`POST /payments/:id/confirm`

Example:

```text
POST /payments/pi_xxx/confirm
```

Expected success response:

```json
{
  "paymentId": "pi_xxx",
  "status": "succeeded",
  "amount": 15000,
  "currency": "brl"
}
```

If the payment has already been confirmed before, the API may return:

```json
{
  "statusCode": 409,
  "message": "Payment already completed",
  "error": "Conflict"
}
```

### Webhook

`POST /payments/webhook`

This endpoint receives events sent by Stripe.

Currently handled events:

- `payment_intent.succeeded`
- `payment_intent.payment_failed`

## Testing with Postman

### 1. Create an order

Make a request:

```http
POST http://localhost:3000/orders
Content-Type: application/json
```

Body:

```json
{
  "customerName": "Order Test",
  "customerEmail": "ordertest@test.com",
  "amount": 15000
}
```

### 2. Create a payment intent

```http
POST http://localhost:3000/payments/intent
Content-Type: application/json
```

Body:

```json
{
  "orderId": 1
}
```

### 3. Confirm the payment

```http
POST http://localhost:3000/payments/pi_xxx/confirm
```

No body is required if the endpoint uses a fixed test payment method in the backend.

## Testing webhook with Stripe CLI

Login:

```bash
stripe login
```

Listen for events and forward them to the local API:

```bash
stripe listen --forward-to localhost:3000/payments/webhook
```

When the listener starts, Stripe CLI provides a `webhook signing secret`.
That value must be configured in:

```env
STRIPE_WEBHOOK_SECRET="whsec_..."
```

## Flow summary

1. the order is created in the database
2. the `PaymentIntent` is created in Stripe
3. the order receives `paymentID` and changes to `pending_payment`
4. the payment is confirmed
5. Stripe sends a webhook
6. the order changes to `paid` or `failed`

## Future improvements

- remove hardcoded test payment method
- return `client_secret` for a real frontend integration
- create a dedicated table for payment attempts
- improve naming consistency between `paymentId` and `paymentID`
- add automated tests for orders, payments, and webhook
- improve Stripe error handling coverage

## Notes

- this API uses Stripe test mode
- amounts are sent in cents
- the webhook is an essential part of the flow because it finalizes the order status

