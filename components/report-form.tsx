"use client";

import { useActionState } from "react";
import { Flag } from "lucide-react";
import { reportListingAction } from "@/app/actions/public";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { REPORT_REASONS } from "@/lib/constants";
import type { ActionState } from "@/lib/validation";
import type { Dictionary } from "@/lib/i18n";

const initialState: ActionState = { ok: false };

export function ReportForm({
  listingId,
  locale,
  t,
}: {
  listingId: string;
  locale: string;
  t: Dictionary;
}) {
  const [state, action, pending] = useActionState(reportListingAction, initialState);

  return (
    <details className="group rounded-2xl border border-line bg-surface">
      <summary className="flex cursor-pointer list-none items-center gap-2 px-4 py-3 text-[13px] font-medium text-muted transition hover:text-ink [&::-webkit-details-marker]:hidden">
        <Flag className="h-3.5 w-3.5" aria-hidden="true" />
        {t.listing.reportListing}
      </summary>
      <div className="border-t border-line p-4">
        {state.ok ? (
          <p className="text-[13px] text-success">{state.message ?? t.listing.reportThanks}</p>
        ) : (
          <form action={action} className="space-y-3">
            <input type="hidden" name="listing_id" value={listingId} />
            <input type="hidden" name="locale" value={locale} />
            <p className="text-[12px] text-muted">{t.listing.reportSubtitle}</p>
            <Field label={t.listing.reportReason} htmlFor="report-reason">
              <Select id="report-reason" name="reason" required defaultValue="">
                <option value="" disabled>
                  —
                </option>
                {REPORT_REASONS.map((reason) => (
                  <option key={reason} value={reason}>
                    {(t.reportReasons as Record<string, string>)[reason]}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label={`${t.listing.reportEmail} (${t.common.optional})`} htmlFor="report-email">
              <Input id="report-email" name="email" type="email" />
            </Field>
            <Field label={t.listing.reportDetails} htmlFor="report-details">
              <Textarea id="report-details" name="details" rows={3} maxLength={2000} />
            </Field>
            {state.error ? <p className="text-xs text-danger">{state.error}</p> : null}
            <Button type="submit" variant="outline" size="sm" disabled={pending}>
              {pending ? t.common.loading : t.listing.reportSubmit}
            </Button>
          </form>
        )}
      </div>
    </details>
  );
}
