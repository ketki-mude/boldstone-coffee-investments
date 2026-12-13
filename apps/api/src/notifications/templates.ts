/**
 * Plain, short emails. Each template returns a subject, a text body and a simple HTML body.
 * Copy is written for customers in Australia; staff alerts say what to do next.
 */
export type NotificationTemplate =
  // customers
  | 'order.received'
  | 'order.shipped'
  | 'order.refunded'
  | 'order.cancelled'
  | 'subscription.reminder'
  | 'subscription.renewal-created'
  | 'subscription.renewal-failed'
  | 'subscription.changed'
  | 'inquiry.received'
  // staff
  | 'staff.new-order'
  | 'staff.new-enquiry'
  | 'staff.low-stock'
  | 'staff.renewal-failed'
  | 'staff.paid-after-cancel';

export interface RenderedEmail {
  subject: string;
  text: string;
  html: string;
}

type Data = Record<string, unknown>;

const s = (v: unknown): string => (v === undefined || v === null ? '' : String(v));

interface Parts {
  subject: string;
  lines: string[];
  button?: { label: string; url: string };
}

function build(parts: Parts): RenderedEmail {
  const text = [...parts.lines, ...(parts.button ? ['', `${parts.button.label}: ${parts.button.url}`] : []), '', '— Boldstone Coffee'].join('\n');
  const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const html = `<!doctype html><html><body style="margin:0;padding:24px;background:#f4efe6;font-family:Helvetica,Arial,sans-serif;color:#141a17">
<div style="max-width:520px;margin:0 auto;background:#ffffff;border:1px solid #e3dccf;border-radius:4px;padding:28px">
<p style="margin:0 0 20px;font-size:13px;letter-spacing:.08em;text-transform:uppercase;color:#0f6e5a">Boldstone Coffee</p>
${parts.lines.map((l) => (l === '' ? '' : `<p style="margin:0 0 12px;font-size:15px;line-height:1.5">${esc(l)}</p>`)).join('\n')}
${parts.button ? `<p style="margin:24px 0 0"><a href="${esc(parts.button.url)}" style="display:inline-block;background:#0f6e5a;color:#ffffff;text-decoration:none;padding:12px 18px;border-radius:3px;font-size:15px">${esc(parts.button.label)}</a></p>` : ''}
</div></body></html>`;
  return { subject: parts.subject, text, html };
}

