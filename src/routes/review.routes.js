import { Router } from 'express';
import * as c from '../controllers/review.controller.js';
import { protect, restrictTo } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { reviewSchema } from '../validators.js';

const r = Router();
r.post('/', protect, restrictTo('customer'), validate(reviewSchema), c.createReview);
export default r;
