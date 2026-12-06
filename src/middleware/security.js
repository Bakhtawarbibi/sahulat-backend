// Strips MongoDB operator injection ($where, $ne, dotted keys) from user-supplied input.
const clean = (obj) => {
  if (!obj || typeof obj !== 'object') return obj;
  for (const key of Object.keys(obj)) {
    if (key.startsWith('$') || key.includes('.')) delete obj[key];
    else clean(obj[key]);
  }
  return obj;
};
export const sanitize = (req, res, next) => {
  clean(req.body);
  clean(req.query);
  clean(req.params);
  next();
};
