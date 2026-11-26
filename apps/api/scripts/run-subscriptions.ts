/**
 * Run the daily subscriptions job by hand (reminders + renewals).
 *
 *   npm run jobs:subscriptions -w @boldstone/api                     # today (Kampala time)
 *   npm run jobs:subscriptions -w @boldstone/api -- --date 2026-12-29  # pretend it's that day
 */
import { SubscriptionsService } from '../src/subscriptions/subscriptions.service.js';
import { argValue, createScriptContext } from './script-module.js';

const date = argValue('date');
// 06:00 in Kampala (UTC+3) on the given day — same time the scheduled job runs.
const now = date ? new Date(`${date}T03:00:00.000Z`) : new Date();

const app = await createScriptContext();
try {
  const report = await app.get(SubscriptionsService).runDaily(now);
  console.log(JSON.stringify(report, null, 2));
} finally {
  await app.close();
}
