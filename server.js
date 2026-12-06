
import 'dotenv/config';
import http from 'http';
import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import app from './src/app.js';
import { connectDB } from './src/config/db.js';
import { setIO } from './src/utils/realtime.js';

const PORT = process.env.PORT || 5000;

try {
  console.log('1. Connecting to MongoDB...');
  await connectDB();
  console.log('2. MongoDB connected successfully!');

  const server = http.createServer(app);
  console.log('3. HTTP server created');

  const origins = (process.env.CLIENT_URL || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  const io = new Server(server, {
    cors: { origin: origins, credentials: true }
  });
  console.log('4. Socket.IO initialized');

  io.use((socket, next) => {
    try {
      const { id, role } = jwt.verify(
        socket.handshake.auth?.token,
        process.env.JWT_SECRET
      );
      socket.userId = id;
      socket.role = role;
      next();
    } catch {
      next(new Error('Unauthorized'));
    }
  });

  io.on('connection', (socket) => {
    socket.join(`user:${socket.userId}`);
    if (socket.role === 'admin') socket.join('admins');
  });

  setIO(io);
  console.log('5. Realtime configured');

  server.listen(PORT, () => {
    console.log(`6. Sahulat API running at http://localhost:${PORT}`);
  });

} catch (error) {
  console.error('SERVER ERROR:', error);
  process.exit(1);
}
