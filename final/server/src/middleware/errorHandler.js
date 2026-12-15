import { AppError } from '../utils/AppError.js';

export function routeNotFound(req, res, next) {
  next(new AppError(`The endpoint ${req.originalUrl} does not exist`, 404, 'ROUTE_NOT_FOUND'));
}

export function errorHandler(error, req, res, next) {
  let statusCode = error.statusCode || 500;
  let message = error.message || 'Something went wrong on the server';
  let code = error.code || 'INTERNAL_ERROR';

  if (error.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Your session has expired. Please log in again.';
    code = 'TOKEN_EXPIRED';
  } else if (error.name === 'JsonWebTokenError') {
    statusCode = 401;
    message = 'The authentication token is invalid';
    code = 'INVALID_TOKEN';
  } else if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
    statusCode = 409;
    message = 'A record with these details already exists';
    code = 'DUPLICATE_RECORD';
  } else if (error.code === 'SQLITE_CONSTRAINT_FOREIGNKEY') {
    statusCode = 400;
    message = 'A related record does not exist or cannot be removed';
    code = 'INVALID_REFERENCE';
  } else if (error.code === 'SQLITE_CONSTRAINT_CHECK') {
    statusCode = 400;
    message = 'The submitted data does not satisfy a database rule';
    code = 'INVALID_DATA';
  }

  if (statusCode >= 500 && process.env.NODE_ENV !== 'test') {
    console.error('[CampusHub error]', error);
  }

  res.status(statusCode).json({
    success: false,
    error: {
      code,
      message
    }
  });
}
