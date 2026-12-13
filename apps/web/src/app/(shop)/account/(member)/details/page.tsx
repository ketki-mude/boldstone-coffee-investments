import type { Metadata } from 'next';
import { STATE_LABEL } from '@boldstone/shared';
import { getCustomer } from '@/lib/server-api';
import { redirect } from 'next/navigation';
import { AccountHeading } from '../account-ui';
import { DeleteAccount, DetailsForm } from './details-form';

export const metadata: Metadata = { title: 'My details', robots: { index: false } };

export default async function MyDetailsPage() {
  const me = await getCustomer();
  if (!me) redirect('/account/sign-in?next=/account/details');
  return (
    <>
      <AccountHeading title="My details">Your name, mobile and delivery address, so checkout is quicker.</AccountHeading>
    <div className="grid gap-10 lg:grid-cols-12">
      <div className="lg:col-span-7">
        <DetailsForm me={me} states={Object.entries(STATE_LABEL)} />
      </div>
      <aside className="lg:col-span-5">
        <div className="rounded-[4px] border border-line p-5">
          <h2 className="font-display text-xl">Delete my account</h2>
          <p className="mt-2 text-sm text-ink-2">
            We’ll remove your sign-in, phone number and saved address, and stop any subscriptions. Past orders stay on our records because
            we have to keep sales records for tax.
          </p>
          <DeleteAccount />
        </div>
      </aside>
    </div>
    </>
  );
}
