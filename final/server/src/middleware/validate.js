import { AppError } from '../utils/AppError.js';

const read = (req, path) => path.split('.').reduce((value, key) => (value == null ? undefined : value[key]), req);
const write = (req, path, value) => {
  const parts = path.split('.');
  const source = parts.shift();
  let target = req[source];
  while (parts.length > 1) {
    const key = parts.shift();
    if (!target[key] || typeof target[key] !== 'object') target[key] = {};
    target = target[key];
  }
  target[parts[0]] = value;
};
const text = (value) => (value === undefined || value === null ? '' : String(value).trim());

export const rule = {
  requiredString: (path, label, min = 1, max = 255) => (req) => {
    const value = text(read(req, path));
    if (!value) return `${label} is required`;
    if (value.length < min) return `${label} must be at least ${min} characters`;
    if (value.length > max) return `${label} must be ${max} characters or fewer`;
    write(req, path, value);
    return null;
  },

  optionalString: (path, label, max = 1000) => (req) => {
    const value = text(read(req, path));
    if (value.length > max) return `${label} must be ${max} characters or fewer`;
    write(req, path, value || null);
    return null;
  },

  email: (path, label = 'Email address') => (req) => {
    const value = text(read(req, path));
    if (!value) return `${label} is required`;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return `${label} must be a valid email address`;
    write(req, path, value.toLowerCase());
    return null;
  },

  password: (path, label = 'Password') => (req) => {
    const value = text(read(req, path));
    if (!value) return `${label} is required`;
    if (value.length < 6) return `${label} must be at least 6 characters`;
    if (value.length > 72) return `${label} is too long`;
    write(req, path, value);
    return null;
  },

  integer: (path, label, min = 0, max = Number.MAX_SAFE_INTEGER) => (req) => {
    const raw = read(req, path);
    if (raw === undefined || raw === null || raw === '') return `${label} is required`;
    const value = Number(raw);
    if (!Number.isInteger(value)) return `${label} must be a whole number`;
    if (value < min || value > max) return `${label} must be between ${min} and ${max}`;
    write(req, path, value);
    return null;
  },

  optionalInteger: (path, label, min = 0, max = Number.MAX_SAFE_INTEGER) => (req) => {
    const raw = read(req, path);
    if (raw === undefined || raw === null || raw === '') {
      write(req, path, undefined);
      return null;
    }
    return rule.integer(path, label, min, max)(req);
  },

  isoDate: (path, label = 'Date') => (req) => {
    const value = text(read(req, path));
    if (!value) return `${label} is required`;
    if (Number.isNaN(new Date(value).getTime())) return `${label} must be a valid date and time`;
    write(req, path, value);
    return null;
  },

  optionalDate: (path, label = 'Date') => (req) => {
    const value = text(read(req, path));
    if (!value) return null;
    if (Number.isNaN(new Date(value).getTime())) return `${label} must be a valid date`;
    write(req, path, value);
    return null;
  },

  oneOf: (path, values, label) => (req) => {
    const value = text(read(req, path));
    if (!value) return `${label} is required`;
    if (!values.includes(value)) return `${label} must be one of: ${values.join(', ')}`;
    write(req, path, value);
    return null;
  },

  optionalOneOf: (path, values, label) => (req) => {
    const value = text(read(req, path));
    if (!value) {
      write(req, path, undefined);
      return null;
    }
    return rule.oneOf(path, values, label)(req);
  }
};

export function validate(...rules) {
  return (req, res, next) => {
    const errors = rules.map((check) => check(req)).filter(Boolean);
    if (errors.length > 0) {
      const summary = errors.length === 1 ? errors[0] : `${errors[0]} (and ${errors.length - 1} more)`;
      throw new AppError(summary, 400, 'VALIDATION_ERROR');
    }
    next();
  };
}
