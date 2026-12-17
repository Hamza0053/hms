import { api } from "../core/api.js";
import { initDashboardLayout } from "../core/sidebar.js";
import { renderPageHeader, renderStatCard } from "../core/ui.js";
import { escapeHtml, formatCurrency } from "../core/utils.js";

async function ensureChartJs() {
  if (typeof window.Chart !== "undefined") return;
  await new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://cdn.jsdelivr.net/npm/chart.js@4.4.7/dist/chart.umd.min.js";
    script.onload = resolve;
    script.onerror = reject;
    document.head.appendChild(script);
  });
}

function renderBarChart(canvasId, labels, values, label, color) {
  const canvas = document.getElementById(canvasId);
  if (!canvas || typeof window.Chart === "undefined") return;

  new window.Chart(canvas, {
    type: "bar",
    data: {
      labels,
      datasets: [
        {
          label,
          data: values,
          backgroundColor: color,
          borderRadius: 4,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        y: { beginAtZero: true, ticks: { precision: 0 } },
      },
    },
  });
}

export async function initReportsPage() {
  const user = await initDashboardLayout(["admin"]);
  if (!user) return;

  const container = document.getElementById("main-content");
  await ensureChartJs();
  const { summary, byStatus, byDepartment, monthlyRevenue } = await api.get("/api/reports");

  const deptRows = byDepartment
    .map(
      (d) => `
      <tr class="hover:bg-slate-50">
        <td class="px-6 py-3 font-medium text-slate-900">${escapeHtml(d.department)}</td>
        <td class="px-6 py-3 text-slate-700">${d.appointments}</td>
        <td class="px-6 py-3 text-slate-700">${escapeHtml(formatCurrency(d.revenue))}</td>
      </tr>
    `
    )
    .join("");

  container.innerHTML = `
    ${renderPageHeader({
      title: "Reports & Analytics",
      description: "Hospital operational and financial summary.",
    })}

    <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      ${renderStatCard({ title: "Revenue Collected", value: formatCurrency(summary.totalRevenueCollected) })}
      ${renderStatCard({ title: "Outstanding Balance", value: formatCurrency(summary.totalOutstanding) })}
      ${renderStatCard({ title: "Total Appointments", value: summary.totalAppointments })}
      ${renderStatCard({ title: "Registered Patients", value: summary.totalPatients })}
    </div>

    <div class="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <div class="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 class="mb-4 text-base font-semibold text-slate-900">Appointments by Status</h2>
        ${byStatus.length === 0 ? `<p class="py-12 text-center text-sm text-slate-500">No appointment data yet.</p>` : `<div class="h-72"><canvas id="chart-status"></canvas></div>`}
      </div>
      <div class="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 class="mb-4 text-base font-semibold text-slate-900">Appointments by Department</h2>
        ${byDepartment.length === 0 ? `<p class="py-12 text-center text-sm text-slate-500">No department data yet.</p>` : `<div class="h-72"><canvas id="chart-department"></canvas></div>`}
      </div>
      <div class="rounded-xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2">
        <h2 class="mb-4 text-base font-semibold text-slate-900">Monthly Revenue Collected (Last 6 Months)</h2>
        ${monthlyRevenue.length === 0 ? `<p class="py-12 text-center text-sm text-slate-500">No payment data recorded in the last 6 months.</p>` : `<div class="h-72"><canvas id="chart-monthly"></canvas></div>`}
      </div>
    </div>

    <div class="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <div class="border-b border-slate-200 px-6 py-4">
        <h2 class="text-base font-semibold text-slate-900">Department Breakdown</h2>
      </div>
      <div class="overflow-x-auto">
        <table class="w-full text-left text-sm">
          <thead class="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-600">
            <tr>
              <th class="px-6 py-3">Department</th>
              <th class="px-6 py-3">Appointments</th>
              <th class="px-6 py-3">Revenue Collected</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-200">${deptRows}</tbody>
        </table>
      </div>
    </div>
  `;

  if (byStatus.length > 0) {
    renderBarChart(
      "chart-status",
      byStatus.map((r) => r.status),
      byStatus.map((r) => r.count),
      "Appointments",
      "#0369a1"
    );
  }
  if (byDepartment.length > 0) {
    renderBarChart(
      "chart-department",
      byDepartment.map((r) => r.department),
      byDepartment.map((r) => r.appointments),
      "Appointments",
      "#0f766e"
    );
  }
  if (monthlyRevenue.length > 0) {
    renderBarChart(
      "chart-monthly",
      monthlyRevenue.map((r) => r.month),
      monthlyRevenue.map((r) => r.revenue),
      "Revenue (PKR)",
      "#0284c7"
    );
  }
}
