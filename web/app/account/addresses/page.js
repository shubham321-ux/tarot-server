import AddressesView from '@/components/views/AddressesView';
import { privateMeta } from '@/lib/seo';

export const metadata = privateMeta('My addresses');
export default function Page() { return <AddressesView />; }
