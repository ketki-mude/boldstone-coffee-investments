/**
 * Run the daily subscriptions job by hand (reminders + renewals).
 *
 *   npm run jobs:subscriptions -w @boldstone/api                     # today (Melbourne time)
 *   npm run jobs:subscriptions -w @boldstone/api -- --date 2026-12-29  # pretend it's that day
 */
import { SubscriptionsService } from '../src/subscriptions/subscriptions.service.js';
import { argValue, createScriptContext } from './script-module.js';

const date = argValue('date');
// Midday UTC on the given day is the same calendar day in Melbourne (UTC+10/+11).
const now = date ? new Date(`${date}T01:00:00.000Z`) : new Date();

const app = await createScriptContext();
try {
  const report = await app.get(SubscriptionsService).runDaily(now);
  console.log(JSON.stringify(report, null, 2));
} finally {
  await app.close();
}
