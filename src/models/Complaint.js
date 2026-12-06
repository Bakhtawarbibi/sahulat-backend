import mongoose from 'mongoose';

const complaintSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  booking: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking' },
  subject: { type: String, required: true, trim: true, maxlength: 120 },
  message: { type: String, required: true, trim: true, maxlength: 1500 },
  status: { type: String, enum: ['open', 'resolved', 'dismissed'], default: 'open', index: true },
  adminResponse: { type: String, trim: true, maxlength: 1000 },
}, { timestamps: true });

export default mongoose.model('Complaint', complaintSchema);
