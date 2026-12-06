
import mongoose from 'mongoose';

const cached = global._sahulatMongo ||
  (global._sahulatMongo = { conn: null, promise: null });

export async function connectDB() {
  if (cached.conn && mongoose.connection.readyState === 1) {
    return cached.conn;
  }

  if (!process.env.MONGODB_URI) {
    throw new Error('MONGODB_URI is not set');
  }

  mongoose.set('strictQuery', true);

  try {
    console.log('Connecting to MongoDB...');

    cached.promise ||= mongoose.connect(process.env.MONGODB_URI, {
      bufferCommands: false,
      serverSelectionTimeoutMS: 8000,
      maxPoolSize: 10,
    });

    cached.conn = await cached.promise;

    console.log('MongoDB connected successfully!');
    console.log('DB function completed');

    return cached.conn;

  } catch (err) {
    cached.promise = null;
    cached.conn = null;
    console.error('MongoDB connection failed:', err.message);
    throw err;
  }
}

