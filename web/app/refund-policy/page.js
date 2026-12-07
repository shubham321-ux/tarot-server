import PolicyPage, { policyMetadata } from '@/components/PolicyPage';
import { buildMetadata } from '@/lib/seo';

export const metadata = buildMetadata({ ...policyMetadata('refund-policy'), path: '/refund-policy' });
export default function Page() { return <PolicyPage policyKey="refund-policy" />; }
