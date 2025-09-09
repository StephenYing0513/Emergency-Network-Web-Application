/**
 * API Response Utilities
 * Provides standardized functions for API responses to ensure consistency
 */

/**
 * Send a success response
 * 
 * @param {object} res - Express response object
 * @param {number} status - HTTP status code (default: 200)
 * @param {string} message - Success message
 * @param {object|array} data - Response data
 * @returns {object} Express response
 */
export const sendSuccessResponse = (res, status = 200, message = 'Operation successful', data = null) => {
  return res.status(status).json({
    success: true,
    message: message,
    data: data
  });
};

/**
 * Send an error response
 * 
 * @param {object} res - Express response object
 * @param {number} status - HTTP status code (default: 500)
 * @param {string} message - Error message
 * @returns {object} Express response
 */
export const sendErrorResponse = (res, status = 500, message = 'An error occurred') => {
  console.error(`Error (${status}): ${message}`);
  return res.status(status).json({
    success: false,
    message: message
  });
};

/**
 * Standard error status codes with messages
 */
export const HTTP_STATUS = {
  OK: { code: 200, message: 'Success' },
  CREATED: { code: 201, message: 'Resource created successfully' },
  BAD_REQUEST: { code: 400, message: 'Bad request' },
  UNAUTHORIZED: { code: 401, message: 'Unauthorized' },
  FORBIDDEN: { code: 403, message: 'Forbidden' },
  NOT_FOUND: { code: 404, message: 'Resource not found' },
  CONFLICT: { code: 409, message: 'Resource conflict' },
  SERVER_ERROR: { code: 500, message: 'Internal server error' }
};

/**
 * Wraps async controller functions in try-catch blocks
 * 
 * @param {Function} fn - Async controller function to wrap
 * @returns {Function} Wrapped controller function
 */
export const asyncHandler = (fn) => (req, res, next) => {
  try {
    return Promise.resolve(fn(req, res, next))
      .catch((error) => {
        console.error('Error in async handler:', error);
        return sendErrorResponse(
          res, 
          error.status || 500, 
          error.message || 'An unexpected error occurred'
        );
      });
  } catch (error) {
    console.error('Error in async handler:', error);
    return sendErrorResponse(
      res, 
      error.status || 500, 
      error.message || 'An unexpected error occurred'
    );
  }
}; 