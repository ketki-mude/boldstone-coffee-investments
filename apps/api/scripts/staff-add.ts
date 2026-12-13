/**
 * Add a staff member from the command line (used once, for the first owner).
 * Prints the generated username and password ONCE: pass them on privately.
 *
 *   npm run staff:add -w @boldstone/api -- --name "Moses" --roles OWNER
 *   npm run staff:add -w @boldstone/api -- --name "Patrick" --roles ORDERS,VIEWER --username patrick
 */
import { STAFF_ROLES, type StaffRole } from '@boldstone/shared';
import { SYSTEM_ACTORS } from '../src/common/actor.js';
import { StaffAuthService } from '../src/auth/staff-auth.service.js';
import { argValue, createScriptContext } from './script-module.js';

const name = argValue('name');
const roles = (argValue('roles') ?? '')
  .split(',')
  .map((r) => r.trim().toUpperCase())
  .filter(Boolean) as StaffRole[];
const username = argValue('username');

if (!name || roles.length === 0 || roles.some((r) => !STAFF_ROLES.includes(r))) {
  console.error(`Usage: npm run staff:add -- --name "Full Name" --roles ${STAFF_ROLES.join(',')} [--username name]`);
  process.exit(1);
}

const app = await createScriptContext();
try {
  const creds = await app.get(StaffAuthService).create({ name, roles, ...(username ? { username } : {}) }, SYSTEM_ACTORS.cli);
  console.log('\nStaff member added. This password is shown only once:\n');
  console.log(`  Username: ${creds.username}`);
  console.log(`  Password: ${creds.password}\n`);
  console.log('They sign in at /admin and can change the password under "My password".');
} finally {
  await app.close();
}
