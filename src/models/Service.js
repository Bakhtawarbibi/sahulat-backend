import mongoose from 'mongoose';

const serviceSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 80 },
  slug: { type: String, unique: true, index: true },
  category: { type: String, enum: ['home', 'health'], required: true, index: true },
  description: { type: String, required: true, trim: true, maxlength: 1000 },
  icon: { type: String, default: 'Wrench' },
  basePrice: { type: Number, required: true, min: 0 },
  duration: { type: String, default: '60 min' },
  features: [{ type: String, trim: true }],
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

serviceSchema.pre('validate', function slugify(next) {
  if (this.isModified('name') || !this.slug) {
    this.slug = this.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
  }
  next();
});
serviceSchema.index({ name: 'text', description: 'text' });

export default mongoose.model('Service', serviceSchema);
