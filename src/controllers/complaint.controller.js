import Complaint from '../models/Complaint.js';
import Booking from '../models/Booking.js';
import { AppError, asyncHandler } from '../utils/helpers.js';
import { emitToAdmins } from '../utils/realtime.js';

export const createComplaint = asyncHandler(async (req, res) => {
  if (req.body.booking) {
    const b = await Booking.findById(req.body.booking);
    const uid = String(req.user._id);
    if (!b || ![String(b.customer), String(b.provider)].includes(uid)) throw new AppError('Booking not found', 404);
  }
  const complaint = await Complaint.create({ ...req.body, user: req.user._id });
  emitToAdmins('complaint:new', { id: complaint._id });
  res.status(201).json({ success: true, complaint });
});

export const myComplaints = asyncHandler(async (req, res) => {
  res.json({ success: true, complaints: await Complaint.find({ user: req.user._id }).sort({ createdAt: -1 }) });
});

export const adminListComplaints = asyncHandler(async (req, res) => {
  const filter = req.query.status ? { status: String(req.query.status) } : {};
  const complaints = await Complaint.find(filter).populate('user', 'name email role').populate('booking', 'code').sort({ createdAt: -1 }).limit(300);
  res.json({ success: true, complaints });
});

export const adminUpdateComplaint = asyncHandler(async (req, res) => {
  const complaint = await Complaint.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  if (!complaint) throw new AppError('Complaint not found', 404);
  res.json({ success: true, complaint });
});
