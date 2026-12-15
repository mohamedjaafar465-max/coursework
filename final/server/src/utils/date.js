const pad = (value) => String(value).padStart(2, '0');

/** Format a Date as a local ISO-like string that datetime-local inputs understand. */
export function localStamp(date = new Date()) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

export function parseDateTime(value, label = 'Date') {
  const date = new Date(value);
  if (!value || Number.isNaN(date.getTime())) {
    throw new Error(`${label} must be a valid date and time`);
  }
  return localStamp(date);
}

export function nowStamp() {
  return localStamp(new Date());
}
