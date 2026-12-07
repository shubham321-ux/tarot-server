import { Suspense } from 'react';
import AuthForm from '@/components/views/AuthForm';
import { privateMeta } from '@/lib/seo';

export const metadata = privateMeta('Create account');
export default function Page() { return <Suspense><AuthForm mode="register" /></Suspense>; }
