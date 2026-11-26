import type { Metadata } from 'next';
import Link from 'next/link';
import { CheckoutForm } from '@/components/checkout-form';

export const metadata: Metadata = {
  title: 'Checkout',
  robots: { index: false },
};

export default function CheckoutPage() {
  return (
    <section className="container-x pb-24 pt-8 lg:pt-12">
      <div className="mb-10 flex items-end justify-between gap-4 border-b border-line pb-6">
        <h1 className="text-[2.4rem] leading-none sm:text-[3rem]">Checkout</h1>
        <Link href="/shop" className="text-sm text-ink-2 underline-offset-4 hover:text-ink hover:underline">
          Continue shopping
        </Link>
      </div>
      <CheckoutForm />
    </section>
  );
}
