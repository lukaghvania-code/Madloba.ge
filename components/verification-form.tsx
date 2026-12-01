"use client";

import { useActionState } from "react";
import { CheckCircle2, ShieldCheck } from "lucide-react";
import { submitVerificationAction } from "@/app/actions/seller";
import { Field, Input, Textarea } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import type { ActionState } from "@/lib/validation";
import type { Dictionary } from "@/lib/i18n";

const initial: ActionState = { ok: false };

export function VerificationForm({
  locale,
  t,
  legalName,
  taxId,
  disabled,
}: {
  locale: string;
  t: Dictionary;
  legalName: string | null;
  taxId: string | null;
  disabled?: boolean;
}) {
  const [state, action, pending] = useActionState(submitVerificationAction, initial);

  if (state.ok) {
    return (
      <p className="flex items-start gap-2 rounded-xl bg-[#eef8f2] px-3 py-2.5 text-[12px] text-success">
        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {state.message}
      </p>
    );
  }

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="locale" value={locale} />
      {state.error ? <p className="rounded-xl bg-[#fdecea] px-3 py-2.5 text-[12px] text-danger">{state.error}</p> : null}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t.sellerDash.legalName} htmlFor="v-legal" error={state.fieldErrors?.legal_name ? t.errors.validation : undefined}>
          <Input id="v-legal" name="legal_name" defaultValue={legalName ?? ""} required minLength={2} />
        </Field>
        <Field label={t.sellerDash.taxId} htmlFor="v-tax" error={state.fieldErrors?.tax_id ? t.errors.validation : undefined}>
          <Input id="v-tax" name="tax_id" defaultValue={taxId ?? ""} required minLength={3} />
        </Field>
      </div>
      <Field label={t.sellerDash.documentNote} hint={t.sellerDash.uploadIdNote} htmlFor="v-note">
        <Textarea id="v-note" name="document_note" rows={3} maxLength={2000} placeholder={t.sellerDash.documentNotePlaceholder} />
      </Field>
      <Button type="submit" disabled={pending || disabled}>
        <ShieldCheck className="h-4 w-4" /> {pending ? t.common.loading : t.sellerDash.submitVerification}
      </Button>
    </form>
  );
}
