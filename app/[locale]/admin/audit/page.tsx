import type { Metadata } from "next";
import { getDictionary } from "@/lib/i18n";
import { normalizeLocale } from "@/lib/i18n/config";
import { requireAdmin } from "@/lib/auth";
import { getRecentAudit } from "@/lib/data/analytics";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function AdminAuditPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const locale = normalizeLocale((await params).locale);
  const t = getDictionary(locale);
  await requireAdmin(locale);
  const entries = getRecentAudit(100);

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold tracking-tight">{t.admin.auditLog}</h2>
        <p className="text-[12px] text-muted">{t.admin.recentActivity}</p>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-line bg-surface">
        <table className="w-full text-left text-[12px]">
          <thead className="bg-canvas text-[11px] uppercase tracking-wide text-muted">
            <tr>
              <th className="px-3 py-2.5 font-medium">{t.admin.auditTime}</th>
              <th className="px-3 py-2.5 font-medium">{t.admin.auditActor}</th>
              <th className="px-3 py-2.5 font-medium">{t.admin.auditAction}</th>
              <th className="px-3 py-2.5 font-medium">{t.admin.auditTarget}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {entries.map((entry) => (
              <tr key={entry.id}>
                <td className="whitespace-nowrap px-3 py-2 text-muted">{formatDate(entry.created_at, locale)}</td>
                <td className="px-3 py-2">{entry.actor_email ?? "—"}</td>
                <td className="px-3 py-2 font-mono text-[11px]">{entry.action}</td>
                <td className="px-3 py-2 text-muted">
                  {entry.entity_type}
                  {entry.entity_id ? ` · ${entry.entity_id.slice(0, 12)}` : ""}
                </td>
              </tr>
            ))}
            {entries.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-3 py-8 text-center text-muted">
                  {t.admin.noItems}
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}
