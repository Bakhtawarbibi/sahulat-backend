import { Router } from 'express';
import * as c from '../controllers/complaint.controller.js';
import { protect, restrictTo } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { complaintSchema } from '../validators.js';

const r = Router();
r.use(protect, restrictTo('customer', 'provider'));
r.post('/', validate(complaintSchema), c.createComplaint);
r.get('/mine', c.myComplaints);
export default r;
