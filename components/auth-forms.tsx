"use client";

import { useActionState } from "react";
import Link from "next/link";
import { AlertCircle, CheckCircle2, LogIn, UserPlus } from "lucide-react";
import {
  loginAction,
  registerAction,
  requestPasswordResetAction,
  resetPasswordAction,
} from "@/app/actions/auth";
import { Field, Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import type { ActionState } from "@/lib/validation";
import type { Dictionary } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const initial: ActionState = { ok: false };

function Alert({ tone, children }: { tone: "error" | "success" | "info"; children: React.ReactNode }) {
  return (
    <div
      className={cn(
        "flex items-start gap-2 rounded-xl px-3 py-2.5 text-[12px] leading-5",
        tone === "error" && "bg-[#fdecea] text-danger",
        tone === "success" && "bg-[#eef8f2] text-success",
        tone === "info" && "bg-brand-soft text-brand",
      )}
    >
      {tone === "success" ? (
        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
      ) : (
        <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
      )}
      <span>{children}</span>
    </div>
  );
}

export function LoginForm({
  locale,
  t,
  next,
  resetDone,
  rememberLabel = "Remember me",
}: {
  locale: string;
  t: Dictionary;
  next?: string;
  resetDone?: boolean;
  rememberLabel?: string;
}) {
  const [state, action, pending] = useActionState(loginAction, initial);

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="locale" value={locale} />
      {next ? <input type="hidden" name="next" value={next} /> : null}

      {resetDone ? <Alert tone="success">{t.auth.resetSent}</Alert> : null}
      {state.error ? <Alert tone="error">{state.error}</Alert> : null}

      <Field label={t.auth.email} htmlFor="login-email">
        <Input id="login-email" name="email" type="email" required autoComplete="email" autoFocus />
      </Field>
      <Field label={t.auth.password} htmlFor="login-password">
        <Input id="login-password" name="password" type="password" required autoComplete="current-password" />
      </Field>

      <div className="flex items-center justify-between gap-3">
        <label className="flex cursor-pointer items-center gap-2 text-[12px] text-muted">
          <input
            type="checkbox"
            name="remember"
            value="on"
            className="h-4 w-4 rounded border-line text-brand"
          />
          {rememberLabel}
        </label>
        <Link href={`/${locale}/forgot-password`} className="text-[12px] font-medium text-brand hover:underline">
          {t.auth.forgotPassword}
        </Link>
      </div>

      <Button type="submit" disabled={pending} className="w-full">
        <LogIn className="h-4 w-4" />
        {pending ? t.common.loading : t.auth.signIn}
      </Button>

      <p className="text-center text-[12px] text-muted">
        {t.auth.noAccount}{" "}
        <Link href={`/${locale}/register`} className="font-medium text-brand hover:underline">
          {t.common.register}
        </Link>
      </p>
    </form>
  );
}

export function RegisterForm({ locale, t }: { locale: string; t: Dictionary }) {
  const [state, action, pending] = useActionState(registerAction, initial);

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="locale" value={locale} />

      {state.error ? <Alert tone="error">{state.error}</Alert> : null}

      <Field label={t.auth.fullName} htmlFor="reg-name">
        <Input id="reg-name" name="full_name" required autoComplete="name" minLength={2} />
      </Field>
      <Field label={t.auth.email} htmlFor="reg-email">
        <Input id="reg-email" name="email" type="email" required autoComplete="email" />
      </Field>
      <Field label={`${t.auth.phone} (${t.common.optional})`} htmlFor="reg-phone">
        <Input id="reg-phone" name="phone" type="tel" autoComplete="tel" />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t.auth.password} hint={t.auth.passwordHint} htmlFor="reg-password">
          <Input id="reg-password" name="password" type="password" required minLength={8} autoComplete="new-password" />
        </Field>
        <Field label={t.auth.confirmPassword} htmlFor="reg-confirm">
          <Input id="reg-confirm" name="confirm_password" type="password" required minLength={8} autoComplete="new-password" />
        </Field>
      </div>

      <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-line bg-canvas p-3 text-[11px] leading-5 text-muted">
        <input type="checkbox" name="terms" required className="mt-0.5 h-4 w-4 shrink-0 rounded border-line text-brand" />
        <span>
          {t.auth.agreeTerms}{" "}
          <Link href={`/${locale}/terms`} className="text-brand hover:underline">
            {t.footer.terms}
          </Link>
          {", "}
          <Link href={`/${locale}/privacy`} className="text-brand hover:underline">
            {t.footer.privacy}
          </Link>
        </span>
      </label>

      <p className="rounded-xl bg-brand-soft px-3 py-2.5 text-[11px] leading-5 text-brand">
        {t.auth.customerDesc}
      </p>

      <Button type="submit" disabled={pending} className="w-full">
        <UserPlus className="h-4 w-4" />
        {pending ? t.common.loading : t.auth.createAccount}
      </Button>

      <p className="text-center text-[12px] text-muted">
        {t.auth.haveAccount}{" "}
        <Link href={`/${locale}/login`} className="font-medium text-brand hover:underline">
          {t.auth.signIn}
        </Link>
      </p>
    </form>
  );
}

export function ForgotPasswordForm({ locale, t }: { locale: string; t: Dictionary }) {
  const [state, action, pending] = useActionState(requestPasswordResetAction, initial);
  const resetUrl = state.data?.resetUrl;

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="locale" value={locale} />
      {state.error ? <Alert tone="error">{state.error}</Alert> : null}
      {state.message ? <Alert tone="success">{state.message}</Alert> : null}

      <Field label={t.auth.email} htmlFor="forgot-email">
        <Input id="forgot-email" name="email" type="email" required autoComplete="email" />
      </Field>

      <Button type="submit" disabled={pending} className="w-full">
        {pending ? t.common.loading : t.auth.resetPassword}
      </Button>

      {resetUrl ? (
        <div className="space-y-1.5 rounded-xl bg-canvas p-3 text-[11px] leading-5 text-muted">
          <p>{state.data?.devNotice}</p>
          <Link href={resetUrl} className="block break-all font-medium text-brand hover:underline">
            {resetUrl}
          </Link>
        </div>
      ) : null}

      <p className="text-center text-[12px] text-muted">
        <Link href={`/${locale}/login`} className="font-medium text-brand hover:underline">
          {t.auth.signIn}
        </Link>
      </p>
    </form>
  );
}

export function ResetPasswordForm({
  locale,
  t,
  token,
}: {
  locale: string;
  t: Dictionary;
  token: string;
}) {
  const [state, action, pending] = useActionState(resetPasswordAction, initial);

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="token" value={token} />
      {state.error ? <Alert tone="error">{state.error}</Alert> : null}
      <Field label={t.auth.newPassword} hint={t.auth.passwordHint} htmlFor="reset-password">
        <Input id="reset-password" name="password" type="password" required minLength={8} autoComplete="new-password" />
      </Field>
      <Button type="submit" disabled={pending} className="w-full">
        {pending ? t.common.loading : t.auth.resetPassword}
      </Button>
    </form>
  );
}
