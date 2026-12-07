'use client';
import { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useMutation } from '@tanstack/react-query';
import { api, errorText } from '@/lib/api-client';
import { useMe } from '@/lib/hooks';

export default function ReviewForm({ productId }) {
  const me = useMe();
  const pathname = usePathname();
  const router = useRouter();
  const [f, setF] = useState({ rating: 5, title: '', comment: '' });
  const send = useMutation({
    mutationFn: () => api.post(`/reviews/product/${productId}`, { rating: Number(f.rating), ...(f.title && { title: f.title }), ...(f.comment && { comment: f.comment }) }),
    onSuccess: () => router.refresh(),
  });

  if (!me.data) return <p className="muted"><Link className="link" href={`/login?next=${encodeURIComponent(pathname)}`}>Log in</Link> to review this crystal. Only customers who received it can leave a review.</p>;
  if (send.isSuccess) return <div className="alert ok" role="status">Thank you! Your review was saved and will appear shortly.</div>;
  return (
    <form className="stack" onSubmit={(e) => { e.preventDefault(); send.mutate(); }}>
      <div className="field"><label htmlFor="rating">Your rating</label>
        <select id="rating" className="select" style={{ maxWidth: 200 }} value={f.rating} onChange={(e) => setF({ ...f, rating: e.target.value })}>{[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{'★'.repeat(n)} ({n})</option>)}</select></div>
      <div className="field"><label htmlFor="rtitle">Title (optional)</label><input id="rtitle" className="input" maxLength={100} value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></div>
      <div className="field"><label htmlFor="rcomment">Review (optional)</label><textarea id="rcomment" className="textarea" maxLength={1500} value={f.comment} onChange={(e) => setF({ ...f, comment: e.target.value })} /></div>
      {send.isError && <div className="alert" role="alert">{errorText(send.error)}</div>}
      <div><button className="btn btn-primary" disabled={send.isPending}>{send.isPending ? 'Sending…' : 'Submit review'}</button></div>
    </form>
  );
}
