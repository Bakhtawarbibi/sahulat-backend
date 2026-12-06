import User from '../models/User.js';
import Service from '../models/Service.js';
import Review from '../models/Review.js';
import Booking from '../models/Booking.js';
import { AppError, asyncHandler } from '../utils/helpers.js';

const PUBLIC = 'name city createdAt provider.title provider.bio provider.experience provider.rating provider.reviewsCount provider.completedJobs provider.isAvailable provider.availability provider.services provider.category';

export const topProviders = asyncHandler(async (req, res) => {
  const providers = await User.find({ role: 'provider', isActive: true, 'provider.status': 'approved' })
    .select(PUBLIC).populate('provider.services', 'name').sort({ 'provider.rating': -1, 'provider.completedJobs': -1 }).limit(6);
  res.json({ success: true, providers });
});

export const getProvider = asyncHandler(async (req, res) => {
  const provider = await User.findOne({ _id: req.params.id, role: 'provider', isActive: true, 'provider.status': 'approved' })
    .select(PUBLIC).populate('provider.services', 'name slug category basePrice icon');
  if (!provider) throw new AppError('Provider not found', 404);
  const reviews = await Review.find({ provider: provider._id, isHidden: false })
    .populate('customer', 'name').populate('service', 'name').sort({ createdAt: -1 }).limit(30);
  res.json({ success: true, provider, reviews });
});

export const updateMyProfile = asyncHandler(async (req, res) => {
  const { city, services, ...rest } = req.body;
  const p = req.user.provider;
  if (services) {
    const ok = await Service.countDocuments({ _id: { $in: services }, category: p.category, isActive: true });
    if (ok !== services.length) throw new AppError('Services must belong to your category', 400);
    p.services = services;
  }
  Object.assign(p, rest);
  if (city !== undefined) req.user.city = city;
  req.user.markModified('provider');
  await req.user.save();
  res.json({ success: true, user: req.user });
});

export const myStats = asyncHandler(async (req, res) => {
  const id = req.user._id;
  const since = new Date(); since.setMonth(since.getMonth() - 5, 1); since.setHours(0, 0, 0, 0);
  const [totals, monthly, counts] = await Promise.all([
    Booking.aggregate([{ $match: { provider: id, status: 'completed' } }, { $group: { _id: null, earnings: { $sum: '$providerEarning' }, jobs: { $sum: 1 } } }]),
    Booking.aggregate([
      { $match: { provider: id, status: 'completed', scheduledAt: { $gte: since } } },
      { $group: { _id: { y: { $year: '$scheduledAt' }, m: { $month: '$scheduledAt' } }, earnings: { $sum: '$providerEarning' }, jobs: { $sum: 1 } } },
      { $sort: { '_id.y': 1, '_id.m': 1 } },
    ]),
    Booking.aggregate([{ $match: { provider: id } }, { $group: { _id: '$status', n: { $sum: 1 } } }]),
  ]);
  const pendingPayout = await Booking.aggregate([{ $match: { provider: id, status: 'completed', paymentStatus: 'paid' } }, { $group: { _id: null, v: { $sum: '$providerEarning' } } }]);
  res.json({
    success: true,
    stats: {
      earnings: totals[0]?.earnings || 0,
      completedJobs: totals[0]?.jobs || 0,
      paidEarnings: pendingPayout[0]?.v || 0,
      rating: req.user.provider.rating,
      reviewsCount: req.user.provider.reviewsCount,
      byStatus: Object.fromEntries(counts.map((c) => [c._id, c.n])),
      monthly: monthly.map((m) => ({ label: `${m._id.y}-${String(m._id.m).padStart(2, '0')}`, earnings: m.earnings, jobs: m.jobs })),
    },
  });
});

export const myReviews = asyncHandler(async (req, res) => {
  const reviews = await Review.find({ provider: req.user._id, isHidden: false })
    .populate('customer', 'name').populate('service', 'name').sort({ createdAt: -1 });
  res.json({ success: true, reviews });
});
