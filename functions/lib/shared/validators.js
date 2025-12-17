"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.disputeSchema = exports.cancelOrderSchema = exports.orderStatusUpdateSchema = exports.createPaymentIntentSchema = exports.reviewVerificationSchema = exports.createOrderSchema = void 0;
const zod_1 = require("zod");
exports.createOrderSchema = zod_1.z.object({
    items: zod_1.z.array(zod_1.z.object({ productId: zod_1.z.string(), qty: zod_1.z.number().min(1) })),
    shopId: zod_1.z.string(),
    address: zod_1.z.object({ street: zod_1.z.string(), city: zod_1.z.string(), lat: zod_1.z.number().optional(), lng: zod_1.z.number().optional() }),
    paymentMethod: zod_1.z.string().optional(),
});
exports.reviewVerificationSchema = zod_1.z.object({
    verificationId: zod_1.z.string(),
    approve: zod_1.z.boolean(),
    notes: zod_1.z.string().optional(),
});
exports.createPaymentIntentSchema = zod_1.z.object({
    orderId: zod_1.z.string(),
    amount: zod_1.z.number().min(0),
    currency: zod_1.z.string().min(3),
});
exports.orderStatusUpdateSchema = zod_1.z.object({
    orderId: zod_1.z.string(),
    status: zod_1.z.string()
});
exports.cancelOrderSchema = zod_1.z.object({
    orderId: zod_1.z.string(),
    reason: zod_1.z.string().optional()
});
exports.disputeSchema = zod_1.z.object({
    orderId: zod_1.z.string(),
    openedBy: zod_1.z.string(),
    reason: zod_1.z.string(),
    description: zod_1.z.string().optional()
});
exports.default = { createOrderSchema: exports.createOrderSchema, reviewVerificationSchema: exports.reviewVerificationSchema, createPaymentIntentSchema: exports.createPaymentIntentSchema, orderStatusUpdateSchema: exports.orderStatusUpdateSchema, cancelOrderSchema: exports.cancelOrderSchema, disputeSchema: exports.disputeSchema };
