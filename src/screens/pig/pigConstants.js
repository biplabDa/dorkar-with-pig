export const PIG_EXPENSE_CATEGORIES = [
  'Feed',
  'Piglets',
  'Veterinary',
  'Medicine',
  'Labor',
  'Utilities',
  'Equipment',
  'Transport',
  'Maintenance',
  'Other',
];

export const PIG_PAYMENT_METHODS = ['Cash', 'UPI', 'Bank', 'Card', 'Other'];

export function currentPigMonth(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

export function formatRupees(value) {
  const amount = Number(value || 0);
  return `₹${amount.toLocaleString('en-IN', {maximumFractionDigits: 2})}`;
}

export function formatPigDate(value) {
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString('en-IN', {day: '2-digit', month: 'short', year: 'numeric'});
}
