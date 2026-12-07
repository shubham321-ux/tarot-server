'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { HeartIcon } from '@/components/Icons';
import { api } from '@/lib/api-client';
import { useMe, useWishlist } from '@/lib/hooks';

export default function WishlistButton({ productId }) {
  const me = useMe();
  const pathname = usePathname();
  const qc = useQueryClient();
  const list = useWishlist();
  const saved = list.data?.some((p) => p.id === productId);
  const toggle = useMutation({
    mutationFn: () => (saved ? api.del(`/wishlist/${productId}`) : api.put(`/wishlist/${productId}`)),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['wishlist'] }),
  });

  if (!me.data) return <Link className="btn btn-secondary" href={`/login?next=${encodeURIComponent(pathname)}`}><HeartIcon /> Save</Link>;
  return <button type="button" className="btn btn-secondary" aria-pressed={!!saved} disabled={toggle.isPending} onClick={() => toggle.mutate()}><HeartIcon filled={saved} /> {saved ? 'Saved' : 'Save'}</button>;
}
