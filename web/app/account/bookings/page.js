import BookingsView from '@/components/views/BookingsView';
import { privateMeta } from '@/lib/seo';

export const metadata = privateMeta('My tarot sessions');
export default function Page() { return <BookingsView />; }
