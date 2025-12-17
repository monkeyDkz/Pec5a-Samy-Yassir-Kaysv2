import * as functions from 'firebase-functions';
import onUserCreated from './onUserCreated';
import { approveVerification } from './approveVerification';
import { createOrder } from './createOrder';
import { stripeWebhook } from './stripeWebhook';
import { claimOrder } from './claimOrder';
import { processJob } from './processJob';
import { createStripePaymentIntent } from './modules/payments';
import { runMatching } from './modules/matching';
import { notifyOrderStatusChange } from './modules/notifications';
import { generateInvoicePdf } from './modules/invoices';
import { reviewVerification } from './modules/verifications';

export const userCreated = functions.auth.user().onCreate(onUserCreated);
export { approveVerification, createOrder, stripeWebhook, claimOrder, processJob, createStripePaymentIntent, runMatching, notifyOrderStatusChange, generateInvoicePdf, reviewVerification };
import { merchantAcceptOrder, courierUpdateOrderStatus, clientCancelOrder, adminForceCancelOrRefund } from './modules/orders';
import { openDispute, resolveDispute } from './modules/disputes';
import { moderateTarget } from './modules/moderation';

export { merchantAcceptOrder, courierUpdateOrderStatus, clientCancelOrder, adminForceCancelOrRefund, openDispute, resolveDispute, moderateTarget };
