'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { api, errorText } from '@/lib/api-client';
import { useLogin, useMe } from '@/lib/hooks';

// only allow going to a page on THIS site after login (stops "open redirect" tricks)
const safeNext = (n) => (n && n.startsWith('/') && !n.startsWith('//') ? n : '/account');

export default function AuthForm({ mode }) {
  const isLogin = mode === 'login';
  const router = useRouter();
  const next = safeNext(useSearchParams().get('next'));
  const me = useMe();
  const login = useLogin();
  const [f, setF] = useState({ name: '', email: '', phone: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  if (me.data) { router.replace(next); return null; }

  async function submit(e) {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      if (!isLogin) await api.post('/auth/register', { name: f.name.trim(), email: f.email.trim(), password: f.password, ...(f.phone.trim() && { phone: f.phone.trim() }) });
      await login.mutateAsync({ email: f.email.trim(), password: f.password });
      router.replace(next);
    } catch (err) { setError(errorText(err)); } finally { setBusy(false); }
  }

  return (
    <div className="container section">
      <form className="card stack-lg auth-card" onSubmit={submit}>
        <div><h1 style={{ fontSize: '2.2rem' }}>{isLogin ? 'Welcome back' : 'Create your account'}</h1><p className="muted" style={{ marginTop: 6 }}>{isLogin ? 'Log in to manage orders and sessions.' : 'Track orders, book sessions and save favourites.'}</p></div>
        {error && <div className="alert" role="alert">{error}</div>}
        {!isLogin && <div className="field"><label htmlFor="name">Full name</label><input id="name" className="input" autoComplete="name" required minLength={2} value={f.name} onChange={set('name')} /></div>}
        <div className="field"><label htmlFor="email">Email</label><input id="email" className="input" type="email" autoComplete="email" required value={f.email} onChange={set('email')} /></div>
        {!isLogin && <div className="field"><label htmlFor="phone">Phone (optional)</label><input id="phone" className="input" type="tel" autoComplete="tel" pattern="\+?[0-9]{7,15}" title="7-15 digits, optional + at the start" value={f.phone} onChange={set('phone')} /></div>}
        <div className="field"><label htmlFor="password">Password</label><input id="password" className="input" type="password" autoComplete={isLogin ? 'current-password' : 'new-password'} required minLength={isLogin ? 1 : 10} value={f.password} onChange={set('password')} />
          {!isLogin && <span className="muted tiny">At least 10 characters, with a letter and a number.</span>}</div>
        <button className="btn btn-primary btn-lg btn-block" disabled={busy}>{busy ? 'Please wait…' : isLogin ? 'Log in' : 'Create account'}</button>
        <p className="muted small center">{isLogin ? <>New here? <Link className="link" href={`/register?next=${encodeURIComponent(next)}`}>Create an account</Link></> : <>Already have an account? <Link className="link" href={`/login?next=${encodeURIComponent(next)}`}>Log in</Link></>}</p>
      </form>
    </div>
  );
}
