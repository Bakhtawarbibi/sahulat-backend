import { Router } from 'express';
import * as c from '../controllers/provider.controller.js';
import { protect, restrictTo } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { providerProfileSchema } from '../validators.js';

const r = Router();
r.get('/top', c.topProviders);
r.get('/me/stats', protect, restrictTo('provider'), c.myStats);
r.get('/me/reviews', protect, restrictTo('provider'), c.myReviews);
r.patch('/me', protect, restrictTo('provider'), validate(providerProfileSchema), c.updateMyProfile);
r.get('/:id', c.getProvider);
export default r;
