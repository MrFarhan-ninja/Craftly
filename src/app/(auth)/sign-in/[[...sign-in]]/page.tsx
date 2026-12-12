// update by Alpha: isolate Clerk's runtime pathname read during prerendering.
import { Suspense } from "react";
import { SignIn } from '@clerk/nextjs'

export default function Page() {
  return (
    <Suspense
      fallback={
        <div className="h-[420px] w-full max-w-[400px] animate-pulse rounded-xl bg-muted" />
      }
    >
      {/* update by Alpha: link Clerk's sign-in flow to the local sign-up route. */}
      <SignIn signUpUrl="/sign-up" withSignUp />
    </Suspense>
  );
}
