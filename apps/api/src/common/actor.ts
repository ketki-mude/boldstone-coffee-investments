/**
 * Who performed an action. Every write is attributed so the audit log can tell
 * a customer, a staff member, an AI agent and a background job apart.
 */
export type ActorKind = 'HUMAN' | 'AGENT' | 'SYSTEM';

export interface Actor {
  type: ActorKind;
  /** e.g. "customer:jane@example.com", "staff:<id>", "agent:support-bot", "worker:subscriptions" */
  id: string;
}

export const SYSTEM_ACTORS = {
  seed: { type: 'SYSTEM', id: 'system:seed' },
  subscriptionsWorker: { type: 'SYSTEM', id: 'worker:subscriptions' },
  maintenanceWorker: { type: 'SYSTEM', id: 'worker:maintenance' },
  cli: { type: 'HUMAN', id: 'staff:cli' },
} as const satisfies Record<string, Actor>;

export function customerActor(email: string): Actor {
  return { type: 'HUMAN', id: `customer:${email.trim().toLowerCase()}` };
}

export function buyerActor(email: string): Actor {
  return { type: 'HUMAN', id: `buyer:${email.trim().toLowerCase()}` };
}

export function staffActor(staff: { id: string; name: string }): Actor {
  return { type: 'HUMAN', id: `staff:${staff.id}:${staff.name}` };
}

/** Readable name for an audit actor id, for timelines. */
export function describeActor(actorId: string): string {
  if (actorId.startsWith('staff:cli')) return 'Staff (command line)';
  if (actorId.startsWith('staff:')) return actorId.split(':').slice(2).join(':') || 'Staff';
  if (actorId.startsWith('customer:')) return 'Customer';
  if (actorId.startsWith('buyer:')) return 'Buyer';
  if (actorId.startsWith('webhook:stripe')) return 'Stripe';
  if (actorId.startsWith('worker:') || actorId.startsWith('system:') || actorId.startsWith('webhook:')) return 'System';
  return actorId;
}
