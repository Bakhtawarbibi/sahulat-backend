import Stripe from 'stripe';
import { AppError } from './helpers.js';

// Pluggable payment provider. Add another entry (e.g. Safepay, JazzCash) and set PAYMENT_PROVIDER to switch.
const providers = {
  stripe: {
    enabled: () => Boolean(process.env.STRIPE_SECRET_KEY),
    client() {
      this._c ||= new Stripe(process.env.STRIPE_SECRET_KEY);
      return this._c;
    },
    async createCheckout({ booking, serviceName, customerEmail, successUrl, cancelUrl }) {
      const session = await this.client().checkout.sessions.create({
        mode: 'payment',
        customer_email: customerEmail,
        client_reference_id: String(booking._id),
        metadata: { bookingId: String(booking._id) },
        line_items: [{
          quantity: 1,
          price_data: {
            currency: process.env.PAYMENT_CURRENCY || 'pkr',
            unit_amount: Math.round(booking.price * 100),
            product_data: { name: `${serviceName} (${booking.code})` },
          },
        }],
        success_url: successUrl,
        cancel_url: cancelUrl,
      });
      return { id: session.id, url: session.url };
    },
    async retrieve(sessionId) {
      const s = await this.client().checkout.sessions.retrieve(sessionId);
      return { id: s.id, paid: s.payment_status === 'paid', bookingId: s.metadata?.bookingId };
    },
    parseWebhook(rawBody, signature) {
      const event = this.client().webhooks.constructEvent(rawBody, signature, process.env.STRIPE_WEBHOOK_SECRET);
      if (event.type !== 'checkout.session.completed') return null;
      const s = event.data.object;
      return { id: s.id, paid: s.payment_status === 'paid', bookingId: s.metadata?.bookingId };
    },
  },
};

export function getPaymentProvider() {
  const p = providers[process.env.PAYMENT_PROVIDER || 'stripe'];
  if (!p) throw new AppError('Unknown payment provider configured', 500);
  return p;
}
export const onlinePaymentsEnabled = () => getPaymentProvider().enabled();
