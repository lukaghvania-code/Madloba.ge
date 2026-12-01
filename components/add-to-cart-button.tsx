"use client";

import { useActionState } from "react";
import Link from "next/link";
import { Check, ShoppingCart } from "lucide-react";
import { addToCartAction } from "@/app/actions/cart";
import { Button } from "@/components/ui/button";
import type { ActionState } from "@/lib/validation";
import { cn } from "@/lib/utils";

const initial: ActionState = { ok: false };

export function AddToCartButton({
  listingId,
  locale,
  labels,
  quantity = 1,
  disabled = false,
  disabledLabel,
  size = "sm",
  className,
}: {
  listingId: string;
  locale: string;
  labels: { add: string; adding: string; added: string; viewCart: string };
  quantity?: number;
  disabled?: boolean;
  disabledLabel?: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const [state, action, pending] = useActionState(addToCartAction, initial);

  if (disabled) {
    return (
      <Button type="button" size={size} variant="outline" disabled className={cn("w-full", className)}>
        {disabledLabel ?? labels.add}
      </Button>
    );
  }

  return (
    <div className={cn("space-y-1", className)}>
      <form action={action}>
        <input type="hidden" name="listing_id" value={listingId} />
        <input type="hidden" name="locale" value={locale} />
        <input type="hidden" name="quantity" value={quantity} />
        <Button
          type="submit"
          size={size}
          variant={state.ok ? "soft" : "primary"}
          disabled={pending}
          className="w-full"
        >
          {pending ? (
            <>{labels.adding}</>
          ) : state.ok ? (
            <>
              <Check className="h-4 w-4" aria-hidden="true" /> {labels.added}
            </>
          ) : (
            <>
              <ShoppingCart className="h-4 w-4" aria-hidden="true" /> {labels.add}
            </>
          )}
        </Button>
      </form>
      {state.ok ? (
        <Link
          href={`/${locale}/cart`}
          className="block text-center text-[11px] font-medium text-brand hover:underline"
        >
          {labels.viewCart}
        </Link>
      ) : null}
      {state.error ? (
        <p role="alert" className="text-[11px] leading-4 text-danger">
          {state.error}
        </p>
      ) : null}
    </div>
  );
}
