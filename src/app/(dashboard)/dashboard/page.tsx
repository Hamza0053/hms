import Image from "next/image";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  BarChart3,
  CalendarDays,
  CreditCard,
  FileText,
  Stethoscope,
  UserPlus,
  Users,
  Zap,
} from "lucide-react";
import { StatCard } from "@/components/shared/stat-card";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { requirePageAuth } from "@/lib/rbac";
import { formatCurrency } from "@/lib/utils";
import {
  getAdminOverviewStats,
  getDoctorOverviewStats,
  getPatientOverviewStats,
  getReceptionistOverviewStats,
} from "@/modules/dashboard/queries";
import type { UserRole } from "@/types/database";

const ROLE_SUBTITLE: Record<UserRole, string> = {
  admin: "Here's what's happening at your hospital today.",
  receptionist: "Manage patient registrations, appointments, and billing.",
  doctor: "Review your scheduled consultations and patient records.",
  patient: "Track your upcoming appointments, records, and invoices.",
};

export default async function DashboardHomePage() {
  const user = await requirePageAuth();

  return (
    <div className="space-y-6">
      {/* Hero Welcome Banner */}
      <section className="relative overflow-hidden rounded-2xl border border-blue-100 bg-gradient-to-r from-[#dfeeff] via-[#eef5ff] to-white px-6 py-7 sm:px-8">
        <div className="relative z-10 max-w-xl space-y-2.5">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-white/80 px-3 py-1 text-xs font-medium text-blue-700">
            <Activity className="h-3.5 w-3.5" />
            <span>Welcome Back,</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Welcome, {user.name}
          </h1>
          <p className="text-sm text-slate-600">{ROLE_SUBTITLE[user.role]}</p>
        </div>

        {/* Hospital Welcome Banner Image */}
        <div className="pointer-events-none absolute bottom-0 right-0 hidden h-full [mask-image:linear-gradient(to_right,transparent_0%,black_28%,black_100%)] md:block">
          <Image
            src="/dashboardwelcome.png"
            alt="City Care Hospital"
            width={640}
            height={180}
            priority
            className="h-full w-auto object-contain object-right-bottom"
          />
        </div>
      </section>

      {user.role === "admin" && <AdminDashboardSection />}
      {user.role === "receptionist" && <ReceptionistDashboardSection />}
      {user.role === "doctor" && <DoctorDashboardSection userId={user.id} />}
      {user.role === "patient" && <PatientDashboardSection userId={user.id} />}
    </div>
  );
}

async function AdminDashboardSection() {
  const stats = await getAdminOverviewStats();
  return (
    <>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Patients"
          value={stats.totalPatients}
          subtitle="Registered in system"
          icon={Users}
          accent="blue"
        />
        <StatCard
          title="Total Doctors"
          value={stats.totalDoctors}
          subtitle="Active clinical staff"
          icon={Stethoscope}
          accent="emerald"
        />
        <StatCard
          title="Today's Appointments"
          value={stats.todaysAppointments}
          subtitle="Scheduled for today"
          icon={CalendarDays}
          accent="violet"
        />
        <StatCard
          title="Open Bills"
          value={stats.unpaidBillsCount}
          subtitle="Unpaid or partially paid"
          icon={CreditCard}
          accent="amber"
        />
      </div>

      <Card className="relative overflow-hidden border-slate-200/80">
        <CardHeader className="flex flex-row items-center justify-between border-b-0 pb-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <Zap className="h-4 w-4 text-amber-500" />
            <span>Quick Actions</span>
          </CardTitle>
          <Link
            href="/dashboard/reports"
            className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:underline"
          >
            <span>View All</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </CardHeader>
        <CardContent className="relative z-10 flex flex-wrap gap-3 pt-2">
          <Link
            href="/dashboard/users"
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-700"
          >
            <Users className="h-4 w-4" />
            <span>Manage Users &amp; Staff</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            href="/dashboard/patients"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/80 px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100"
          >
            <UserPlus className="h-4 w-4 text-slate-500" />
            <span>Add Patient</span>
          </Link>
          <Link
            href="/dashboard/appointments"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/80 px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100"
          >
            <CalendarDays className="h-4 w-4 text-slate-500" />
            <span>Book Appointment</span>
          </Link>
          <Link
            href="/dashboard/reports"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/80 px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100"
          >
            <BarChart3 className="h-4 w-4 text-slate-500" />
            <span>View Reports</span>
          </Link>
        </CardContent>
      </Card>
    </>
  );
}

