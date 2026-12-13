import type { Metadata } from 'next';
import type { NewsletterRow } from '@boldstone/shared';
import { SectionTabs } from '@/components/admin/admin-nav';
import { IfCan } from '@/components/admin/staff-context';
import { Badge, Cell, Empty, PageHeader, Row, Table } from '@/components/admin/ui';
import { buttonClass } from '@/components/ui';
import { fmtDateTime } from '@/lib/admin-format';
import { staffGet } from '@/lib/server-api';

export const metadata: Metadata = { title: 'Newsletter' };

export default async function NewsletterPage() {
  const rows = await staffGet<NewsletterRow[]>('/admin/newsletter');
  const subscribed = rows.filter((r) => !r.unsubscribed).length;

  return (
    <>
      <SectionTabs group="customers" />
      <PageHeader title="Newsletter" eyebrow={`${subscribed} signed up`}>
        <IfCan permission="export" otherwise={null}>
          <a href="/admin/export/newsletter" className={buttonClass('primary', 'sm')}>
            Download for Mailchimp
          </a>
        </IfCan>
      </PageHeader>
      <p className="mb-4 max-w-2xl text-sm text-ink-2">
        People who signed up for news at the bottom of the website. To email them, download the list and upload it to Mailchimp
        (in Mailchimp: Audience, then Add contacts, then Import contacts). People who unsubscribed are left out.
      </p>

      {rows.length === 0 ? (
        <Empty>No sign-ups yet.</Empty>
      ) : (
        <Table head={['Email', 'Signed up', 'Where', 'Status']}>
          {rows.map((r) => (
            <Row key={r.email}>
              <Cell label="Email" className="font-medium">
                {r.email}
              </Cell>
              <Cell label="Signed up">{fmtDateTime(r.createdAt)}</Cell>
              <Cell label="Where" className="capitalize">
                {r.source ?? '—'}
              </Cell>
              <Cell label="Status">
                {r.unsubscribed ? <Badge>Unsubscribed</Badge> : <Badge className="border-leaf/40 bg-leaf-3 text-leaf">Subscribed</Badge>}
              </Cell>
            </Row>
          ))}
        </Table>
      )}
    </>
  );
}
