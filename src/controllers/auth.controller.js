import User from '../models/User.js';
import Service from '../models/Service.js';
import { AppError, asyncHandler, signToken } from '../utils/helpers.js';
import { emitToAdmins } from '../utils/realtime.js';

export const register = asyncHandler(async (req, res) => {
  const { name, email, password, phone, role, city, provider } = req.body;
  if (await User.exists({ email })) throw new AppError('An account with this email already exists', 409);
  const doc = { name, email, password, phone, role, city };
  if (role === 'provider') {
    const found = await Service.countDocuments({ _id: { $in: provider.services }, category: provider.category, isActive: true });
    if (found !== provider.services.length) throw new AppError('Selected services do not match the chosen category', 400);
    doc.provider = { ...provider, city: undefined, status: 'pending' };
  }
  const user = await User.create(doc);
  if (role === 'provider') emitToAdmins('provider:new', { id: user._id, name: user.name });
  res.status(201).json({ success: true, token: signToken(user), user });
});

export const login = asyncHandler(async (req, res) => {
  const user = await User.findOne({ email: req.body.email }).select('+password');
  if (!user || !(await user.comparePassword(req.body.password))) throw new AppError('Incorrect email or password', 401);
  if (!user.isActive) throw new AppError('This account has been disabled. Contact support', 403);
  res.json({ success: true, token: signToken(user), user });
});

export const me = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).populate('provider.services', 'name category');
  res.json({ success: true, user });
});

export const updateProfile = asyncHandler(async (req, res) => {
  Object.assign(req.user, req.body);
  await req.user.save();
  res.json({ success: true, user: req.user });
});

export const changePassword = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select('+password');
  if (!(await user.comparePassword(req.body.currentPassword))) throw new AppError('Current password is incorrect', 400);
  user.password = req.body.newPassword;
  await user.save();
  res.json({ success: true, message: 'Password updated' });
});
