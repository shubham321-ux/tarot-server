import AccountView from '@/components/views/AccountView';
import { privateMeta } from '@/lib/seo';

export const metadata = privateMeta('My account');
export default function Page() { return <AccountView />; }
