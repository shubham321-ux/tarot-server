import { Suspense } from 'react';
import OrderDetailView from '@/components/views/OrderDetailView';
import { privateMeta } from '@/lib/seo';

export const metadata = privateMeta('Order details');
// <Suspense> is needed because this page reads values from the address bar (?next=, ?placed=, the id...)
export default function Page() { return <Suspense><OrderDetailView /></Suspense>; }
