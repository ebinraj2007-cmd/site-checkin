import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { hasAnyUser } from "@/lib/auth";
import { setupCode } from "@/lib/setup-code";
import { SetupForm } from "./SetupForm";

export const metadata: Metadata = { title: "Create account" };

export default async function SetupPage() {
  await connection();
  if (await hasAnyUser()) redirect("/login");
  return (
    <main className="mx-auto max-w-md px-4 py-10">
      <div className="mb-6">
        <p className="text-sm font-semibold text-brand-700">Step 1 of 2</p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight">Create your account</h1>
        <p className="mt-2 text-sm text-slate-600">
          You&apos;ll be the manager. Next we&apos;ll ask a few questions about your company and set the app up to match.
        </p>
      </div>
      <SetupForm needsCode={!!setupCode()} />
    </main>
  );
}
