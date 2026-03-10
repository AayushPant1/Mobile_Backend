export class HttpError extends Error {
  public statusCode: number;
  public isOperational: boolean;

  constructor(message: string, statusCode: number, isOperational = true) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = isOperational;
    Object.setPrototypeOf(this, new.target.prototype);
    Error.captureStackTrace(this);
  }
}

export class BadRequestError extends HttpError {
  constructor(message = 'Bad Request') { super(message, 400); }
}
export class UnauthorizedError extends HttpError {
  constructor(message = 'Unauthorized') { super(message, 401); }
}
export class ForbiddenError extends HttpError {
  constructor(message = 'Forbidden') { super(message, 403); }
}
export class NotFoundError extends HttpError {
  constructor(message = 'Not Found') { super(message, 404); }
}
export class ConflictError extends HttpError {
  constructor(message = 'Conflict') { super(message, 409); }
}
export class TooManyRequestsError extends HttpError {
  constructor(message = 'Too Many Requests') { super(message, 429); }
}
export class InternalServerError extends HttpError {
  constructor(message = 'Internal Server Error') { super(message, 500, false); }
}