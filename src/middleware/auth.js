import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { AppError, asyncHandler } from '../utils/helpers.js';

export const protect = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) throw new AppError('Please log in to continue', 401);
  let decoded;
  try {
    decoded = jwt.verify(header.slice(7), process.env.JWT_SECRET);
  } catch {
    throw new AppError('Your session has expired. Please log in again', 401);
  }
  const user = await User.findById(decoded.id);
  if (!user || !user.isActive) throw new AppError('This account no longer exists or has been disabled', 401);
  req.user = user;
  next();
});

export const restrictTo = (...roles) => (req, res, next) =>
  roles.includes(req.user.role) ? next() : next(new AppError('You do not have permission to perform this action', 403));

export const approvedProvider = (req, res, next) =>
  req.user.provider?.status === 'approved' ? next() : next(new AppError('Your provider account is not approved yet', 403));
