import { Suspense } from "react";
import { redirect } from "next/navigation";
import { io } from "next/cache";
import { requireAuthenticatedUser } from "@/lib/auth/authorization";

function DashboardLoading() {
  return <main className="min-h-screen bg-slate-50 p-8 text-slate-600">Loading your dashboard...</main>;
}

async function RedirectByRole(): Promise<never> {
  await io();
  const user = await requireAuthenticatedUser();
  redirect(user.role === "ADMIN" ? "/admin/dashboard" : "/student/dashboard");
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<DashboardLoading />}>
      <RedirectByRole />
    </Suspense>
  );
}
