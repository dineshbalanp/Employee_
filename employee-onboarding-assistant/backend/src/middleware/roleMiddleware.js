const ApiError = require('../utils/apiError');

/**
 * Restrict route access to users whose role is in allowedRoles.
 */
function authorize(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return next(new ApiError(401, 'Authentication required.'));
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new ApiError(403, `Access denied. Required role: ${allowedRoles.join(' or ')}.`)
      );
    }

    return next();
  };
}

module.exports = { authorize };
