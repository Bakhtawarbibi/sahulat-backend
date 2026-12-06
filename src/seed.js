// Usage: npm run seed          (adds sample data only if the database is empty)
//        npm run seed:reset    (wipes users, services, bookings, reviews, complaints first)
import 'dotenv/config';
import mongoose from 'mongoose';
import { connectDB } from './config/db.js';
import User from './models/User.js';
import Service from './models/Service.js';
import Booking from './models/Booking.js';
import Review from './models/Review.js';
import Complaint from './models/Complaint.js';
import Setting from './models/Setting.js';
import { recomputeRating } from './controllers/review.controller.js';

const reset = process.argv.includes('--reset');
await connectDB();
if (reset) await Promise.all([User, Service, Booking, Review, Complaint].map((m) => m.deleteMany({})));
else if (await User.exists({})) { console.log('Database already has data. Use --reset to wipe and reseed.'); process.exit(0); }

await Setting.get();

const S = (name, category, icon, basePrice, duration, description, features) => ({ name, category, icon, basePrice, duration, description, features });
const services = await Service.create([
  S('Electrician', 'home', 'Zap', 1500, '60 min', 'Wiring, switches, fans, lighting, DB boards and safe fault finding by verified electricians.', ['Fault diagnosis', 'Fan & light fitting', 'Wiring repair', '7-day workmanship warranty']),
  S('Plumber', 'home', 'Wrench', 1200, '60 min', 'Leaks, blockages, tap and geyser fitting, tank cleaning and bathroom plumbing.', ['Leak detection', 'Tap & mixer fitting', 'Drain unblocking', 'Geyser installation']),
  S('Home Cleaning', 'home', 'Sparkles', 3500, '3 hrs', 'Deep cleaning for kitchens, bathrooms, floors and living spaces with eco-friendly supplies.', ['Kitchen & bathroom deep clean', 'Floor scrubbing', 'Window cleaning', 'Supplies included']),
  S('AC Repair & Service', 'home', 'Snowflake', 2500, '90 min', 'AC servicing, gas refilling, installation and repair for split and window units.', ['Full service & wash', 'Gas top-up', 'Installation', 'Free inspection']),
  S('Home Painting', 'home', 'PaintBucket', 9000, '1 day', 'Interior and exterior painting with surface prep, quality paint and a neat finish.', ['Wall preparation', 'Premium paints', 'Furniture protection', 'Clean-up included']),
  S('Appliance Repair', 'home', 'WashingMachine', 1800, '75 min', 'Washing machines, refrigerators, microwaves, ovens and more, repaired at home.', ['Washer & dryer', 'Fridge & freezer', 'Microwave & oven', 'Genuine spare parts']),
  S('Carpentry', 'home', 'Hammer', 2000, '2 hrs', 'Furniture repair, door and lock fitting, shelving, wardrobes and custom woodwork.', ['Furniture repair', 'Door & lock fitting', 'Shelves & wardrobes', 'Custom woodwork']),
  S('Pest Control', 'home', 'Bug', 4500, '2 hrs', 'Safe fumigation for termites, cockroaches, ants and bed bugs.', ['Termite treatment', 'Kitchen fumigation', 'Child & pet safe', '30-day follow-up']),
  S('Doctor Appointment', 'health', 'Stethoscope', 2000, '30 min', 'Book in-clinic or home-visit appointments with verified general physicians and specialists.', ['General physicians', 'Specialist referral', 'Prescription provided', 'Follow-up advice']),
  S('Online Consultation', 'health', 'Video', 1200, '20 min', 'Video consultation with a licensed doctor from wherever you are.', ['Video call', 'e-Prescription', 'Share reports securely', 'Same-day slots']),
  S('Home Nursing', 'health', 'HeartPulse', 3000, '4 hrs', 'Trained nurses for injections, IV drips, wound dressing and post-surgery care.', ['Injections & IV drips', 'Wound dressing', 'Vitals monitoring', 'Elderly care']),
  S('Lab Tests at Home', 'health', 'FlaskConical', 1500, '30 min', 'Sample collection at your door with digital reports from partner labs.', ['Blood & urine tests', 'Digital reports', 'Fasting guidance', 'Package discounts']),
  S('Physiotherapy', 'health', 'Activity', 2500, '60 min', 'Certified physiotherapists for back pain, sports injuries and rehabilitation at home.', ['Assessment & plan', 'Manual therapy', 'Exercise program', 'Post-surgery rehab']),
  S('Medical Assistance', 'health', 'Ambulance', 2800, '2 hrs', 'Hospital escort, patient transfer and equipment support when you need extra help.', ['Hospital escort', 'Patient transfer', 'Oxygen & equipment', 'Trained attendant']),
  S('Healthcare at Home', 'health', 'Pill', 3500, '2 hrs', 'Complete care visit: doctor check, nursing support and medication guidance at home.', ['Doctor home visit', 'Medication review', 'Nursing support', 'Care plan']),
]);
const by = (n) => services.find((s) => s.name === n)._id;

