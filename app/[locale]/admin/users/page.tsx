import type { Metadata } from "next";
import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { getDictionary } from "@/lib/i18n";
import { localePath, normalizeLocale } from "@/lib/i18n/config";
import { requireAdmin } from "@/lib/auth";
import { listUsers } from "@/lib/data/admin";
import { toggleEntityStatusAction, updateUserRoleAction } from "@/app/actions/admin";
import { Badge } from "@/components/ui/badge";
import { Pagination } from "@/components/pagination";
import { Input, Select } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function AdminUsersPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const locale = normalizeLocale((await params).locale);
  const t = getDictionary(locale);
  const admin = await requireAdmin(locale);
  const sp = await searchParams;
  const one = (key: string) => (typeof sp[key] === "string" ? (sp[key] as string) : undefined);
  const page = Math.max(1, Number(one("page") ?? 1) || 1);
  const result = listUsers({ q: one("q"), role: one("role"), status: one("status"), page });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold tracking-tight">{t.admin.users}</h2>
          <p className="text-[12px] text-muted">{result.total}</p>
        </div>
        <form method="get" action={localePath(locale, "/admin/users")} className="flex flex-wrap gap-2">
          <Input name="q" placeholder={t.admin.searchUsers} defaultValue={one("q") ?? ""} className="h-9 w-52 text-[12px]" />
          <Select name="role" defaultValue={one("role") ?? ""} className="h-9 w-32 text-[12px]">
            <option value="">{t.common.all}</option>
            <option value="customer">{t.admin.roleCustomer}</option>
            <option value="seller">{t.admin.roleSeller}</option>
            <option value="admin">{t.admin.roleAdmin}</option>
          </Select>
          <Button type="submit" size="sm" className="h-9">
            {t.common.search}
          </Button>
        </form>
      </div>

      {sp.done ? (
        <p className="flex items-center gap-2 rounded-xl bg-[#eef8f2] px-3 py-2 text-[12px] text-success">
          <CheckCircle2 className="h-3.5 w-3.5" /> {t.admin.confirmed}
        </p>
      ) : null}
      {sp.error === "self" ? (
        <p className="rounded-xl bg-[#fdecea] px-3 py-2 text-[12px] text-danger">{t.admin.cannotActOnSelf}</p>
      ) : null}

      <div className="overflow-x-auto rounded-2xl border border-line bg-surface">
        <table className="w-full text-left text-[12px]">
          <thead className="bg-canvas text-[11px] uppercase tracking-wide text-muted">
            <tr>
              <th className="px-3 py-2.5 font-medium">{t.common.name}</th>
              <th className="px-3 py-2.5 font-medium">{t.admin.userRole}</th>
              <th className="px-3 py-2.5 font-medium">{t.admin.userStatus}</th>
              <th className="px-3 py-2.5 font-medium">{t.admin.joined}</th>
              <th className="px-3 py-2.5 font-medium">{t.common.actions}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {result.items.map((user) => (
              <tr key={user.id}>
                <td className="px-3 py-2.5">
                  <p className="font-medium">{user.full_name}</p>
                  <p className="text-[10px] text-muted">{user.email}</p>
                  {user.seller_slug ? (
                    <p className="text-[10px] text-muted">{user.business_name}</p>
                  ) : null}
                </td>
                <td className="px-3 py-2.5">
                  <form action={updateUserRoleAction} className="flex items-center gap-1">
                    <input type="hidden" name="locale" value={locale} />
                    <input type="hidden" name="id" value={user.id} />
                    <select
                      name="role"
                      defaultValue={user.role}
                      disabled={user.id === admin.id}
                      className="h-7 rounded-lg border border-line bg-surface px-1.5 text-[11px]"
                    >
                      <option value="customer">{t.admin.roleCustomer}</option>
                      <option value="seller">{t.admin.roleSeller}</option>
                      <option value="admin">{t.admin.roleAdmin}</option>
                    </select>
                    <button
                      type="submit"
                      disabled={user.id === admin.id}
                      className="rounded-md border border-line px-1.5 py-1 text-[10px] hover:border-brand/30 hover:text-brand disabled:opacity-40"
                    >
                      {t.common.save}
                    </button>
                  </form>
                </td>
                <td className="px-3 py-2.5">
                  <Badge tone={user.status === "active" ? "success" : "danger"}>
                    {(t.status as Record<string, string>)[user.status] ?? user.status}
                  </Badge>
                </td>
                <td className="whitespace-nowrap px-3 py-2.5 text-muted">{formatDate(user.created_at, locale)}</td>
                <td className="px-3 py-2.5">
                  <form action={toggleEntityStatusAction}>
                    <input type="hidden" name="locale" value={locale} />
                    <input type="hidden" name="entity" value="user" />
                    <input type="hidden" name="id" value={user.id} />
                    <input type="hidden" name="action" value={user.status === "active" ? "suspend" : "activate"} />
                    <button
                      type="submit"
                      disabled={user.id === admin.id}
                      className="rounded-full border border-line px-2.5 py-1 text-[11px] hover:border-danger/30 hover:text-danger disabled:opacity-40"
                    >
                      {user.status === "active" ? t.admin.suspendUser : t.admin.reactivateUser}
                    </button>
                  </form>
                </td>
              </tr>
            ))}
            {result.items.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-3 py-8 text-center text-muted">
                  {t.admin.noItems}
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>

      <Pagination
        page={result.page}
        pages={result.pages}
        t={t}
        hrefFor={(p) => `${localePath(locale, "/admin/users")}?page=${p}`}
      />
    </div>
  );
}
