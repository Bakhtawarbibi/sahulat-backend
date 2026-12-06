import Booking from '../models/Booking.js';
import { getPaymentProvider, onlinePaymentsEnabled } from '../utils/paymentProvider.js';
import { AppError, asyncHandler } from '../utils/helpers.js';
import { emitToUser, emitToAdmins } from '../utils/realtime.js';

const clientUrl = () => (process.env.CLIENT_URL || '').split(',')[0].trim().replace(/\/$/, '');

export const config = (req, res) => res.json({ success: true, cod: true, online: onlinePaymentsEnabled(), currency: (process.env.PAYMENT_CURRENCY || 'pkr').toUpperCase() });

async function markPaid(bookingId, sessionId) {
  const booking = await Booking.findOneAndUpdate(
    { _id: bookingId, paymentStatus: 'unpaid' },
    { paymentStatus: 'paid', paidAt: new Date(), paymentRef: sessionId },
    { new: true },
  );
  if (booking) {
    const payload = { id: booking._id, code: booking.code, status: booking.status, paymentStatus: 'paid' };
    emitToUser(booking.customer, 'booking:update', payload);
    emitToUser(booking.provider, 'booking:update', payload);
    emitToAdmins('booking:update', payload);
  }
  return booking;
}

export const createCheckout = asyncHandler(async (req, res) => {
  if (!onlinePaymentsEnabled()) throw new AppError('Online payment is not configured', 400);
  const booking = await Booking.findById(req.params.bookingId).populate('service', 'name');
  if (!booking || String(booking.customer) !== String(req.user._id)) throw new AppError('Booking not found', 404);
  if (booking.paymentMethod !== 'online') throw new AppError('This booking is set to cash on delivery', 400);
  if (booking.paymentStatus !== 'unpaid') throw new AppError('This booking is already paid', 400);
  if (['cancelled', 'rejected'].includes(booking.status)) throw new AppError('This booking is closed', 400);
  const session = await getPaymentProvider().createCheckout({
    booking, serviceName: booking.service.name, customerEmail: req.user.email,
    successUrl: `${clientUrl()}/bookings?session_id={CHECKOUT_SESSION_ID}`,
    cancelUrl: `${clientUrl()}/bookings?payment=cancelled`,
  });
  res.json({ success: true, url: session.url });
});

// Called by the frontend after redirect back from the provider (works even without webhooks).
export const verifyPayment = asyncHandler(async (req, res) => {
  const sessionId = String(req.query.session_id || '');
  if (!sessionId) throw new AppError('session_id is required', 400);
  const result = await getPaymentProvider().retrieve(sessionId);
  const booking = await Booking.findById(result.bookingId);
  if (!booking || String(booking.customer) !== String(req.user._id)) throw new AppError('Booking not found', 404);
  if (result.paid) await markPaid(booking._id, result.id);
  res.json({ success: true, paid: result.paid });
});

// Raw-body route registered in app.js before express.json()
export const webhook = asyncHandler(async (req, res) => {
  if (!onlinePaymentsEnabled() || !process.env.STRIPE_WEBHOOK_SECRET) return res.status(200).json({ received: false });
  const result = getPaymentProvider().parseWebhook(req.body, req.headers['stripe-signature']);
  if (result?.paid && result.bookingId) await markPaid(result.bookingId, result.id);
  res.json({ received: true });
});
