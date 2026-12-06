// Socket.IO is only available when running server.js. On serverless these are safe no-ops.
let io = null;
export const setIO = (instance) => { io = instance; };
export const emitToUser = (userId, event, payload) => { if (io && userId) io.to(`user:${userId}`).emit(event, payload); };
export const emitToAdmins = (event, payload) => { if (io) io.to('admins').emit(event, payload); };
