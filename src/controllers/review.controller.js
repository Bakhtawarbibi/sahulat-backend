import Review from '../models/Review.js';
import Booking from '../models/Booking.js';
import User from '../models/User.js';
import { AppError, asyncHandler } from '../utils/helpers.js';

export async function recomputeRating(providerId) {
  const [agg] = await Review.aggregate([{ $match: { provider: providerId, isHidden: false } }, { $group: { _id: null, avg: { $avg: '$rating' }, n: { $sum: 1 } } }]);
  await User.updateOne({ _id: providerId }, { 'provider.rating': agg ? Math.round(agg.avg * 10) / 10 : 0, 'provider.reviewsCount': agg?.n || 0 });
}

export const createReview = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.body.booking);
  if (!booking || String(booking.customer) !== String(req.user._id)) throw new AppError('Booking not found', 404);
  if (booking.status !== 'completed') throw new AppError('You can review a booking once it is completed', 400);
  if (booking.reviewed) throw new AppError('You already reviewed this booking', 409);
  const review = await Review.create({
    booking: booking._id, customer: req.user._id, provider: booking.provider, service: booking.service,
    rating: req.body.rating, comment: req.body.comment,
  });
  booking.reviewed = true;
  await booking.save();
  await recomputeRating(booking.provider);
  res.status(201).json({ success: true, review });
});

export const adminListReviews = asyncHandler(async (req, res) => {
  const reviews = await Review.find().populate('customer', 'name').populate('provider', 'name').populate('service', 'name').sort({ createdAt: -1 }).limit(300);
  res.json({ success: true, reviews });
});

export const toggleHidden = asyncHandler(async (req, res) => {
  const review = await Review.findById(req.params.id);
  if (!review) throw new AppError('Review not found', 404);
  review.isHidden = !review.isHidden;
  await review.save();
  await recomputeRating(review.provider);
  res.json({ success: true, review });
});
