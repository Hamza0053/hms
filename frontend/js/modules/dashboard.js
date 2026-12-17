import { api } from "../core/api.js";
import { initDashboardLayout } from "../core/sidebar.js";
import { renderStatCard } from "../core/ui.js";
import { escapeHtml, formatCurrency } from "../core/utils.js";

const ROLE_SUBTITLE = {
  admin: "Here's what's happening at your hospital today.",
  receptionist: "Manage patient registrations, appointments, and billing.",
  doctor: "Review your scheduled consultations and patient records.",
  patient: "Track your upcoming appointments, records, and invoices.",
};

function renderQuickLink(href, title, subtitle) {
  return `
    <a href="${href}" class="group flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4 transition hover:border-blue-300 hover:shadow-sm">
      <div>
        <p class="text-sm font-semibold text-slate-900 group-hover:text-blue-700">${escapeHtml(title)}</p>
        <p class="mt-0.5 text-xs text-slate-500">${escapeHtml(subtitle)}</p>
      </div>
      <span class="text-slate-400 group-hover:text-blue-600">→</span>
    </a>
  `;
}

export async function initDashboardPage() {
  const user = await initDashboardLayout();
  if (!user) return;

  const container = document.getElementById("main-content");
  const { stats } = await api.get("/api/dashboard/stats");

  let cardsHtml = "";
  let linksHtml = "";

  if (user.role === "admin") {
    cardsHtml = `
      ${renderStatCard({ title: "Total Patients", value: stats.totalPatients })}
      ${renderStatCard({ title: "Total Doctors", value: stats.totalDoctors })}
      ${renderStatCard({ title: "Today's Appointments", value: stats.todaysAppointments })}
      ${renderStatCard({ title: "Unpaid Bills", value: stats.unpaidBillsCount })}
    `;
    linksHtml = `
      ${renderQuickLink("/pages/dashboard/users.html", "Manage Staff & Users", "Create doctor, receptionist, or admin accounts")}
      ${renderQuickLink("/pages/dashboard/departments.html", "Departments", "Organize hospital clinical departments")}
      ${renderQuickLink("/pages/dashboard/reports.html", "Reports & Analytics", "Inspect revenue and appointment metrics")}
    `;
  } else if (user.role === "receptionist") {
    cardsHtml = `
      ${renderStatCard({ title: "Total Patients", value: stats.totalPatients })}
      ${renderStatCard({ title: "Today's Appointments", value: stats.todaysAppointments })}
      ${renderStatCard({ title: "Pending Confirmations", value: stats.pendingAppointments })}
      ${renderStatCard({ title: "Unpaid Bills", value: stats.unpaidBillsCount })}
    `;
    linksHtml = `
      ${renderQuickLink("/pages/dashboard/patients.html", "Patient Registry", "Register walk-in patients or update profiles")}
      ${renderQuickLink("/pages/dashboard/appointments.html", "Appointments", "Book, confirm, or reschedule visits")}
      ${renderQuickLink("/pages/dashboard/billing.html", "Billing & Payments", "Generate invoices and record payments")}
    `;
  } else if (user.role === "doctor") {
    cardsHtml = `
      ${renderStatCard({ title: "Today's Appointments", value: stats.todaysAppointments })}
      ${renderStatCard({ title: "Upcoming Appointments", value: stats.upcomingAppointments })}
      ${renderStatCard({ title: "Completed Consultations", value: stats.completedConsultations })}
    `;
    linksHtml = `
      ${renderQuickLink("/pages/dashboard/appointments.html", "My Appointments", "View schedule and start consultations")}
      ${renderQuickLink("/pages/dashboard/patients.html", "My Patients", "Review assigned patient histories")}
      ${renderQuickLink("/pages/dashboard/medical-records.html", "Medical Records", "View past diagnoses and prescriptions")}
    `;
  } else {
    cardsHtml = `
      ${renderStatCard({ title: "Upcoming Appointments", value: stats.upcomingAppointments })}
      ${renderStatCard({ title: "Medical Records", value: stats.totalMedicalRecords })}
      ${renderStatCard({ title: "Outstanding Balance", value: formatCurrency(stats.unpaidBalance) })}
    `;
    linksHtml = `
      ${renderQuickLink("/pages/dashboard/appointments.html", "My Appointments", "Book or manage upcoming visits")}
      ${renderQuickLink("/pages/dashboard/medical-records.html", "My Prescriptions", "View and print your clinical records")}
      ${renderQuickLink("/pages/dashboard/billing.html", "My Invoices", "Check bills and payment receipts")}
    `;
  }

  container.innerHTML = `
    <section class="relative overflow-hidden rounded-2xl border border-blue-100 bg-gradient-to-r from-[#dfeeff] via-[#eef5ff] to-white px-6 py-7 sm:px-8">
      <div class="relative z-10 max-w-xl space-y-2.5">
        <div class="inline-flex items-center gap-1.5 rounded-full bg-white/80 px-3 py-1 text-xs font-medium text-blue-700">
          <span>Welcome Back,</span>
        </div>
        <h1 class="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Welcome, ${escapeHtml(user.name)}</h1>
        <p class="text-sm text-slate-600">${escapeHtml(ROLE_SUBTITLE[user.role] || "")}</p>
      </div>
      <div class="pointer-events-none absolute bottom-0 right-0 hidden h-full md:block">
        <img src="/public/assets/images/dashboardwelcome.png" alt="City Care Hospital" class="h-full w-auto object-contain object-right-bottom opacity-90" />
      </div>
    </section>

    <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">${cardsHtml}</div>

    <div class="space-y-3">
      <h2 class="text-sm font-semibold uppercase tracking-wider text-slate-500">Quick Actions</h2>
      <div class="grid grid-cols-1 gap-4 md:grid-cols-3">${linksHtml}</div>
    </div>
  `;
}
