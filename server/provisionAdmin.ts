import { randomBytes } from 'node:crypto';
import { createInterface } from 'node:readline/promises';
import { stdin, stdout } from 'node:process';
import { countUsers, provisionAdministrator, validateEmail, validatePassword } from './auth';
import { initialiseSchema } from './store';

/**
 * Secure administrator provisioning.
 *
 * Usage:
 *   npm run provision:admin -- --email admin@school.edu --name "Registrar"
 *   ADMIN_PASSWORD='...' npm run provision:admin -- --email ...
 *
 * When no password is supplied a strong temporary password is generated and
 * printed exactly once. Passwords are stored only as scrypt hashes.
 */
async function main() {
  initialiseSchema();
  const args = process.argv.slice(2);
  const getArg = (flag: string) => {
    const index = args.indexOf(flag);
    return index >= 0 ? args[index + 1] : undefined;
  };

  let email = getArg('--email') ?? process.env.ADMIN_EMAIL;
  let name = getArg('--name') ?? process.env.ADMIN_NAME;

  if (!email || !name) {
    const rl = createInterface({ input: stdin, output: stdout });
    email = email ?? (await rl.question('Administrator email: '));
    name = name ?? (await rl.question('Administrator display name: '));
    rl.close();
  }

  if (!email || !validateEmail(email)) {
    console.error('A valid email address is required.');
    process.exitCode = 1;
    return;
  }

  const password = process.env.ADMIN_PASSWORD ?? `Sf-${randomBytes(9).toString('base64url')}9`;
  const policyError = validatePassword(password);
  if (policyError) {
    console.error(policyError);
    process.exitCode = 1;
    return;
  }

  try {
    const created = provisionAdministrator({ email, name: name ?? 'Administrator', password });
    console.log(`Administrator account provisioned: ${created.email}`);
    if (!process.env.ADMIN_PASSWORD) {
      console.log('Temporary password (shown once, store it securely):');
      console.log(`  ${password}`);
      console.log('Change it after first sign-in and never share it in chat or source control.');
    }
    console.log(`Total accounts: ${countUsers()}`);
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}

void main();
