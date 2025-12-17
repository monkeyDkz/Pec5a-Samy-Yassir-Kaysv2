import { z } from 'zod';

export const createOrderSchema = z.object({
  items: z.array(z.object({ productId: z.string(), qty: z.number().min(1) })),
  shopId: z.string(),
  address: z.object({ street: z.string(), city: z.string(), lat: z.number().optional(), lng: z.number().optional() }),
  paymentMethod: z.string().optional(),
});

export const reviewVerificationSchema = z.object({
  verificationId: z.string(),
  approve: z.boolean(),
  notes: z.string().optional(),
});

export const createPaymentIntentSchema = z.object({
  orderId: z.string(),
  amount: z.number().min(0),
  currency: z.string().min(3),
});

export const orderStatusUpdateSchema = z.object({
  orderId: z.string(),
  status: z.string()
});

export const cancelOrderSchema = z.object({
  orderId: z.string(),
  reason: z.string().optional()
});

export const disputeSchema = z.object({
  orderId: z.string(),
  openedBy: z.string(),
  reason: z.string(),
  description: z.string().optional()
});

export default { createOrderSchema, reviewVerificationSchema, createPaymentIntentSchema, orderStatusUpdateSchema, cancelOrderSchema, disputeSchema };
