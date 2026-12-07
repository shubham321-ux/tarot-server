import OrdersView from '@/components/views/OrdersView';
import { privateMeta } from '@/lib/seo';

export const metadata = privateMeta('My orders');
export default function Page() { return <OrdersView />; }
