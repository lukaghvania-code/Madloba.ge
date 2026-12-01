import type { Metadata } from "next";
import Link from "next/link";
import { CheckCircle2, Mail } from "lucide-react";
import { getDictionary } from "@/lib/i18n";
import { localePath, normalizeLocale } from "@/lib/i18n/config";
import { requireAdmin } from "@/lib/auth";
import { listContactMessages, listReports } from "@/lib/data/admin";
import { markMessageReadAction, resolveReportAction } from "@/app/actions/admin";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function AdminReportsPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const locale = normalizeLocale((await params).locale);
  const t = getDictionary(locale);
  await requireAdmin(locale);
  const sp = await searchParams;
  const reports = listReports("open");
  const messages = listContactMessages(20);

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-semibold tracking-tight">{t.admin.reports}</h2>
        <p className="text-[12px] text-muted">{t.listing.reportSubtitle}</p>
      </div>

      {sp.done ? (
        <p className="flex items-center gap-2 rounded-xl bg-[#eef8f2] px-3 py-2 text-[12px] text-success">
          <CheckCircle2 className="h-3.5 w-3.5" /> {t.admin.confirmed}
        </p>
      ) : null}

      {reports.length ? (
        <ul className="space-y-2.5">
          {reports.map((report) => (
            <li key={report.id} className="rounded-2xl border border-line bg-surface p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <Link href={`/${locale}/listing/${report.listing_slug}`} className="text-[13px] font-semibold hover:text-brand">
                    {report.listing_title}
                  </Link>
                  <p className="text-[11px] text-muted">
                    {report.business_name} · {(t.reportReasons as Record<string, string>)[report.reason] ?? report.reason} ·{" "}
                    {formatDate(report.created_at, locale)}
                  </p>
                  {report.details ? <p className="mt-1 text-[12px] leading-5 text-muted">{report.details}</p> : null}
                  <p className="mt-1 text-[11px] text-muted">
                    {t.admin.reporter}: {report.reporter_email ?? "—"}
                  </p>
                </div>
                <Badge tone="warning">{(t.status as Record<string, string>)[report.status] ?? report.status}</Badge>
              </div>

              <form action={resolveReportAction} className="mt-3 flex flex-wrap items-center gap-3 border-t border-line pt-3">
                <input type="hidden" name="locale" value={locale} />
                <input type="hidden" name="report_id" value={report.id} />
                <label className="flex items-center gap-1.5 text-[11px] text-muted">
                  <input type="checkbox" name="unpublish" className="h-3.5 w-3.5 rounded border-line text-brand" />
                  {t.admin.viewListing} → {t.admin.reject}
                </label>
                <div className="ml-auto flex gap-2">
                  <Button type="submit" name="resolution" value="resolve" size="sm" className="h-8">
                    {t.admin.resolve}
                  </Button>
                  <Button type="submit" name="resolution" value="dismiss" size="sm" variant="outline" className="h-8">
                    {t.admin.dismiss}
                  </Button>
                </div>
              </form>
            </li>
          ))}
        </ul>
      ) : (
        <p className="rounded-2xl border border-dashed border-line bg-surface p-10 text-center text-[13px] text-muted">
          {t.admin.noItems}
        </p>
      )}

      <section className="rounded-2xl border border-line bg-surface p-4">
        <h3 className="flex items-center gap-2 text-[14px] font-semibold">
          <Mail className="h-4 w-4 text-brand" /> {t.pages.contactTitle}
        </h3>
        {messages.length ? (
          <ul className="mt-3 divide-y divide-line">
            {messages.map((message) => (
              <li key={message.id} className="py-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[12px] font-medium">
                    {message.subject} <span className="font-normal text-muted">— {message.name}</span>
                  </p>
                  <div className="flex items-center gap-2">
                    {message.status === "new" ? <Badge tone="accent">{t.status.new}</Badge> : null}
                    <span className="text-[10px] text-muted">{formatDate(message.created_at, locale)}</span>
                    {message.status === "new" ? (
                      <form action={markMessageReadAction}>
                        <input type="hidden" name="locale" value={locale} />
                        <input type="hidden" name="message_id" value={message.id} />
                        <button type="submit" className="text-[10px] font-medium text-brand hover:underline">
                          {t.status.read}
                        </button>
                      </form>
                    ) : null}
                  </div>
                </div>
                <p className="mt-1 text-[11px] leading-5 text-muted">{message.message}</p>
                <a href={`mailto:${message.email}`} className="text-[10px] text-brand hover:underline">
                  {message.email}
                </a>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-[12px] text-muted">{t.admin.noItems}</p>
        )}
      </section>
    </div>
  );
}
