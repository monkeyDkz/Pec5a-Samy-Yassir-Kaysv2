"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.moderateTarget = exports.resolveDispute = exports.openDispute = exports.adminForceCancelOrRefund = exports.clientCancelOrder = exports.courierUpdateOrderStatus = exports.merchantAcceptOrder = exports.reviewVerification = exports.generateInvoicePdf = exports.notifyOrderStatusChange = exports.runMatching = exports.createStripePaymentIntent = exports.processJob = exports.claimOrder = exports.stripeWebhook = exports.createOrder = exports.approveVerification = exports.userCreated = void 0;
const functions = __importStar(require("firebase-functions"));
const onUserCreated_1 = __importDefault(require("./onUserCreated"));
const approveVerification_1 = require("./approveVerification");
Object.defineProperty(exports, "approveVerification", { enumerable: true, get: function () { return approveVerification_1.approveVerification; } });
const createOrder_1 = require("./createOrder");
Object.defineProperty(exports, "createOrder", { enumerable: true, get: function () { return createOrder_1.createOrder; } });
const stripeWebhook_1 = require("./stripeWebhook");
Object.defineProperty(exports, "stripeWebhook", { enumerable: true, get: function () { return stripeWebhook_1.stripeWebhook; } });
const claimOrder_1 = require("./claimOrder");
Object.defineProperty(exports, "claimOrder", { enumerable: true, get: function () { return claimOrder_1.claimOrder; } });
const processJob_1 = require("./processJob");
Object.defineProperty(exports, "processJob", { enumerable: true, get: function () { return processJob_1.processJob; } });
const payments_1 = require("./modules/payments");
Object.defineProperty(exports, "createStripePaymentIntent", { enumerable: true, get: function () { return payments_1.createStripePaymentIntent; } });
const matching_1 = require("./modules/matching");
Object.defineProperty(exports, "runMatching", { enumerable: true, get: function () { return matching_1.runMatching; } });
const notifications_1 = require("./modules/notifications");
Object.defineProperty(exports, "notifyOrderStatusChange", { enumerable: true, get: function () { return notifications_1.notifyOrderStatusChange; } });
const invoices_1 = require("./modules/invoices");
Object.defineProperty(exports, "generateInvoicePdf", { enumerable: true, get: function () { return invoices_1.generateInvoicePdf; } });
const verifications_1 = require("./modules/verifications");
Object.defineProperty(exports, "reviewVerification", { enumerable: true, get: function () { return verifications_1.reviewVerification; } });
exports.userCreated = functions.auth.user().onCreate(onUserCreated_1.default);
const orders_1 = require("./modules/orders");
Object.defineProperty(exports, "merchantAcceptOrder", { enumerable: true, get: function () { return orders_1.merchantAcceptOrder; } });
Object.defineProperty(exports, "courierUpdateOrderStatus", { enumerable: true, get: function () { return orders_1.courierUpdateOrderStatus; } });
Object.defineProperty(exports, "clientCancelOrder", { enumerable: true, get: function () { return orders_1.clientCancelOrder; } });
Object.defineProperty(exports, "adminForceCancelOrRefund", { enumerable: true, get: function () { return orders_1.adminForceCancelOrRefund; } });
const disputes_1 = require("./modules/disputes");
Object.defineProperty(exports, "openDispute", { enumerable: true, get: function () { return disputes_1.openDispute; } });
Object.defineProperty(exports, "resolveDispute", { enumerable: true, get: function () { return disputes_1.resolveDispute; } });
const moderation_1 = require("./modules/moderation");
Object.defineProperty(exports, "moderateTarget", { enumerable: true, get: function () { return moderation_1.moderateTarget; } });