await User.create({ name: 'Sahulat Admin', email: 'admin@sahulat.pk', password: 'Admin@12345', phone: '+92 300 0000000', role: 'admin', city: 'Karachi' });
const customers = await User.create([
  { name: 'Ayesha Khan', email: 'customer@sahulat.pk', password: 'Customer@123', phone: '+92 301 1234567', role: 'customer', city: 'Karachi', address: 'House 14, Block 5, Clifton' },
  { name: 'Bilal Ahmed', email: 'bilal@sahulat.pk', password: 'Customer@123', phone: '+92 302 2345678', role: 'customer', city: 'Lahore', address: '22-B, Gulberg III' },
]);

const P = (name, email, city, category, svc, title, exp, bio, status = 'approved') => ({
  name, email, password: 'Provider@123', phone: '+92 333 ' + String(Math.floor(1000000 + Math.random() * 8999999)), role: 'provider', city,
  provider: { category, services: svc.map(by), title, experience: exp, bio, status },
});
const providers = await User.create([
  P('Usman Raza', 'usman@sahulat.pk', 'Karachi', 'home', ['Electrician'], 'Licensed electrician', 9, 'Residential wiring and fault finding. Neat work, fair pricing, and I always test before I leave.'),
  P('Kamran Ali', 'kamran@sahulat.pk', 'Karachi', 'home', ['Plumber', 'Carpentry'], 'Plumber & carpenter', 12, 'Twelve years fixing leaks, fitting bathrooms and building shelves across Karachi.'),
  P('Shabana Cleaning Crew', 'shabana@sahulat.pk', 'Lahore', 'home', ['Home Cleaning', 'Pest Control'], 'Deep cleaning team', 6, 'A trained team of four. We bring our own supplies and leave the house spotless.'),
  P('Faisal Mehmood', 'faisal@sahulat.pk', 'Karachi', 'home', ['AC Repair & Service', 'Appliance Repair'], 'AC & appliance technician', 8, 'Authorised service experience on major AC and appliance brands.'),
  P('Rashid Painters', 'rashid@sahulat.pk', 'Islamabad', 'home', ['Home Painting'], 'Painting contractor', 15, 'Interior and exterior painting with a careful prep process and clean finish.'),
  P('Dr. Sana Iqbal', 'sana@sahulat.pk', 'Karachi', 'health', ['Doctor Appointment', 'Online Consultation'], 'General physician, MBBS', 10, 'Family medicine with a focus on preventive care. Available in clinic and online.'),
  P('Nurse Hina Tariq', 'hina@sahulat.pk', 'Lahore', 'health', ['Home Nursing', 'Healthcare at Home'], 'Registered nurse', 7, 'Compassionate home nursing for post-surgery and elderly patients.'),
  P('Dr. Omar Farooq', 'omar@sahulat.pk', 'Karachi', 'health', ['Physiotherapy', 'Medical Assistance'], 'DPT physiotherapist', 8, 'Rehabilitation, back and neck pain, and sports injury recovery at your home.'),
  P('QuickLab Collections', 'quicklab@sahulat.pk', 'Islamabad', 'health', ['Lab Tests at Home'], 'Home sample collection', 5, 'Phlebotomists collecting samples at home, reports delivered digitally within 24 hours.'),
  P('Naveed Electric (new)', 'naveed@sahulat.pk', 'Karachi', 'home', ['Electrician'], 'Electrician', 4, 'Recently joined; waiting for approval.', 'pending'),
]);
const prov = (email) => providers.find((p) => p.email === email);

