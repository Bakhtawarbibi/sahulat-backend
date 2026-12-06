import { Router } from 'express';
import * as c from '../controllers/payment.controller.js';
import { protect, restrictTo } from '../middleware/auth.js';

const r = Router();
r.get('/config', c.config);
r.post('/checkout/:bookingId', protect, restrictTo('customer'), c.createCheckout);
r.get('/verify', protect, restrictTo('customer'), c.verifyPayment);
export default r;
