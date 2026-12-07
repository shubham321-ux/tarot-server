import CheckoutView from '@/components/views/CheckoutView';
import { privateMeta } from '@/lib/seo';

export const metadata = privateMeta('Checkout');
export default function Page() { return <CheckoutView />; }
