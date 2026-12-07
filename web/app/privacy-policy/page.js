import PolicyPage, { policyMetadata } from '@/components/PolicyPage';
import { buildMetadata } from '@/lib/seo';

export const metadata = buildMetadata({ ...policyMetadata('privacy-policy'), path: '/privacy-policy' });
export default function Page() { return <PolicyPage policyKey="privacy-policy" />; }
