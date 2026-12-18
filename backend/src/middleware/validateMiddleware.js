const AppError = require('../utils/AppError');

/**
 * Create Express validation middleware from a validator function.
 * Validator returns an object of field errors (empty object when valid).
 * @param {(req: import('express').Request) => Record<string, string>} validatorFn
 * @returns {import('express').RequestHandler}
 */
function validateMiddleware(validatorFn) {
  return (req, _res, next) => {
    const errors = validatorFn(req);
    if (errors && Object.keys(errors).length > 0) {
      return next(new AppError('Validasi gagal pada input yang dikirim', 422, { errors }));
    }
    return next();
  };
}

module.exports = validateMiddleware;
