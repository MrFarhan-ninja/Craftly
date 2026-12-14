import { Suspense } from "react";
import { SignUp } from "@clerk/nextjs";

export default function Page() {
  return (
    <Suspense
      fallback={
        <div className="h-[420px] w-full max-w-[400px] animate-pulse rounded-xl bg-muted" />
      }
    >
      {/* update by Alpha: provide Clerk sign-up and a route back to sign-in. */}
      {/* update by Alpha: send new accounts to the signed-in builder dashboard. */}
      <SignUp signInUrl="/sign-in" fallbackRedirectUrl="/dashboard" />
    </Suspense>
  );
}
