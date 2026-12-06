import User from '../models/User.js';
import Booking from '../models/Booking.js';
import Review from '../models/Review.js';
import Complaint from '../models/Complaint.js';
import Setting from '../models/Setting.js';
import { AppError, asyncHandler, escapeRegex } from '../utils/helpers.js';
import { emitToUser } from '../utils/realtime.js';

export const stats = asyncHandler(async (req, res) => {
  const since = new Date(); since.setMonth(since.getMonth() - 5, 1); since.setHours(0, 0, 0, 0);
  const [users, pendingProviders, byStatus, revenue, monthly, topServices, recent, openComplaints, reviewsCount] = await Promise.all([
    User.aggregate([{ $group: { _id: '$role', n: { $sum: 1 } } }]),
    User.countDocuments({ role: 'provider', 'provider.status': 'pending' }),
    Booking.aggregate([{ $group: { _id: '$status', n: { $sum: 1 } } }]),
    Booking.aggregate([{ $match: { status: 'completed' } }, { $group: { _id: null, gross: { $sum: '$price' }, commission: { $sum: '$commissionAmount' }, payouts: { $sum: '$providerEarning' } } }]),
    Booking.aggregate([
      { $match: { status: 'completed', scheduledAt: { $gte: since } } },
      { $group: { _id: { y: { $year: '$scheduledAt' }, m: { $month: '$scheduledAt' } }, gross: { $sum: '$price' }, commission: { $sum: '$commissionAmount' }, jobs: { $sum: 1 } } },
      { $sort: { '_id.y': 1, '_id.m': 1 } },
    ]),
    Booking.aggregate([
      { $group: { _id: '$service', bookings: { $sum: 1 }, revenue: { $sum: { $cond: [{ $eq: ['$status', 'completed'] }, '$price', 0] } } } },
      { $sort: { bookings: -1 } }, { $limit: 5 },
      { $lookup: { from: 'services', localField: '_id', foreignField: '_id', as: 's' } },
      { $project: { bookings: 1, revenue: 1, name: { $arrayElemAt: ['$s.name', 0] } } },
    ]),
    Booking.find().populate('service', 'name').populate('customer', 'name').populate('provider', 'name').sort({ createdAt: -1 }).limit(8),
    Complaint.countDocuments({ status: 'open' }),
    Review.countDocuments(),
  ]);
  res.json({
    success: true,
    stats: {
      users: Object.fromEntries(users.map((u) => [u._id, u.n])),
      pendingProviders, openComplaints, reviewsCount,
      byStatus: Object.fromEntries(byStatus.map((s) => [s._id, s.n])),
      revenue: revenue[0] || { gross: 0, commission: 0, payouts: 0 },
      monthly: monthly.map((m) => ({ label: `${m._id.y}-${String(m._id.m).padStart(2, '0')}`, gross: m.gross, commission: m.commission, jobs: m.jobs })),
      topServices, recent,
    },
  });
});

export const listUsers = asyncHandler(async (req, res) => {
  const { role, q } = req.query;
  const filter = {};
  if (['customer', 'provider', 'admin'].includes(role)) filter.role = role;
  if (q) { const r = new RegExp(escapeRegex(String(q)), 'i'); filter.$or = [{ name: r }, { email: r }]; }
  res.json({ success: true, users: await User.find(filter).sort({ createdAt: -1 }).limit(300) });
});

export const toggleUserActive = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw new AppError('User not found', 404);
  if (user.role === 'admin') throw new AppError('Admin accounts cannot be disabled here', 403);
  user.isActive = !user.isActive;
  await user.save();
  res.json({ success: true, user });
});

export const listProviders = asyncHandler(async (req, res) => {
  const filter = { role: 'provider' };
  if (['pending', 'approved', 'rejected'].includes(req.query.status)) filter['provider.status'] = req.query.status;
  const providers = await User.find(filter).populate('provider.services', 'name').sort({ createdAt: -1 });
  res.json({ success: true, providers });
});

const decide = (status) => asyncHandler(async (req, res) => {
  const user = await User.findOne({ _id: req.params.id, role: 'provider' });
  if (!user) throw new AppError('Provider not found', 404);
  user.provider.status = status;
  user.provider.rejectionReason = status === 'rejected' ? req.body.reason || 'Application did not meet our requirements' : undefined;
  user.markModified('provider');
  await user.save();
  emitToUser(user._id, 'provider:decision', { status });
  res.json({ success: true, user });
});
export const approveProvider = decide('approved');
export const rejectProvider = decide('rejected');

export const getSettings = asyncHandler(async (req, res) => res.json({ success: true, settings: await Setting.get() }));
export const updateSettings = asyncHandler(async (req, res) => {
  const settings = await Setting.get();
  settings.commissionRate = req.body.commissionRate; // applies to new bookings only; existing bookings keep their rate
  await settings.save();
  res.json({ success: true, settings });
});
