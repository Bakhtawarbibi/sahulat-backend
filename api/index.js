import app from '../src/app.js';
import { connectDB } from '../src/config/db.js';

// Vercel serverless entry: connect (cached across warm invocations) then hand over to Express.
export default async function handler(req, res) {
  try {
    await connectDB();
  } catch (err) {
    console.error('DB connection failed:', err.message);
    return res.status(503).json({ success: false, message: 'Service temporarily unavailable' });
  }
  return app(req, res);
}

// Let Express read the raw request stream itself (needed for payment webhook signature checks).
export const config = { api: { bodyParser: false } };
