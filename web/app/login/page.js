import { Suspense } from 'react';
import AuthForm from '@/components/views/AuthForm';
import { privateMeta } from '@/lib/seo';

export const metadata = privateMeta('Log in');
// <Suspense> is needed because the form reads ?next= from the address bar
export default function Page() { return <Suspense><AuthForm mode="login" /></Suspense>; }
