export const notFound = (req, res) => res.status(404).json({ success: false, message: `Route not found: ${req.method} ${req.originalUrl}` });

export const errorHandler = (err, req, res, next) => { // eslint-disable-line no-unused-vars
  let status = err.status || 500;
  let message = err.isOperational ? err.message : 'Something went wrong on our side';
  if (err.name === 'CastError') { status = 400; message = 'Invalid identifier supplied'; }
  else if (err.code === 11000) { status = 409; message = `${Object.keys(err.keyValue || {})[0] || 'Value'} already exists`; }
  else if (err.name === 'ValidationError') { status = 400; message = Object.values(err.errors).map((e) => e.message).join('; '); }
  else if (err.type === 'entity.parse.failed') { status = 400; message = 'Malformed JSON body'; }
  else if (err.type === 'StripeSignatureVerificationError') { status = 400; message = 'Invalid payment signature'; }
  if (status >= 500) console.error(err);
  res.status(status).json({ success: false, message });
};
