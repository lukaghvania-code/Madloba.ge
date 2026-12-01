import type { Metadata } from "next";
import { Fragment } from "react";
import Link from "next/link";
import { Trash2 } from "lucide-react";
import { getDictionary } from "@/lib/i18n";
import { localePath, normalizeLocale } from "@/lib/i18n/config";
import { requireAdmin } from "@/lib/auth";
import { listCategoriesAdmin } from "@/lib/data/admin";
import { deleteCategoryAction } from "@/app/actions/admin";
import { CategoryForm } from "@/components/admin-forms";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function AdminCategoriesPage({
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
  const editId = typeof sp.edit === "string" ? sp.edit : null;
  // Spread rows into plain objects: node:sqlite returns null-prototype rows,
  // which cannot cross the server → client boundary.
  const categories = listCategoriesAdmin().map((category) => ({ ...category }));
  const editing = editId ? categories.find((category) => category.id === editId) ?? null : null;
  const roots = categories.filter((category) => !category.parent_id);

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-semibold tracking-tight">{t.admin.categories}</h2>
        <p className="text-[12px] text-muted">
          {categories.length} {t.nav.categories}
        </p>
      </div>

      {sp.error === "in_use" ? (
        <p className="rounded-xl bg-[#fdecea] px-3 py-2 text-[12px] text-danger">{t.admin.deleteCategoryConfirm}</p>
      ) : null}

      <section className="rounded-2xl border border-line bg-surface p-4">
        <h3 className="mb-3 text-[14px] font-semibold">
          {editing ? t.admin.editCategory : t.admin.addCategory}
        </h3>
        <CategoryForm locale={locale} t={t} categories={categories} editing={editing} />
      </section>

      <div className="overflow-x-auto rounded-2xl border border-line bg-surface">
        <table className="w-full text-left text-[12px]">
          <thead className="bg-canvas text-[11px] uppercase tracking-wide text-muted">
            <tr>
              <th className="px-3 py-2.5 font-medium">{t.common.name}</th>
              <th className="px-3 py-2.5 font-medium">{t.admin.categorySlug}</th>
              <th className="px-3 py-2.5 font-medium">{t.admin.categoryOrder}</th>
              <th className="px-3 py-2.5 font-medium">{t.common.listings}</th>
              <th className="px-3 py-2.5 font-medium">{t.common.actions}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {roots.map((root) => (
              <Fragment key={root.id}>
                <tr className="bg-canvas/50">
                  <td className="px-3 py-2 font-semibold">{root.name_ka} <span className="font-normal text-muted">/ {root.name_en}</span></td>
                  <td className="px-3 py-2 text-muted">{root.slug}</td>
                  <td className="px-3 py-2 tabular-nums">{root.sort_order}</td>
                  <td className="px-3 py-2 tabular-nums">{root.listing_count}</td>
                  <td className="px-3 py-2">
                    <div className="flex items-center gap-2">
                      <Link
                        href={`${localePath(locale, "/admin/categories")}?edit=${root.id}`}
                        className={cn(buttonVariants({ variant: "outline", size: "sm" }), "h-7 px-2 text-[11px]")}
                      >
                        {t.common.edit}
                      </Link>
                      <form action={deleteCategoryAction}>
                        <input type="hidden" name="locale" value={locale} />
                        <input type="hidden" name="id" value={root.id} />
                        <button type="submit" className="text-muted hover:text-danger" aria-label={t.common.delete}>
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </form>
                    </div>
                  </td>
                </tr>
                {categories
                  .filter((child) => child.parent_id === root.id)
                  .map((child) => (
                    <tr key={child.id}>
                      <td className="px-3 py-2 pl-7 text-muted">{child.name_ka} <span className="text-[10px]">/ {child.name_en}</span></td>
                      <td className="px-3 py-2 text-muted">{child.slug}</td>
                      <td className="px-3 py-2 tabular-nums">{child.sort_order}</td>
                      <td className="px-3 py-2 tabular-nums">{child.listing_count}</td>
                      <td className="px-3 py-2">
                        <div className="flex items-center gap-2">
                          <Link
                            href={`${localePath(locale, "/admin/categories")}?edit=${child.id}`}
                            className="text-[11px] font-medium text-brand hover:underline"
                          >
                            {t.common.edit}
                          </Link>
                          <form action={deleteCategoryAction}>
                            <input type="hidden" name="locale" value={locale} />
                            <input type="hidden" name="id" value={child.id} />
                            <button type="submit" className="text-muted hover:text-danger" aria-label={t.common.delete}>
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </form>
                        </div>
                      </td>
                    </tr>
                  ))}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
