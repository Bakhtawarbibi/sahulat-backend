import { Router } from 'express';
import * as c from '../controllers/service.controller.js';

const r = Router();
r.get('/', c.listServices);
r.get('/:idOrSlug', c.getService);
export default r;
