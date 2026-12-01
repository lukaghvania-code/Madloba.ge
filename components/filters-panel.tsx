import { SlidersHorizontal, X } from "lucide-react";
import Link from "next/link";
import { REGIONS } from "@/lib/locations";
import { AVAILABILITY, ITEM_CONDITIONS } from "@/lib/constants";
import { Input, Select, Label } from "@/components/ui/input";
import { buttonVariants } from "@/components/ui/button";
import type { CategoryNode } from "@/lib/data/catalog";
import type { Dictionary } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export type FilterValues = {
  q?: string;
  category?: string;
  region?: string;
  brand?: string;
  min?: string;
  max?: string;
  availability?: string;
  condition?: string;
  inStock?: string;
  sort?: string;
  featured?: string;
};

type Props = {
  action: string;
  locale: string;
  t: Dictionary;
  categories: CategoryNode[];
  values: FilterValues;
  brands?: string[];
  hidden?: Record<string, string>;
  showCategory?: boolean;
  clearHref: string;
};

function Fields({ action, locale, t, categories, values, brands = [], hidden, showCategory, clearHref }: Props) {
  return (
    <form action={action} method="get" className="space-y-4">
      {hidden
        ? Object.entries(hidden).map(([key, value]) => (
            <input key={key} type="hidden" name={key} value={value} />
          ))
        : null}
      {values.q ? <input type="hidden" name="q" value={values.q} /> : null}

      {showCategory ? (
        <div>
          <Label htmlFor="filter-category">{t.search.category}</Label>
          <Select id="filter-category" name="category" defaultValue={values.category ?? ""}>
            <option value="">{t.search.anyCategory}</option>
            {categories.map((category) =>
              category.children.length ? (
                <optgroup key={category.id} label={category.name}>
                  <option value={category.slug}>
                    {category.name} — {t.common.all}
                  </option>
                  {category.children.map((child) => (
                    <option key={child.id} value={child.slug}>
                      {child.name}
                    </option>
                  ))}
                </optgroup>
              ) : (
                <option key={category.id} value={category.slug}>
                  {category.name}
                </option>
              ),
            )}
          </Select>
        </div>
      ) : null}

      <div>
        <Label htmlFor="filter-region">{t.search.location}</Label>
        <Select id="filter-region" name="region" defaultValue={values.region ?? ""}>
          <option value="">{t.search.anyLocation}</option>
          {REGIONS.map((region) => (
            <option key={region.slug} value={region.slug}>
              {region.names[locale as "ka" | "en" | "ru"] ?? region.names.en}
            </option>
          ))}
        </Select>
      </div>

      <div>
        <Label>{t.search.priceRange}</Label>
        <div className="flex items-center gap-2">
          <Input
            name="min"
            type="number"
            inputMode="numeric"
            min={0}
            placeholder={t.search.priceMin}
            defaultValue={values.min ?? ""}
            className="h-10"
          />
          <span className="text-muted">–</span>
          <Input
            name="max"
            type="number"
            inputMode="numeric"
            min={0}
            placeholder={t.search.priceMax}
            defaultValue={values.max ?? ""}
            className="h-10"
          />
        </div>
      </div>

      {brands.length ? (
        <div>
          <Label htmlFor="filter-brand">{t.sellerDash.listingBrand}</Label>
          <Select id="filter-brand" name="brand" defaultValue={values.brand ?? ""}>
            <option value="">{t.common.all}</option>
            {brands.map((brand) => (
              <option key={brand} value={brand}>
                {brand}
              </option>
            ))}
          </Select>
        </div>
      ) : null}

      <div>
        <Label htmlFor="filter-availability">{t.search.availability}</Label>
        <Select id="filter-availability" name="availability" defaultValue={values.availability ?? ""}>
          <option value="">{t.common.all}</option>
          {AVAILABILITY.map((value) => (
            <option key={value} value={value}>
              {(t.availability as Record<string, string>)[value]}
            </option>
          ))}
        </Select>
      </div>

      <div>
        <Label htmlFor="filter-condition">{t.search.condition}</Label>
        <Select id="filter-condition" name="condition" defaultValue={values.condition ?? ""}>
          <option value="">{t.common.all}</option>
          {ITEM_CONDITIONS.map((value) => (
            <option key={value} value={value}>
              {(t.conditions as Record<string, string>)[value]}
            </option>
          ))}
        </Select>
      </div>

      <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-line bg-canvas px-3 py-2.5 text-[13px]">
        <input
          type="checkbox"
          name="inStock"
          value="1"
          defaultChecked={values.inStock === "1"}
          className="h-4 w-4 rounded border-line text-brand"
        />
        {(t.availability as Record<string, string>).in_stock ?? t.search.availability}
      </label>

      {values.sort ? <input type="hidden" name="sort" value={values.sort} /> : null}

      <div className="flex items-center gap-2 pt-1">
        <button type="submit" className={cn(buttonVariants({ variant: "primary" }), "flex-1")}>
          {t.search.applyFilters}
        </button>
        <Link
          href={clearHref}
          className={cn(buttonVariants({ variant: "outline", size: "icon" }), "shrink-0")}
          aria-label={t.search.clearAll}
          title={t.search.clearAll}
        >
          <X className="h-4 w-4" />
        </Link>
      </div>
    </form>
  );
}

export function FiltersPanel(props: Props) {
  return (
    <>
      <aside className="sticky top-40 hidden lg:block">
        <div className="rounded-2xl border border-line bg-surface p-4 shadow-card">
          <div className="mb-3 flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-brand" aria-hidden="true" />
            <h2 className="text-[13px] font-semibold">{props.t.search.filtersTitle}</h2>
          </div>
          <Fields {...props} />
        </div>
      </aside>

      <details className="group rounded-2xl border border-line bg-surface lg:hidden">
        <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 text-sm font-medium [&::-webkit-details-marker]:hidden">
          <span className="flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-brand" aria-hidden="true" />
            {props.t.search.filtersTitle}
          </span>
          <span className="text-[12px] text-muted group-open:hidden">{props.t.common.apply}</span>
        </summary>
        <div className="border-t border-line p-4">
          <Fields {...props} />
        </div>
      </details>
    </>
  );
}
