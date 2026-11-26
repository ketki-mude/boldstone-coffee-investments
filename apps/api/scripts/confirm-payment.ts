/**
 * Staff tool until the back office exists: confirm a manual payment (money received).
 * This goes through the same PaymentsService.confirm() path a gateway webhook uses.
 *
 *   npm run payments:confirm -w @boldstone/api -- PAY-BS-2611-0001
 */
import { SYSTEM_ACTORS } from '../src/common/actor.js';
import { PaymentsService } from '../src/payments/payments.service.js';
import { createScriptContext } from './script-module.js';

const reference = process.argv.slice(2).find((a) => !a.startsWith('--'));
if (!reference) {
  console.error('Usage: npm run payments:confirm -w @boldstone/api -- <payment reference>');
  process.exit(1);
}

const app = await createScriptContext();
try {
  const result = await app.get(PaymentsService).confirm(reference, SYSTEM_ACTORS.cli);
  console.log(JSON.stringify({ reference, ...result }, null, 2));
} finally {
  await app.close();
}
