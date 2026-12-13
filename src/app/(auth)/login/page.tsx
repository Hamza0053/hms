import { LoginForm } from "@/modules/auth/components/login-form";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ registered?: string }>;
}) {
  const params = await searchParams;
  const registered = params.registered === "1";

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12">
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="mb-6 text-center">
          <h1 className="text-2xl font-semibold text-slate-900">
            Hospital Management System
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Sign in to access your portal
          </p>
        </div>

        <LoginForm registered={registered} />
      </div>
    </main>
  );
}
