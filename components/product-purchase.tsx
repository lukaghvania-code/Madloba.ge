"use client";

import { useState } from "react";
import { Zap } from "lucide-react";
import { buyNowAction } from "@/app/actions/cart";
import { AddToCartButton } from "@/components/add-to-cart-button";
import { Button } from "@/components/ui/button";
import { formatPrice } from "@/lib/utils";

export function ProductPurchase({
  listingId,
  locale,
  price,
  currency,
  stock,
  labels,
}: {
  listingId: string;
  locale: string;
  price: number | null;
  currency: string;
  stock: number;
  labels: {
    quantity: string;
    add: string;
    adding: string;
    added: string;
    viewCart: string;
    buyNow: string;
    outOfStock: string;
  };
}) {
  const max = Math.min(20, Math.max(1, stock));
  const [quantity, setQuantity] = useState(1);
  const soldOut = stock <= 0;

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3">
        <label htmlFor="product-quantity" className="text-[12px] font-medium text-muted">
          {labels.quantity}
        </label>
        <div className="flex h-10 items-center rounded-full border border-line bg-surface">
          <button
            type="button"
            onClick={() => setQuantity((value) => Math.max(1, value - 1))}
            disabled={soldOut || quantity <= 1}
            className="grid h-10 w-9 place-items-center rounded-l-full text-ink transition hover:bg-brand-soft disabled:opacity-40"
            aria-label="-"
          >
            −
          </button>
          <input
            id="product-quantity"
            type="number"
            min={1}
            max={max}
            value={quantity}
            onChange={(event) => {
              const next = Number(event.target.value);
              setQuantity(Number.isFinite(next) ? Math.max(1, Math.min(max, Math.trunc(next))) : 1);
            }}
            className="h-10 w-12 border-x border-line bg-transparent text-center text-[13px] tabular-nums outline-none"
          />
          <button
            type="button"
            onClick={() => setQuantity((value) => Math.min(max, value + 1))}
            disabled={soldOut || quantity >= max}
            className="grid h-10 w-9 place-items-center rounded-r-full text-ink transition hover:bg-brand-soft disabled:opacity-40"
            aria-label="+"
          >
            +
          </button>
        </div>
        {price !== null ? (
          <span className="ml-auto text-[13px] text-muted">
            {formatPrice(price * quantity, currency, locale)}
          </span>
        ) : null}
      </div>

      <AddToCartButton
        listingId={listingId}
        locale={locale}
        quantity={quantity}
        disabled={soldOut}
        disabledLabel={labels.outOfStock}
        size="md"
        labels={labels}
      />

      <form action={buyNowAction}>
        <input type="hidden" name="listing_id" value={listingId} />
        <input type="hidden" name="locale" value={locale} />
        <input type="hidden" name="quantity" value={quantity} />
        <Button type="submit" variant="accent" size="md" disabled={soldOut} className="w-full">
          <Zap className="h-4 w-4" aria-hidden="true" />
          {labels.buyNow}
        </Button>
      </form>
    </div>
  );
}
