import type { Metadata } from 'next';
import Link from 'next/link';
import { SyncAccountName } from '@/components/account-menu';
import { CheckoutForm } from '@/components/checkout-form';
import { getCustomer, isApiConnected } from '@/lib/server-api';

export const metadata: Metadata = {
  title: 'Checkout',
  robots: { index: false },
};

export default async function CheckoutPage() {
  const customer = await getCustomer();
  return (
    <section className="container-x pb-24 pt-8 lg:pt-12">
      {customer && <SyncAccountName fullName={customer.fullName} />}
      <div className="mb-10 flex items-end justify-between gap-4 border-b border-line pb-6">
        <h1 className="text-[2.4rem] leading-none sm:text-[3rem]">Checkout</h1>
        <Link href="/shop" className="text-sm text-ink-2 underline-offset-4 hover:text-ink hover:underline">
          Continue shopping
        </Link>
      </div>
      <CheckoutForm customer={customer} accounts={isApiConnected()} />
    </section>
  );
}
