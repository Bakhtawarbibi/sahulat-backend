import { Router } from 'express';
import * as a from '../controllers/admin.controller.js';
import * as s from '../controllers/service.controller.js';
import * as b from '../controllers/booking.controller.js';
import * as rv from '../controllers/review.controller.js';
import * as cp from '../controllers/complaint.controller.js';
import { protect, restrictTo } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { serviceSchema, statusSchema, paymentStatusSchema, complaintUpdateSchema, rejectSchema, settingsSchema } from '../validators.js';

const r = Router();
r.use(protect, restrictTo('admin')); // every admin route is server-side role protected

r.get('/stats', a.stats);
r.get('/users', a.listUsers);
r.patch('/users/:id/toggle', a.toggleUserActive);

r.get('/providers', a.listProviders);
r.patch('/providers/:id/approve', a.approveProvider);
r.patch('/providers/:id/reject', validate(rejectSchema), a.rejectProvider);

r.get('/services', s.adminListServices);
r.post('/services', validate(serviceSchema), s.createService);
r.put('/services/:id', validate(serviceSchema), s.updateService);
r.delete('/services/:id', s.deleteService);

r.get('/bookings', b.adminBookings);
r.patch('/bookings/:id/status', validate(statusSchema), b.updateStatus);
r.patch('/bookings/:id/payment', validate(paymentStatusSchema), b.adminSetPaymentStatus);

r.get('/reviews', rv.adminListReviews);
r.patch('/reviews/:id/toggle', rv.toggleHidden);

r.get('/complaints', cp.adminListComplaints);
r.patch('/complaints/:id', validate(complaintUpdateSchema), cp.adminUpdateComplaint);

r.get('/settings', a.getSettings);
r.put('/settings', validate(settingsSchema), a.updateSettings);
export default r;
