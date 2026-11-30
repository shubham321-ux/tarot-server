#!/usr/bin/env node
/**
 * Adds the booking screens to the admin panel menu and routes.
 *   1) unzip the update into the admin project root (new files only)
 *   2) node scripts/install-booking.mjs
 * Safe to run twice.
 */
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
let failed = 0;
function patch(rel, steps) {
  const file = path.join(root, rel);
  if (!fs.existsSync(file)) { console.log(`✖ ${rel}: not found (run this from the admin project root)`); failed++; return; }
  let src = fs.readFileSync(file, 'utf8'); let changed = false;
  for (const s of steps) {
    if (src.includes(s.done)) { console.log(`• ${rel}: ${s.name} already applied`); continue; }
    if (!src.includes(s.anchor)) { console.log(`✖ ${rel}: ${s.name}: anchor not found, add it by hand (see BOOKING-SETUP.md)`); failed++; continue; }
    src = src.replace(s.anchor, s.replace); changed = true; console.log(`✔ ${rel}: ${s.name}`);
  }
  if (changed) fs.writeFileSync(file, src);
}

patch('src/components/Layout.jsx', [
  { name: 'icons', done: 'CalendarCheck', anchor: '  KeyRound, Sun, Moon, Monitor, Menu, LogOut,', replace: '  KeyRound, Sun, Moon, Monitor, Menu, LogOut, CalendarCheck, Sparkles, Clock, Mail,' },
  {
    name: 'menu group "Sessions"', done: "title: 'Sessions'", anchor: "  {\n    title: 'People & access',",
    replace: `  {
    title: 'Sessions',
    items: [
      { to: '/bookings', label: 'Bookings', icon: CalendarCheck, perm: 'booking:read' },
      { to: '/session-types', label: 'Session types', icon: Sparkles, perm: 'sessiontype:read' },
      { to: '/availability', label: 'Availability', icon: Clock, perm: 'availability:read' },
      { to: '/email-log', label: 'Email log', icon: Mail, perm: 'booking:read' },
    ],
  },
  {
    title: 'People & access',`,
  },
]);

patch('src/App.jsx', [
  {
    name: 'imports', done: '#pages/Bookings', anchor: "import Security, { ForcePasswordChange } from '#pages/Security';",
    replace: `import Security, { ForcePasswordChange } from '#pages/Security';
import Bookings from '#pages/Bookings';
import SessionTypes from '#pages/SessionTypes';
import Availability from '#pages/Availability';
import EmailLog from '#pages/EmailLog';`,
  },
  {
    name: 'routes', done: 'path="bookings"', anchor: '        <Route path="security" element={<Security />} />',
    replace: `        <Route path="bookings" element={<Can perm="booking:read"><Bookings /></Can>} />
        <Route path="session-types" element={<Can perm="sessiontype:read"><SessionTypes /></Can>} />
        <Route path="availability" element={<Can perm="availability:read"><Availability /></Can>} />
        <Route path="email-log" element={<Can perm="booking:read"><EmailLog /></Can>} />
        <Route path="security" element={<Security />} />`,
  },
]);
console.log(failed ? `\n${failed} step(s) need manual attention.` : '\nDone. Restart "npm run dev" and open the new "Sessions" menu.');
process.exit(failed ? 1 : 0);
