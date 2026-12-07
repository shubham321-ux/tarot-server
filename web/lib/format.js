// The API stores money in paise (100 paise = 1 rupee).
const inr = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 });
export const money = (paise = 0) => inr.format(paise / 100);
export const rupees = (paise = 0) => (paise / 100).toFixed(2); // for structured data
export const dateLong = (d) => new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
export const dateTime = (d) => new Date(d).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
export const label = (s = '') => String(s).replace(/_/g, ' ');
export const MODE = { online: 'Online video call', in_person: 'In-person', phone: 'Phone call' };
export const idOf = (o) => o?._id ?? o?.id; // orders, bookings and addresses use _id; products and categories use id
