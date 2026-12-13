/**
 * Run the hourly housekeeping job by hand: cancel checkout orders still unpaid after an hour.
 *
 *   npm run jobs:maintenance -w @boldstone/api
 *   npm run jobs:maintenance -w @boldstone/api -- --now 2026-12-14T10:00:00Z   # pretend it's later
 */
import { UnpaidOrdersService } from '../src/orders/unpaid-orders.service.js';
import { argValue, createScriptContext } from './script-module.js';

const nowArg = argValue('now');
const now = nowArg ? new Date(nowArg) : new Date();

const app = await createScriptContext();
try {
  const report = await app.get(UnpaidOrdersService).expire(now);
  console.log(JSON.stringify(report, null, 2));
} finally {
  await app.close();
}
