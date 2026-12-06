import mongoose from 'mongoose';

const settingSchema = new mongoose.Schema({
  key: { type: String, default: 'platform', unique: true },
  commissionRate: { type: Number, default: 12, min: 0, max: 60 },
}, { timestamps: true });

settingSchema.statics.get = async function get() {
  return (await this.findOne({ key: 'platform' })) ||
    (await this.create({ key: 'platform', commissionRate: Number(process.env.DEFAULT_COMMISSION_RATE) || 12 }));
};

export default mongoose.model('Setting', settingSchema);
