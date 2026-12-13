import type { Metadata } from 'next';
import { ActionForm, SubmitButton } from '@/components/admin/action-form';
import { Field, INPUT, PageHeader, Panel } from '@/components/admin/ui';
import { changePassword } from './actions';

export const metadata: Metadata = { title: 'My password' };

export default function PasswordPage() {
  return (
    <>
      <PageHeader title="My password" eyebrow="Your account" />
      <Panel className="max-w-md">
        <ActionForm action={changePassword} resetOnSuccess className="space-y-4">
          <Field label="Current password">
            <input type="password" name="current" autoComplete="current-password" required className={INPUT} />
          </Field>
          <Field label="New password" hint="At least 12 characters. A short sentence is easy to remember and hard to guess.">
            <input type="password" name="next" autoComplete="new-password" minLength={12} required className={INPUT} />
          </Field>
          <Field label="New password again">
            <input type="password" name="repeat" autoComplete="new-password" minLength={12} required className={INPUT} />
          </Field>
          <SubmitButton pendingLabel="Changing…">Change password</SubmitButton>
        </ActionForm>
      </Panel>
    </>
  );
}