const day = 24 * 3600 * 1000;
const mk = async (i, { customer, provider, service, offset, status, method = 'cod', reviewed = false, comment, rating }) => {
  const s = services.find((x) => x.name === service);
  const rate = 12; const commissionAmount = Math.round((s.basePrice * rate) / 100);
  const done = status === 'completed';
  const b = await Booking.create({
    code: `SH-DEMO${i}`, customer: customer._id, provider: provider._id, service: s._id,
    scheduledAt: new Date(Date.now() + offset * day), address: customer.address, city: customer.city, phone: customer.phone,
    price: s.basePrice, commissionRate: rate, commissionAmount, providerEarning: s.basePrice - commissionAmount,
    status, paymentMethod: method, paymentStatus: done ? 'paid' : 'unpaid', paidAt: done ? new Date() : undefined, reviewed,
    statusHistory: ['pending', 'accepted', 'on_the_way', 'in_progress', 'completed'].slice(0, { pending: 1, accepted: 2, on_the_way: 3, in_progress: 4, completed: 5 }[status]).map((st) => ({ status: st })),
  });
  if (reviewed) await Review.create({ booking: b._id, customer: customer._id, provider: provider._id, service: s._id, rating, comment });
  if (done) await User.updateOne({ _id: provider._id }, { $inc: { 'provider.completedJobs': 1 } });
  return b;
};
const [ayesha, bilal] = customers;
const demo = [
  { customer: ayesha, provider: prov('usman@sahulat.pk'), service: 'Electrician', offset: -40, status: 'completed', reviewed: true, rating: 5, comment: 'Arrived on time, fixed the tripping issue in 30 minutes. Very professional.' },
  { customer: ayesha, provider: prov('kamran@sahulat.pk'), service: 'Plumber', offset: -33, status: 'completed', reviewed: true, rating: 4, comment: 'Good work on the kitchen tap. Slightly late but communicated well.' },
  { customer: bilal, provider: prov('shabana@sahulat.pk'), service: 'Home Cleaning', offset: -25, status: 'completed', reviewed: true, rating: 5, comment: 'The team was thorough and polite. House looks brand new.' },
  { customer: ayesha, provider: prov('sana@sahulat.pk'), service: 'Online Consultation', offset: -18, status: 'completed', reviewed: true, rating: 5, comment: 'Listened carefully and explained everything clearly.' },
  { customer: bilal, provider: prov('hina@sahulat.pk'), service: 'Home Nursing', offset: -12, status: 'completed', reviewed: true, rating: 5, comment: 'Gentle and skilled with my father. Highly recommended.' },
  { customer: ayesha, provider: prov('faisal@sahulat.pk'), service: 'AC Repair & Service', offset: -7, status: 'completed', method: 'online' },
  { customer: ayesha, provider: prov('omar@sahulat.pk'), service: 'Physiotherapy', offset: 2, status: 'accepted' },
  { customer: bilal, provider: prov('usman@sahulat.pk'), service: 'Electrician', offset: 3, status: 'pending' },
  { customer: ayesha, provider: prov('sana@sahulat.pk'), service: 'Doctor Appointment', offset: 5, status: 'pending' },
];
for (let i = 0; i < demo.length; i++) await mk(i + 1, demo[i]);
for (const p of providers) await recomputeRating(p._id);

await Complaint.create({ user: bilal._id, subject: 'Technician arrived 40 minutes late', message: 'The plumber arrived much later than the scheduled time and did not call ahead. Please look into this.' });

console.log(`\nSeeded ${services.length} services, ${providers.length} providers, ${customers.length + 1} users, ${demo.length} bookings.\n`);
console.log('Admin     admin@sahulat.pk     / Admin@12345');
console.log('Customer  customer@sahulat.pk  / Customer@123');
console.log('Provider  usman@sahulat.pk     / Provider@123  (approved)');
console.log('Provider  naveed@sahulat.pk    / Provider@123  (pending approval)\n');
await mongoose.disconnect();
