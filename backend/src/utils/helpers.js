class AppError extends Error {
  /**
   * @param {string} message
   * @param {number} statusCode
   */
  constructor(message, statusCode = 400) {
    super(message);
    this.statusCode = statusCode;
    this.name = "AppError";
  }
}

/**
 * Wraps an async Express route handler so rejected promises reach errorHandler.
 */
function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

function parsePagination(queryParams, defaultSize = 10) {
  const page = Math.max(1, Number(queryParams.page || 1) || 1);
  const pageSize = Math.min(
    50,
    Math.max(1, Number(queryParams.pageSize || defaultSize) || defaultSize)
  );
  const offset = (page - 1) * pageSize;
  return { page, pageSize, offset };
}

function isPgUniqueViolation(error, constraintName) {
  if (!error || typeof error !== "object") return false;
  if (error.code !== "23505") return false;
  if (constraintName && error.constraint) {
    return error.constraint === constraintName;
  }
  return true;
}

module.exports = {
  AppError,
  asyncHandler,
  parsePagination,
  isPgUniqueViolation,
};
