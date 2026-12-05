import { Suspense } from "react";
import { Logo } from "@/components/store/logo";
import { SignInForm } from "./sign-in-form";

export const metadata = { title: "Sign in" };

export default function AdminSignInPage() {
  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex justify-center">
          <Logo compact />
        </div>
        <div className="rounded-lg border border-line bg-white p-6">
          <Suspense fallback={<div className="h-64" aria-busy="true" />}>
            <SignInForm />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
