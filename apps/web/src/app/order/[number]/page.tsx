import type { Metadata } from 'next';
import { OrderConfirmation } from '@/components/order-confirmation';

export const metadata: Metadata = {
  title: 'Order received',
  robots: { index: false },
};

export default async function OrderPage({ params }: { params: Promise<{ number: string }> }) {
  const { number } = await params;
  return (
    <section className="container-x pb-24 pt-14 lg:pt-20">
      <OrderConfirmation orderNumber={decodeURIComponent(number)} />
    </section>
  );
}
