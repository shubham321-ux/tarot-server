import PolicyPage, { policyMetadata } from '@/components/PolicyPage';
import { buildMetadata } from '@/lib/seo';

export const metadata = buildMetadata({ ...policyMetadata('terms'), path: '/terms' });
export default function Page() { return <PolicyPage policyKey="terms" />; }