async function ReceptionistDashboardSection() {
  const stats = await getReceptionistOverviewStats();
  return (
    <>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Patients"
          value={stats.totalPatients}
          subtitle="Registered in system"
          icon={Users}
          accent="blue"
        />
        <StatCard
          title="Today's Appointments"
          value={stats.todaysAppointments}
          subtitle="Scheduled for today"
          icon={CalendarDays}
          accent="emerald"
        />
        <StatCard
          title="Pending Confirmation"
          value={stats.pendingAppointments}
          subtitle="Awaiting confirmation"
          icon={CalendarDays}
          accent="violet"
        />
        <StatCard
          title="Open Bills"
          value={stats.unpaidBillsCount}
          subtitle="Unpaid or partially paid"
          icon={CreditCard}
          accent="amber"
        />
      </div>

      <Card className="border-slate-200/80">
        <CardHeader className="border-b-0 pb-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <Zap className="h-4 w-4 text-amber-500" />
            <span>Quick Actions</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3 pt-2">
          <Link
            href="/dashboard/appointments"
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700"
          >
            <CalendarDays className="h-4 w-4" />
            <span>Manage Appointments</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            href="/dashboard/patients"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/80 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100"
          >
            <UserPlus className="h-4 w-4 text-slate-500" />
            <span>Patients</span>
          </Link>
          <Link
            href="/dashboard/billing"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/80 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100"
          >
            <CreditCard className="h-4 w-4 text-slate-500" />
            <span>Billing &amp; Payments</span>
          </Link>
        </CardContent>
      </Card>
    </>
  );
}

async function DoctorDashboardSection({ userId }: { userId: number }) {
  const stats = await getDoctorOverviewStats(userId);
  return (
    <>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          title="Today's Appointments"
          value={stats.todaysAppointments}
          subtitle="Assigned for today"
          icon={CalendarDays}
          accent="blue"
        />
        <StatCard
          title="Upcoming Appointments"
          value={stats.upcomingAppointments}
          subtitle="Pending or confirmed"
          icon={Stethoscope}
          accent="emerald"
        />
        <StatCard
          title="Completed Consultations"
          value={stats.completedConsultations}
          subtitle="Recorded consultations"
          icon={FileText}
          accent="violet"
        />
      </div>

      <Card className="border-slate-200/80">
        <CardHeader className="border-b-0 pb-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <Zap className="h-4 w-4 text-amber-500" />
            <span>Quick Actions</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3 pt-2">
          <Link
            href="/dashboard/appointments"
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700"
          >
            <CalendarDays className="h-4 w-4" />
            <span>View My Appointments</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            href="/dashboard/medical-records"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/80 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100"
          >
            <FileText className="h-4 w-4 text-slate-500" />
            <span>Medical Records</span>
          </Link>
        </CardContent>
      </Card>
    </>
  );
}

async function PatientDashboardSection({ userId }: { userId: number }) {
  const stats = await getPatientOverviewStats(userId);
  return (
    <>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          title="Upcoming Appointments"
          value={stats.upcomingAppointments}
          subtitle="Pending or confirmed"
          icon={CalendarDays}
          accent="blue"
        />
        <StatCard
          title="Medical Records"
          value={stats.totalMedicalRecords}
          subtitle="Consultations & prescriptions"
          icon={FileText}
          accent="emerald"
        />
        <StatCard
          title="Outstanding Balance"
          value={formatCurrency(stats.unpaidBalance)}
          subtitle="Open invoice balance"
          icon={CreditCard}
          accent="amber"
        />
      </div>

      <Card className="border-slate-200/80">
        <CardHeader className="border-b-0 pb-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <Zap className="h-4 w-4 text-amber-500" />
            <span>Quick Actions</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3 pt-2">
          <Link
            href="/dashboard/appointments"
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700"
          >
            <CalendarDays className="h-4 w-4" />
            <span>Book Appointment</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            href="/dashboard/medical-records"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/80 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100"
          >
            <FileText className="h-4 w-4 text-slate-500" />
            <span>My Records</span>
          </Link>
          <Link
            href="/dashboard/billing"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/80 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100"
          >
            <CreditCard className="h-4 w-4 text-slate-500" />
            <span>My Bills</span>
          </Link>
        </CardContent>
      </Card>
    </>
  );
}
