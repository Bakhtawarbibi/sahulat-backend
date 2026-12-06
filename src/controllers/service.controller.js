import Service from '../models/Service.js';
import User from '../models/User.js';
import Booking from '../models/Booking.js';
import { AppError, asyncHandler, escapeRegex } from '../utils/helpers.js';

export const listServices = asyncHandler(async (req, res) => {
  const { q, category, sort } = req.query;
  const filter = { isActive: true };
  if (['home', 'health'].includes(category)) filter.category = category;
  if (q) filter.$or = [{ name: new RegExp(escapeRegex(String(q)), 'i') }, { description: new RegExp(escapeRegex(String(q)), 'i') }];
  const order = { price_asc: { basePrice: 1 }, price_desc: { basePrice: -1 } }[sort] || { category: 1, name: 1 };
  const services = await Service.find(filter).sort(order);
  res.json({ success: true, count: services.length, services });
});

export const getService = asyncHandler(async (req, res) => {
  const key = req.params.idOrSlug;
  const service = await Service.findOne(/^[a-f\d]{24}$/i.test(key) ? { _id: key } : { slug: key });
  if (!service || (!service.isActive && req.user?.role !== 'admin')) throw new AppError('Service not found', 404);
  const providers = await User.find({ role: 'provider', isActive: true, 'provider.status': 'approved', 'provider.services': service._id })
    .select('name city provider.title provider.experience provider.rating provider.reviewsCount provider.completedJobs provider.isAvailable provider.availability')
    .sort({ 'provider.rating': -1 });
  res.json({ success: true, service, providers });
});

// ---- admin ----
export const adminListServices = asyncHandler(async (req, res) => {
  res.json({ success: true, services: await Service.find().sort({ category: 1, name: 1 }) });
});
export const createService = asyncHandler(async (req, res) => {
  res.status(201).json({ success: true, service: await Service.create(req.body) });
});
export const updateService = asyncHandler(async (req, res) => {
  const service = await Service.findById(req.params.id);
  if (!service) throw new AppError('Service not found', 404);
  Object.assign(service, req.body);
  await service.save();
  res.json({ success: true, service });
});
export const deleteService = asyncHandler(async (req, res) => {
  const service = await Service.findById(req.params.id);
  if (!service) throw new AppError('Service not found', 404);
  if (await Booking.exists({ service: service._id })) {
    service.isActive = false; // keep history intact
    await service.save();
    return res.json({ success: true, message: 'Service has bookings, so it was deactivated instead of deleted' });
  }
  await service.deleteOne();
  res.json({ success: true, message: 'Service deleted' });
});
