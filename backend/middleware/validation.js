import { body, param, header, validationResult } from 'express-validator';

export function handleValidation(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      error: 'Validation failed',
      details: errors.array().map((e) => ({ path: e.path, msg: e.msg })),
    });
  }
  next();
}

export const loginValidation = [
  body('email').isEmail().normalizeEmail().withMessage('Valid email required'),
  body('password').notEmpty().withMessage('Password required'),
];

export const registerValidation = [
  body('email').isEmail().normalizeEmail().withMessage('Valid email required'),
  body('password').isLength({ min: 6 }).withMessage('Password at least 6 characters'),
  body('fullName').trim().isLength({ min: 1 }).withMessage('Full name required'),
];

export const transferValidation = [
  body('amount').isFloat({ min: 0.01 }).withMessage('Valid positive amount required'),
  body('toEmail').isEmail().normalizeEmail().withMessage('Valid recipient email required'),
];
