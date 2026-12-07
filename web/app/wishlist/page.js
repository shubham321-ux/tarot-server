import WishlistView from '@/components/views/WishlistView';
import { privateMeta } from '@/lib/seo';

export const metadata = privateMeta('Saved crystals');
export default function Page() { return <WishlistView />; }
