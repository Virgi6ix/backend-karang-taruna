const AppError = require('../utils/AppError');

/**
 * Guard route access by allowed user roles ('admin', 'anggota').
 * @param {...string} allowedRoles
 * @returns {import('express').RequestHandler}
 */
function roleMiddleware(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new AppError('Autentikasi diperlukan', 401));
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(new AppError('Anda tidak memiliki hak akses untuk endpoint ini', 403));
    }

    return next();
  };
}

module.exports = roleMiddleware;
