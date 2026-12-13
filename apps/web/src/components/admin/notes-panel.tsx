'use client';

import type { NoteEntity, StaffNoteView } from '@boldstone/shared';
import { addNote } from '@/app/admin/(panel)/notes-actions';
import { fmtDateTime } from '@/lib/admin-format';
import { ActionForm, SubmitButton } from './action-form';
import { Panel, TEXTAREA } from './ui';

/** Internal notes: only staff see them. Anyone signed in can add one. */
export function NotesPanel({ entity, entityId, notes }: { entity: NoteEntity; entityId: string; notes: StaffNoteView[] }) {
  return (
    <Panel title="Notes">
      <ActionForm action={addNote.bind(null, entity, entityId)} resetOnSuccess className="space-y-2">
        <label className="sr-only" htmlFor={`note-${entityId}`}>
          New note
        </label>
        <textarea id={`note-${entityId}`} name="body" required maxLength={4000} placeholder="Only staff see notes." className={TEXTAREA} />
        <SubmitButton size="sm" variant="secondary">
          Add note
        </SubmitButton>
      </ActionForm>
      {notes.length > 0 && (
        <ul className="mt-4 space-y-3">
          {notes.map((n) => (
            <li key={n.id} className="border-l-2 border-line-2 pl-3">
              <p className="whitespace-pre-wrap text-[0.9375rem]">{n.body}</p>
              <p className="mt-0.5 text-xs text-ink-3">
                {n.who} · {fmtDateTime(n.at)}
              </p>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
