
import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import routes from './routes/index.js';
import { webhook } from './controllers/payment.controller.js';
import { sanitize } from './middleware/security.js';
import { notFound, errorHandler } from './middleware/error.js';

const app = express();

app.set('trust proxy', 1);

const allowed = (process.env.CLIENT_URL || '')
  .split(',')
  .map((s) => s.trim().replace(/\/$/, ''))
  .filter(Boolean);

app.use(helmet());

app.use(cors({
  origin: (origin, cb) =>
    (!origin || allowed.includes(origin))
      ? cb(null, true)
      : cb(new Error('Origin not allowed by CORS')),
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

if (process.env.NODE_ENV !== 'production') {
  app.use(morgan('dev'));
}

app.post(
  '/api/payments/webhook',
  express.raw({ type: 'application/json' }),
  webhook
);

app.use(express.json({ limit: '50kb' }));
app.use(sanitize);

app.use('/api', rateLimit({
  windowMs: 60 * 1000,
  limit: 240,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many requests, slow down'
  }
}));

app.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'Sahulat API is running',
    docs: '/api/health'
  });
});

app.use('/api', routes);
app.use(notFound);
app.use(errorHandler);

export default app;

