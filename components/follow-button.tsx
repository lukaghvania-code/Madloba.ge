"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { UserCheck, UserPlus } from "lucide-react";
import { followSellerAction } from "@/app/actions/public";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function FollowButton({
  sellerId,
  initialFollowing,
  authenticated,
  locale,
  followLabel,
  followingLabel,
}: {
  sellerId: string;
  initialFollowing: boolean;
  authenticated: boolean;
  locale: string;
  followLabel: string;
  followingLabel: string;
}) {
  const [following, setFollowing] = useState(initialFollowing);
  const [pending, startTransition] = useTransition();

  if (!authenticated) {
    return (
      <Link
        href={`/${locale}/login?next=${encodeURIComponent(`/${locale}/account?tab=following`)}`}
        className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
      >
        <UserPlus className="h-3.5 w-3.5" />
        {followLabel}
      </Link>
    );
  }

  return (
    <button
      type="button"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          const result = await followSellerAction(sellerId, locale);
          if (result.ok) setFollowing(Boolean(result.following));
        })
      }
      className={cn(buttonVariants({ variant: following ? "soft" : "outline", size: "sm" }))}
      aria-pressed={following}
    >
      {following ? <UserCheck className="h-3.5 w-3.5" /> : <UserPlus className="h-3.5 w-3.5" />}
      {following ? followingLabel : followLabel}
    </button>
  );
}
