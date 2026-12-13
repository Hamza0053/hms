import { RegisterForm } from "@/modules/auth/components/register-form";

export default function RegisterPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12">
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="mb-6 text-center">
          <h1 className="text-2xl font-semibold text-slate-900">
            Patient Registration
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Create your patient portal account
          </p>
        </div>

        <RegisterForm />
      </div>
    </main>
  );
}
