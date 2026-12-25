import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Card } from "@/components/ui";
import { openInvite } from "@/lib/invites";
import { withArticle } from "@/lib/presets";
import { getSettings } from "@/lib/settings";
import { JoinForm } from "./JoinForm";

export const metadata: Metadata = { title: "Join your team" };

export default async function JoinPage({ params }: PageProps<"/join/[token]">) {
  await connection();
  const { token } = await params;
  const [invite, settings] = await Promise.all([openInvite(token), getSettings()]);
  return (
    <main className="mx-auto max-w-md px-4 py-10">
      {invite ? (
        <>
          <div className="mb-6">
            <p className="text-sm font-semibold text-brand-700">{settings.companyName}</p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight">Create your login</h1>
            <p className="mt-2 text-sm text-slate-600">
              You&apos;re joining as {invite.role === "manager" ? "a manager" : withArticle(settings.member.toLowerCase())}. From now
              on you log in with your mobile number and this PIN.
            </p>
          </div>
          <JoinForm token={token} name={invite.name ?? ""} />
        </>
      ) : (
        <Card>
          <h1 className="text-lg font-bold">This invite link doesn&apos;t work</h1>
          <p className="mt-2 text-sm text-slate-600">
            It has been used, cancelled or has expired. Ask your manager to send you a new one. If you already made your
            login, just log in.
          </p>
          <Link href="/login" className="mt-4 inline-block text-sm font-semibold text-brand-800 underline">
            Go to log in
          </Link>
        </Card>
      )}
    </main>
  );
}
