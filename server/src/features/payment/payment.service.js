import logger from '#config/logger';
import ApiError from '#common/utils/ApiError';
import Order from '#features/order/order.model';
import * as orderService from '#features/order/order.service';
import * as bookingService from '#features/booking/booking.service';
import * as razorpay from '#features/payment/razorpay.provider';
import { toCustomerOrder } from '#features/order/order.helpers';

/** Browser callback after the Razorpay popup. The webhook is the safety net if this never arrives. */
export async function verifyCheckoutPayment(userId, body) {
  const order = await Order.findOne({ _id: body.orderId, user: userId });
  if (!order || order.payment.providerOrderId !== body.razorpay_order_id) throw ApiError.notFound('Order not found');

  const valid = razorpay.verifyPaymentSignature({
    orderId: body.razorpay_order_id,
    paymentId: body.razorpay_payment_id,
    signature: body.razorpay_signature,
  });
  if (!valid) throw ApiError.badRequest('Payment verification failed', { code: 'INVALID_SIGNATURE' });

  const updated = await orderService.markOrderPaid({ providerOrderId: body.razorpay_order_id, paymentId: body.razorpay_payment_id });
  return toCustomerOrder(updated);
}

/** Razorpay -> us. Throwing makes Razorpay retry later (what we want for transient DB errors). */
export async function handleWebhook(event) {
  const type = event?.event;
  const payment = event?.payload?.payment?.entity;
  const refund = event?.payload?.refund?.entity;

  switch (type) {
    case 'payment.captured':
    case 'order.paid': {
      if (!payment?.order_id) return;
      // a session booking? (null when this Razorpay order is not a booking -> then it is a shop order)
      const booking = await bookingService.markBookingPaid({ providerOrderId: payment.order_id, paymentId: payment.id, amount: payment.amount });
      if (!booking) await orderService.markOrderPaid({ providerOrderId: payment.order_id, paymentId: payment.id, amount: payment.amount });
      return;
    }
    case 'payment.failed':
      if (payment?.order_id) {
        await orderService.recordPaymentFailure(payment.order_id, payment.error_description);
        await bookingService.recordPaymentFailure(payment.order_id, payment.error_description);
      }
      return;
    case 'refund.processed':
      if (refund?.payment_id) {
        await orderService.recordRefundProcessed({ paymentId: refund.payment_id, refundId: refund.id, amount: refund.amount });
        await bookingService.recordRefundProcessed({ paymentId: refund.payment_id, refundId: refund.id, amount: refund.amount });
      }
      return;
    default:
      logger.debug({ type }, 'ignored razorpay event');
  }
}
