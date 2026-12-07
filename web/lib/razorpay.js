'use client';
// Opens Razorpay's payment popup. Used for shop orders AND session bookings.
function loadScript() {
  return new Promise((resolve, reject) => {
    if (window.Razorpay) return resolve();
    const s = document.createElement('script');
    s.src = 'https://checkout.razorpay.com/v1/checkout.js';
    s.onload = resolve;
    s.onerror = () => reject(new Error('Could not load the payment window. Check your connection.'));
    document.body.appendChild(s);
  });
}

/** payment = { keyId, razorpayOrderId, amount, currency } from the API. Resolves with Razorpay's 3 proof values, rejects if closed. */
export async function payWithRazorpay({ payment, name, description, prefill }) {
  await loadScript();
  return new Promise((resolve, reject) => {
    const rzp = new window.Razorpay({
      key: payment.keyId, order_id: payment.razorpayOrderId, amount: payment.amount, currency: payment.currency,
      name, description, prefill, theme: { color: '#01D4E5' },
      handler: (res) => resolve(res), // { razorpay_order_id, razorpay_payment_id, razorpay_signature }
      modal: { ondismiss: () => reject(new Error('Payment window closed. Your order is saved. You can pay from your account.')) },
    });
    rzp.on('payment.failed', (r) => reject(new Error(r.error?.description || 'Payment failed. Please try again.')));
    rzp.open();
  });
}
