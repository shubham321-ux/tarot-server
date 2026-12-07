import CartView from '@/components/views/CartView';
import { privateMeta } from '@/lib/seo';

export const metadata = privateMeta('Your cart');
export default function Page() { return <CartView />; }
