import PolicyPage, { policyMetadata } from '@/components/PolicyPage';
import { buildMetadata } from '@/lib/seo';

export const metadata = buildMetadata({ ...policyMetadata('shipping-policy'), path: '/shipping-policy' });
export default function Page() { return <PolicyPage policyKey="shipping-policy" />; }
