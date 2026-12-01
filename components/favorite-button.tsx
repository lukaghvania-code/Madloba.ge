"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { Heart } from "lucide-react";
import { toggleFavoriteAction } from "@/app/actions/public";
import { cn } from "@/lib/utils";

export function FavoriteButton({
  listingId,
  initialSaved,
  authenticated,
  locale,
  label,
  className,
}: {
  listingId: string;
  initialSaved: boolean;
  authenticated: boolean;
  locale: string;
  label: string;
  className?: string;
}) {
  const [saved, setSaved] = useState(initialSaved);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState(false);

  if (!authenticated) {
    return (
      <Link
        href={`/${locale}/login?next=${encodeURIComponent(`/${locale}/account?tab=favorites`)}`}
        aria-label={label}
        title={label}
        className={cn(
          "grid h-9 w-9 place-items-center rounded-full bg-surface/95 text-ink shadow-sm ring-1 ring-black/5 backdrop-blur transition hover:scale-105",
          className,
        )}
      >
        <Heart className="h-[18px] w-[18px]" />
      </Link>
    );
  }

  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={saved}
      title={error ? "Could not save" : label}
      disabled={pending}
      onClick={() => {
        setError(false);
        startTransition(async () => {
          const result = await toggleFavoriteAction(listingId, locale);
          if (result.ok) setSaved(Boolean(result.saved));
          else setError(true);
        });
      }}
      className={cn(
        "grid h-9 w-9 place-items-center rounded-full bg-surface/95 text-ink shadow-sm ring-1 ring-black/5 backdrop-blur transition hover:scale-105",
        className,
      )}
    >
      <Heart
        className={cn(
          "h-[18px] w-[18px] transition",
          saved ? "fill-danger text-danger" : "text-ink",
        )}
      />
    </button>
  );
}
