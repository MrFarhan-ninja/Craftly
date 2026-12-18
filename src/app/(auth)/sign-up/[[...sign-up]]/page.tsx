import { Suspense } from "react";
import { SignUp } from "@clerk/nextjs";

export default function Page() {
  return (
    <Suspense
      fallback={
        <div className="h-[420px] w-full max-w-[400px] animate-pulse rounded-xl bg-muted" />
      }
    >
      
      <SignUp signInUrl="/sign-in" fallbackRedirectUrl="/dashboard" />
    </Suspense>
  );
}
