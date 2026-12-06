import Booking from '../models/Booking.js';
import Service from '../models/Service.js';
import User from '../models/User.js';
import Setting from '../models/Setting.js';
import { onlinePaymentsEnabled } from '../utils/paymentProvider.js';
import { AppError, asyncHandler, bookingCode, escapeRegex } from '../utils/helpers.js';
import { emitToUser, emitToAdmins } from '../utils/realtime.js';

const POPULATE = [
  { path: 'service', select: 'name category icon basePrice duration' },
  { path: 'customer', select: 'name phone email' },
  { path: 'provider', select: 'name phone city provider.title provider.rating' },
];

// What each actor may do from each state
const PROVIDER_FLOW = { pending: ['accepted', 'rejected'], accepted: ['on_the_way', 'cancelled'], on_the_way: ['in_progress'], in_progress: ['completed'] };
const CUSTOMER_FLOW = { pending: ['cancelled'], accepted: ['cancelled'] };

const notify = (booking, event) => {
  const payload = { id: booking._id, code: booking.code, status: booking.status, paymentStatus: booking.paymentStatus };
  emitToUser(booking.customer._id || booking.customer, event, payload);
  emitToUser(booking.provider._id || booking.provider, event, payload);
  emitToAdmins(event, payload);
};

export const createBooking = asyncHandler(async (req, res) => {
  const { service: serviceId, provider: providerId, scheduledAt, paymentMethod, ...rest } = req.body;
  if (scheduledAt.getTime() < Date.now() + 30 * 60 * 1000) throw new AppError('Please pick a time at least 30 minutes from now', 400);
  if (paymentMethod === 'online' && !onlinePaymentsEnabled()) throw new AppError('Online payment is not available right now. Choose cash on delivery', 400);

  const service = await Service.findOne({ _id: serviceId, isActive: true });
  if (!service) throw new AppError('Service not found', 404);
  const provider = await User.findOne({ _id: providerId, role: 'provider', isActive: true, 'provider.status': 'approved', 'provider.services': service._id });
  if (!provider) throw new AppError('This provider does not offer the selected service', 400);
  if (!provider.provider.isAvailable) throw new AppError('This provider is not taking bookings right now', 400);

  const clash = await Booking.exists({
    provider: provider._id, status: { $in: ['pending', 'accepted', 'on_the_way', 'in_progress'] },
    scheduledAt: { $gt: new Date(scheduledAt.getTime() - 60 * 60 * 1000), $lt: new Date(scheduledAt.getTime() + 60 * 60 * 1000) },
  });
  if (clash) throw new AppError('The provider already has a booking around that time. Please choose another slot', 409);

  const { commissionRate } = await Setting.get();
  const price = service.basePrice;
  const commissionAmount = Math.round((price * commissionRate) / 100);
  const booking = await Booking.create({
    code: bookingCode(), customer: req.user._id, provider: provider._id, service: service._id, scheduledAt, paymentMethod, ...rest,
    price, commissionRate, commissionAmount, providerEarning: price - commissionAmount,
    statusHistory: [{ status: 'pending', by: req.user._id }],
  });
  await booking.populate(POPULATE);
  notify(booking, 'booking:new');
  res.status(201).json({ success: true, booking });
});

export const myBookings = asyncHandler(async (req, res) => {
  const filter = req.user.role === 'provider' ? { provider: req.user._id } : { customer: req.user._id };
  if (req.query.status) filter.status = String(req.query.status);
  const bookings = await Booking.find(filter).populate(POPULATE).sort({ createdAt: -1 }).limit(200);
  res.json({ success: true, bookings });
});

export const getBooking = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id).populate(POPULATE);
  if (!booking) throw new AppError('Booking not found', 404);
  const uid = String(req.user._id);
  const owner = [String(booking.customer._id), String(booking.provider._id)].includes(uid);
  if (!owner && req.user.role !== 'admin') throw new AppError('You cannot view this booking', 403);
  res.json({ success: true, booking });
});

export const updateStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  const booking = await Booking.findById(req.params.id);
  if (!booking) throw new AppError('Booking not found', 404);
  const uid = String(req.user._id);

  if (req.user.role === 'provider') {
    if (String(booking.provider) !== uid) throw new AppError('This booking is not assigned to you', 403);
    if (req.user.provider.status !== 'approved') throw new AppError('Your provider account is not approved yet', 403);
    if (!PROVIDER_FLOW[booking.status]?.includes(status)) throw new AppError(`Cannot move a ${booking.status} booking to ${status}`, 400);
  } else if (req.user.role === 'customer') {
    if (String(booking.customer) !== uid) throw new AppError('This is not your booking', 403);
    if (!CUSTOMER_FLOW[booking.status]?.includes(status)) throw new AppError('This booking can no longer be cancelled', 400);
  } // admin: any transition

  const previous = booking.status;
  booking.status = status;
  booking.statusHistory.push({ status, by: req.user._id });

  if (status === 'completed' && previous !== 'completed') {
    if (booking.paymentMethod === 'cod') { booking.paymentStatus = 'paid'; booking.paidAt = new Date(); }
    await User.updateOne({ _id: booking.provider }, { $inc: { 'provider.completedJobs': 1 } });
  }
  if (['cancelled', 'rejected'].includes(status) && booking.paymentStatus === 'paid') booking.paymentStatus = 'refund_pending';
  await booking.save();
  await booking.populate(POPULATE);
  notify(booking, 'booking:update');
  res.json({ success: true, booking });
});

// ---- admin ----
export const adminBookings = asyncHandler(async (req, res) => {
  const { status, q } = req.query;
  const filter = {};
  if (status) filter.status = String(status);
  if (q) filter.code = new RegExp(escapeRegex(String(q)), 'i');
  const bookings = await Booking.find(filter).populate(POPULATE).sort({ createdAt: -1 }).limit(300);
  res.json({ success: true, bookings });
});

export const adminSetPaymentStatus = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id);
  if (!booking) throw new AppError('Booking not found', 404);
  booking.paymentStatus = req.body.paymentStatus;
  if (req.body.paymentStatus === 'paid') booking.paidAt = new Date();
  await booking.save();
  await booking.populate(POPULATE);
  notify(booking, 'booking:update');
  res.json({ success: true, booking });
});
