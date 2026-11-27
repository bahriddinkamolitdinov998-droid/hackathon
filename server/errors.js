export class HttpError extends Error {
  constructor(status, message, details) {
    super(message)
    this.status = status
    this.details = details
  }
}

export function asyncHandler(handler) {
  return (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next)
}

export function errorHandler(error, req, res, next) {
  void next
  let status = error.status || 500
  let message = error.message || 'Server xatosi'

  if (error.code === 11000) {
    status = 409
    message = 'Bu qiymat allaqachon mavjud'
  }
  if (error.name === 'ValidationError' || error.name === 'CastError') {
    status = 400
    message = 'Kiritilgan ma\'lumotlar noto\'g\'ri'
  }
  if (status === 500) message = 'Server xatosi'

  const body = { error: message }
  if (error.details) body.details = error.details
  if (status === 500) console.error(error)
  res.status(status).json(body)
}
