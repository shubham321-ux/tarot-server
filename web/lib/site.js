// EDIT THIS FILE FIRST. Everything about your business that Google, AI assistants and visitors see comes from here.
export const site = {
  name: 'Tarot & Crystal',
  url: (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/$/, ''),
  tagline: 'Tarot readings & healing crystals',
  description: 'Book one-to-one tarot sessions online or in person, and shop hand-picked healing crystals. Secure payment, email reminders and easy rescheduling.',
  locale: 'en_IN',
  currency: 'INR',

  // Who you are (AI assistants and Google trust pages that clearly say who is behind them)
  owner: {
    name: 'Your Name',
    jobTitle: 'Tarot Reader & Crystal Healer',
    bio: 'Write 2-3 honest sentences: how long you have read tarot, your style, and who your sessions are for.',
    experienceYears: null, // e.g. 8  (shown only if you set a number)
  },

  contact: { email: 'shubham161100@gmail.com', phone: '', whatsapp: '' }, // whatsapp: digits with country code, e.g. 919876543210
  address: { city: 'Ludhiana', region: 'Punjab', country: 'IN' }, // used for local search
  social: [], // full URLs: ['https://instagram.com/yourhandle', 'https://youtube.com/@yourchannel']

  // Shop facts shown in text. Keep them equal to your backend .env values.
  policies: { freeShippingOver: 1000, cancelHours: 24, rescheduleHours: 24, paymentPending: 15 },
};

export const absoluteUrl = (path = '/') => `${site.url}${path.startsWith('/') ? path : `/${path}`}`;