export function renderEmail(template: NotificationTemplate, d: Data, webUrl: string): RenderedEmail {
  const url = (path: string) => `${webUrl.replace(/\/$/, '')}${path}`;
  switch (template) {
    case 'order.received':
      return build({
        subject: `Order ${s(d.orderNumber)} received`,
        lines: [
          `Thanks${d.firstName ? `, ${s(d.firstName)}` : ''}! We’ve received your payment of ${s(d.total)} for order ${s(d.orderNumber)}.`,
          'We’ll email you again when it’s on its way.',
        ],
        button: { label: 'See your order', url: url('/account/orders') },
      });
    case 'order.shipped':
      return build({
        subject: `Order ${s(d.orderNumber)} is on its way`,
        lines: [
          `Your coffee from order ${s(d.orderNumber)} has been sent with ${s(d.carrier)}.`,
          d.trackingNumber ? `Tracking number: ${s(d.trackingNumber)}` : '',
        ].filter(Boolean),
        ...(d.trackingUrl ? { button: { label: 'Track your parcel', url: s(d.trackingUrl) } } : {}),
      });
    case 'order.refunded':
      return build({
        subject: `Refund for order ${s(d.orderNumber)}`,
        lines: [
          `We’ve refunded ${s(d.amount)} for order ${s(d.orderNumber)} to the card you paid with.`,
          'It usually shows on your statement within 5–10 business days.',
          d.reason ? `Reason: ${s(d.reason)}` : '',
        ].filter(Boolean),
      });
    case 'order.cancelled':
      return build({
        subject: `Order ${s(d.orderNumber)} cancelled`,
        lines: [
          `Order ${s(d.orderNumber)} has been cancelled.`,
          d.refunded ? `${s(d.refunded)} is on its way back to your card.` : '',
        ].filter(Boolean),
      });
    case 'subscription.reminder':
      return build({
        subject: `Your next ${s(d.productName)} delivery`,
        lines: [
          `Your subscription for ${s(d.productName)} will be charged on ${s(d.chargeOn)}.`,
          'Need to skip, change or pause it? You can do that from your account before then.',
        ],
        button: { label: 'Manage subscription', url: url('/account/subscriptions') },
      });
    case 'subscription.renewal-created':
      return build({
        subject: `Subscription order ${s(d.orderNumber)}`,
        lines: [`We’ve started your next subscription delivery, order ${s(d.orderNumber)} (${s(d.total)}).`],
        button: { label: 'See your order', url: url('/account/orders') },
      });
    case 'subscription.renewal-failed':
      return build({
        subject: 'We couldn’t take your subscription payment',
        lines: [
          `We couldn’t charge your card for your ${s(d.productName) || 'coffee'} subscription.`,
          d.reason ? `What happened: ${s(d.reason)}` : '',
          'Update your card and we’ll charge it straight away and send your coffee.',
        ].filter(Boolean),
        button: { label: 'Update your card', url: url('/account/subscriptions') },
      });
    case 'subscription.changed':
      return build({
        subject: 'Your subscription has been updated',
        lines: [s(d.summary)],
        button: { label: 'Manage subscription', url: url('/account/subscriptions') },
      });
    case 'inquiry.received':
      return build({
        subject: `We’ve got your message (${s(d.reference)})`,
        lines: ['Thanks for getting in touch. Someone from Boldstone will reply soon.', `Your reference: ${s(d.reference)}`],
      });

    case 'staff.new-order':
      return build({
        subject: `New order ${s(d.orderNumber)} · ${s(d.total)}`,
        lines: [`${s(d.customerName)} paid ${s(d.total)}.`, s(d.items)],
        button: { label: 'Open the order', url: url(`/admin/orders/${s(d.orderNumber)}`) },
      });
    case 'staff.new-enquiry':
      return build({
        subject: `New ${s(d.typeLabel).toLowerCase()} from ${s(d.company)}`,
        lines: [`${s(d.contactName)} (${s(d.company)}, ${s(d.country)}) sent ${s(d.reference)}.`, s(d.message)].filter(Boolean),
        button: { label: 'Open the enquiry', url: url(`/admin/enquiries/${s(d.id)}`) },
      });
    case 'staff.low-stock':
      return build({
        subject: `Low stock: ${s(d.productName)} ${s(d.size)}`,
        lines: [`Only ${s(d.left)} bag${d.left === 1 ? '' : 's'} of ${s(d.productName)} ${s(d.size)} left.`],
        button: { label: 'Add stock', url: url('/admin/coffees') },
      });
    case 'staff.renewal-failed':
      return build({
        subject: `Subscription payment failed · ${s(d.customerName)}`,
        lines: [
          `${s(d.customerName)} (${s(d.email)}): ${s(d.reason)}.`,
          'They’ve been emailed a link to update their card. It’s listed under Needs attention.',
        ],
        button: { label: 'Open subscriptions', url: url('/admin/subscriptions?tab=attention') },
      });
    case 'staff.paid-after-cancel':
      return build({
        subject: `Refund needed: ${s(d.orderNumber)} was paid after it was cancelled`,
        lines: [
          `Order ${s(d.orderNumber)} was cancelled, but the payment of ${s(d.total)} still went through.`,
          'Refund it from the order page.',
        ],
        button: { label: 'Open the order', url: url(`/admin/orders/${s(d.orderNumber)}`) },
      });
  }
}
