const safeDate = (value) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

export function formatDate(value, options = { month: 'short', day: 'numeric', year: 'numeric' }) {
  const date = safeDate(value);
  return date ? new Intl.DateTimeFormat('en-GB', options).format(date) : '—';
}

export function formatTime(value) {
  const date = safeDate(value);
  return date ? new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hour12: true }).format(date) : '—';
}

export function formatDateTime(value) {
  return `${formatDate(value)} · ${formatTime(value)}`;
}

export function dateParts(value) {
  const date = safeDate(value);
  if (!date) return { day: '--', month: '---' };
  return {
    day: new Intl.DateTimeFormat('en-GB', { day: '2-digit' }).format(date),
    month: new Intl.DateTimeFormat('en-GB', { month: 'short' }).format(date).toUpperCase()
  };
}

export function relativeTime(value) {
  const date = safeDate(value);
  if (!date) return '—';
  const diffMinutes = Math.round((Date.now() - date.getTime()) / 60000);
  const future = diffMinutes < 0;
  const minutes = Math.abs(diffMinutes);

  let text;
  if (minutes < 1) text = 'just now';
  else if (minutes < 60) text = `${minutes} minute${minutes === 1 ? '' : 's'}`;
  else if (minutes < 1440) {
    const hours = Math.round(minutes / 60);
    text = `${hours} hour${hours === 1 ? '' : 's'}`;
  } else if (minutes < 10080) {
    const days = Math.round(minutes / 1440);
    text = `${days} day${days === 1 ? '' : 's'}`;
  } else {
    const weeks = Math.round(minutes / 10080);
    text = `${weeks} week${weeks === 1 ? '' : 's'}`;
  }

  return future ? `in ${text}` : `${text} ago`;
}

export function initials(name) {
  if (!name) return 'CH';
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');
}

export function toInputDateTime(value) {
  const date = safeDate(value);
  if (!date) return '';
  const pad = (number) => String(number).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function defaultStartDateTime(daysAhead = 7) {
  const date = new Date();
  date.setDate(date.getDate() + daysAhead);
  date.setHours(9, 0, 0, 0);
  return toInputDateTime(date);
}

export function defaultEndDateTime(daysAhead = 7) {
  const date = new Date();
  date.setDate(date.getDate() + daysAhead);
  date.setHours(12, 0, 0, 0);
  return toInputDateTime(date);
}
