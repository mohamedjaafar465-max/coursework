export function ok(res, data = {}, message, status = 200) {
  return res.status(status).json({
    success: true,
    ...(message ? { message } : {}),
    ...data
  });
}

export function created(res, data = {}, message = 'Created successfully') {
  return ok(res, data, message, 201);
}
