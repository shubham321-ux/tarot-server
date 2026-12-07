import { Suspense } from 'react';
import BookingDetailView from '@/components/views/BookingDetailView';
import { privateMeta } from '@/lib/seo';

export const metadata = privateMeta('Session details');
// <Suspense> is needed because this page reads values from the address bar (?next=, ?placed=, the id...)
export default function Page() { return <Suspense><BookingDetailView /></Suspense>; }
