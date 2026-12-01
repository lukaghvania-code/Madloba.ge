"use client";

import { useActionState } from "react";
import { CheckCircle2, Send } from "lucide-react";
import { contactAction } from "@/app/actions/public";
import { Field, Input, Textarea } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import type { ActionState } from "@/lib/validation";
import type { Dictionary } from "@/lib/i18n";

const initial: ActionState = { ok: false };

export function ContactForm({ locale, t }: { locale: string; t: Dictionary }) {
  const [state, action, pending] = useActionState(contactAction, initial);

  if (state.ok) {
    return (
      <div className="flex items-start gap-2 rounded-xl bg-[#eef8f2] px-4 py-3 text-[13px] text-success">
        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
        {state.message ?? t.pages.contactSent}
      </div>
    );
  }

  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="locale" value={locale} />
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label={t.pages.contactName} htmlFor="c-name">
          <Input id="c-name" name="name" required minLength={2} autoComplete="name" />
        </Field>
        <Field label={t.pages.contactEmail} htmlFor="c-email">
          <Input id="c-email" name="email" type="email" required autoComplete="email" />
        </Field>
      </div>
      <Field label={t.pages.contactSubject} htmlFor="c-subject">
        <Input id="c-subject" name="subject" required minLength={3} maxLength={150} />
      </Field>
      <Field label={t.pages.contactMessage} htmlFor="c-message">
        <Textarea id="c-message" name="message" required minLength={10} rows={6} maxLength={4000} />
      </Field>
      {state.error ? <p className="text-xs text-danger">{state.error}</p> : null}
      <Button type="submit" disabled={pending}>
        <Send className="h-4 w-4" /> {pending ? t.common.loading : t.pages.contactSend}
      </Button>
    </form>
  );
}
