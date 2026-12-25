import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getSessionUser, hasAnyUser } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { SiteMap } from "@/components/SiteMap";
import { PasskeyLogin } from "@/components/PasskeyLogin";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "Log in" };

export default async function LoginPage() {
  await connection();
  if (!(await hasAnyUser())) redirect("/setup");
  if (await getSessionUser()) redirect("/");
  const { companyName } = await getSettings();
  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center px-4 py-10">
      <div className="relative mb-4 overflow-hidden rounded-3xl bg-brand-900 px-5 pt-28 pb-5 text-white">
        <SiteMap className="absolute inset-0 h-full w-full text-brand-200" />
        <h1 className="relative text-3xl font-extrabold tracking-tight text-balance">{companyName}</h1>
        <p className="relative mt-1 text-sm text-brand-200">Log in with your phone number and PIN</p>
      </div>
      <div className="space-y-3">
        <PasskeyLogin />
        <LoginForm />
      </div>
      <p className="mt-6 text-center text-xs text-slate-500">
        New to the team? Open the invite link your manager sent you to make your login.
        <br />
        Forgot your PIN? Ask your manager to reset it.
        <br />
        Manager and can&apos;t get in?{" "}
        <Link href="/recover" className="font-semibold text-slate-700 underline">
          Use the setup code
        </Link>
      </p>
    </main>
  );
}
