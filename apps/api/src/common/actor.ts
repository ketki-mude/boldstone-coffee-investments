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
  cli: { type: 'HUMAN', id: 'staff:cli' },
} as const satisfies Record<string, Actor>;

export function customerActor(email: string): Actor {
  return { type: 'HUMAN', id: `customer:${email.trim().toLowerCase()}` };
}

export function buyerActor(email: string): Actor {
  return { type: 'HUMAN', id: `buyer:${email.trim().toLowerCase()}` };
}
