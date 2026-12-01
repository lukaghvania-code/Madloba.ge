"use client";

import { useActionState } from "react";
import { CheckCircle2 } from "lucide-react";
import { changePasswordAction, updateProfileAction } from "@/app/actions/auth";
import { Field, Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import type { ActionState } from "@/lib/validation";
import type { Dictionary } from "@/lib/i18n";

const initial: ActionState = { ok: false };

export function ProfileForm({
  locale,
  t,
  user,
  prefs,
}: {
  locale: string;
  t: Dictionary;
  user: { full_name: string; email: string; phone: string | null };
  prefs: { email: boolean; phone: boolean };
}) {
  const [state, action, pending] = useActionState(updateProfileAction, initial);

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="locale" value={locale} />
      {state.ok ? (
        <p className="flex items-center gap-2 rounded-xl bg-[#eef8f2] px-3 py-2 text-[12px] text-success">
          <CheckCircle2 className="h-3.5 w-3.5" /> {state.message}
        </p>
      ) : null}
      {state.error ? <p className="rounded-xl bg-[#fdecea] px-3 py-2 text-[12px] text-danger">{state.error}</p> : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t.auth.fullName} htmlFor="profile-name">
          <Input id="profile-name" name="full_name" defaultValue={user.full_name} required />
        </Field>
        <Field label={t.auth.phone} htmlFor="profile-phone">
          <Input id="profile-phone" name="phone" defaultValue={user.phone ?? ""} />
        </Field>
      </div>
      <Field label={t.auth.email} htmlFor="profile-email" hint="—">
        <Input id="profile-email" value={user.email} disabled readOnly />
      </Field>

      <div>
        <p className="mb-2 text-[13px] font-medium">{t.account.preferences}</p>
        <div className="space-y-2">
          {[
            { name: "contact_email", label: t.account.prefEmail, hint: t.account.prefEmailHint, checked: prefs.email },
            { name: "contact_phone", label: t.account.prefPhone, hint: t.account.prefPhoneHint, checked: prefs.phone },
          ].map((pref) => (
            <label key={pref.name} className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-line bg-canvas p-3">
              <input
                type="checkbox"
                name={pref.name}
                defaultChecked={pref.checked}
                className="mt-0.5 h-4 w-4 rounded border-line text-brand"
              />
              <span>
                <span className="block text-[13px] font-medium">{pref.label}</span>
                <span className="block text-[11px] leading-4 text-muted">{pref.hint}</span>
              </span>
            </label>
          ))}
        </div>
      </div>

      <Button type="submit" disabled={pending}>
        {pending ? t.common.loading : t.account.updateProfile}
      </Button>
    </form>
  );
}

export function PasswordForm({ locale, t }: { locale: string; t: Dictionary }) {
  const [state, action, pending] = useActionState(changePasswordAction, initial);

  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="locale" value={locale} />
      {state.ok ? <p className="rounded-xl bg-[#eef8f2] px-3 py-2 text-[12px] text-success">{state.message}</p> : null}
      {state.error ? <p className="rounded-xl bg-[#fdecea] px-3 py-2 text-[12px] text-danger">{state.error}</p> : null}
      <Field label={t.account.currentPassword} htmlFor="pw-current">
        <Input id="pw-current" name="current_password" type="password" required autoComplete="current-password" />
      </Field>
      <Field label={t.account.newPassword} hint={t.auth.passwordHint} htmlFor="pw-new">
        <Input id="pw-new" name="new_password" type="password" required minLength={8} autoComplete="new-password" />
      </Field>
      <Button type="submit" variant="outline" disabled={pending}>
        {pending ? t.common.loading : t.account.changePassword}
      </Button>
    </form>
  );
}
