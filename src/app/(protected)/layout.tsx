import { requireUser } from "@/lib/supabase/require-user";
import { LogoutButton } from "@/components/auth/logout-button";
import Link from "next/link";

export default async function ProtectedLayout({ children }: { children: React.ReactNode }) {
  await requireUser();
  return (
    <div className="min-h-screen">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-6 py-5">
          <Link href="/dashboard" className="text-lg font-bold text-indigo-700">Kanban Board</Link>
          <LogoutButton />
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-6 py-12">{children}</main>
    </div>
  );
}
