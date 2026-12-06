import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const providerSchema = new mongoose.Schema({
  category: { type: String, enum: ['home', 'health'], required: true },
  services: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Service' }],
  title: { type: String, trim: true, maxlength: 80 },
  bio: { type: String, trim: true, maxlength: 800 },
  experience: { type: Number, default: 0, min: 0, max: 60 },
  isAvailable: { type: Boolean, default: true },
  availability: {
    days: { type: [String], default: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] },
    from: { type: String, default: '09:00' },
    to: { type: String, default: '18:00' },
  },
  status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
  rejectionReason: String,
  rating: { type: Number, default: 0 },
  reviewsCount: { type: Number, default: 0 },
  completedJobs: { type: Number, default: 0 },
}, { _id: false });

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 80 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true, minlength: 8, select: false },
  phone: { type: String, trim: true },
  role: { type: String, enum: ['customer', 'provider', 'admin'], default: 'customer', index: true },
  address: { type: String, trim: true, maxlength: 250 },
  city: { type: String, trim: true, maxlength: 60 },
  isActive: { type: Boolean, default: true },
  provider: { type: providerSchema, default: undefined },
}, { timestamps: true });

userSchema.index({ 'provider.status': 1, 'provider.services': 1 });

userSchema.pre('save', async function hash(next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});
userSchema.methods.comparePassword = function compare(candidate) {
  return bcrypt.compare(candidate, this.password);
};
userSchema.set('toJSON', { transform: (doc, ret) => { delete ret.password; delete ret.__v; return ret; } });

export default mongoose.model('User', userSchema);
