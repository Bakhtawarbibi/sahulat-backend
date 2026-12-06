import { Router } from 'express';
import * as c from '../controllers/booking.controller.js';
import { protect, restrictTo } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { bookingSchema, statusSchema } from '../validators.js';

const r = Router();
r.use(protect);
r.post('/', restrictTo('customer'), validate(bookingSchema), c.createBooking);
r.get('/', restrictTo('customer', 'provider'), c.myBookings);
r.get('/:id', c.getBooking);
r.patch('/:id/status', restrictTo('customer', 'provider'), validate(statusSchema), c.updateStatus);
export default r;
