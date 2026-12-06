import mongoose from 'mongoose';

export const STATUSES = ['pending', 'accepted', 'rejected', 'on_the_way', 'in_progress', 'completed', 'cancelled'];

const bookingSchema = new mongoose.Schema({
  code: { type: String, unique: true, index: true },
  customer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  provider: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  service: { type: mongoose.Schema.Types.ObjectId, ref: 'Service', required: true },
  scheduledAt: { type: Date, required: true },
  address: { type: String, required: true, trim: true, maxlength: 250 },
  city: { type: String, trim: true, maxlength: 60 },
  phone: { type: String, trim: true },
  notes: { type: String, trim: true, maxlength: 500 },
  price: { type: Number, required: true, min: 0 },
  commissionRate: { type: Number, required: true },
  commissionAmount: { type: Number, required: true },
  providerEarning: { type: Number, required: true },
  status: { type: String, enum: STATUSES, default: 'pending', index: true },
  statusHistory: [{ status: String, at: { type: Date, default: Date.now }, by: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, _id: false }],
  paymentMethod: { type: String, enum: ['cod', 'online'], required: true },
  paymentStatus: { type: String, enum: ['unpaid', 'paid', 'refund_pending', 'refunded'], default: 'unpaid' },
  paymentRef: String,
  paidAt: Date,
  reviewed: { type: Boolean, default: false },
}, { timestamps: true });

export default mongoose.model('Booking', bookingSchema);
