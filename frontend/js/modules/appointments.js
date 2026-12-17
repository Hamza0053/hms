import { api } from "../core/api.js";
import { confirmDialog, openModal, setModalPending } from "../core/modal.js";
import { showNotification } from "../core/notifications.js";
import { initDashboardLayout } from "../core/sidebar.js";
import { renderBadge, renderEmptyState, renderPageHeader, renderPagination } from "../core/ui.js";
import { escapeHtml, formatCurrency, formatDate, formatTime, getQueryParam } from "../core/utils.js";

const STATUS_BADGE = {
  pending: "warning",
  confirmed: "info",
  completed: "success",
  cancelled: "danger",
};

function openBookModal({ doctors, patients, showPatientSelect, onSaved }) {
  const doctorOptions = doctors
    .map(
      (d) =>
        `<option value="${d.id}">${escapeHtml(d.full_name)} — ${escapeHtml(d.department_name)} (${escapeHtml(formatCurrency(d.consultation_fee))})</option>`
    )
    .join("");

  const patientField = showPatientSelect
    ? `
      <div>
        <label class="mb-1 block text-sm font-medium text-slate-700">Patient</label>
        <select name="patientId" required class="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm">
          <option value="">Select patient</option>
          ${patients.map((p) => `<option value="${p.id}">${escapeHtml(p.patient_code)} — ${escapeHtml(p.full_name)}</option>`).join("")}
        </select>
      </div>
    `
    : "";

  openModal({
    title: "Book Appointment",
    description: "Schedule a new consultation slot.",
    size: "lg",
    contentHtml: `
      <form id="book-apt-form" class="space-y-4">
        <div id="apt-error" class="hidden rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"></div>
        ${patientField}
        <div>
          <label class="mb-1 block text-sm font-medium text-slate-700">Doctor</label>
          <select name="doctorId" required class="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm">
            <option value="">Select doctor</option>
            ${doctorOptions}
          </select>
        </div>
        <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label class="mb-1 block text-sm font-medium text-slate-700">Date</label>
            <input name="appointmentDate" type="date" required class="w-full rounded-md border border-slate-300 px-3 py-2 text-sm" />
          </div>
          <div>
            <label class="mb-1 block text-sm font-medium text-slate-700">Time</label>
            <input name="appointmentTime" type="time" required class="w-full rounded-md border border-slate-300 px-3 py-2 text-sm" />
          </div>
        </div>
        <div>
          <label class="mb-1 block text-sm font-medium text-slate-700">Reason for Visit</label>
          <textarea name="reason" rows="2" placeholder="Optional symptoms or reason..." class="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"></textarea>
        </div>
        <div class="flex justify-end gap-3 border-t border-slate-200 pt-4">
          <button type="button" id="apt-cancel" class="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">Cancel</button>
          <button type="submit" id="apt-submit" class="rounded-md bg-sky-700 px-4 py-2 text-sm font-medium text-white hover:bg-sky-800 disabled:opacity-50">Book Appointment</button>
        </div>
      </form>
    `,
    onMount: (body, close) => {
      const form = body.querySelector("#book-apt-form");
      const errBox = body.querySelector("#apt-error");
      const submitBtn = body.querySelector("#apt-submit");
      body.querySelector("#apt-cancel").addEventListener("click", () => close());

      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        errBox.classList.add("hidden");
        const fd = new FormData(form);
        setModalPending(true);
        submitBtn.disabled = true;
        submitBtn.textContent = "Booking...";

        try {
          await api.post("/api/appointments", {
            patientId: fd.get("patientId") ? Number(fd.get("patientId")) : undefined,
            doctorId: Number(fd.get("doctorId")),
            appointmentDate: String(fd.get("appointmentDate") || ""),
            appointmentTime: String(fd.get("appointmentTime") || ""),
            reason: String(fd.get("reason") || ""),
          });
          showNotification("Appointment booked successfully.");
          setModalPending(false);
          close();
          await onSaved();
        } catch (err) {
          setModalPending(false);
          submitBtn.disabled = false;
          submitBtn.textContent = "Book Appointment";
          errBox.textContent = err.message || "Failed to book appointment.";
          errBox.classList.remove("hidden");
        }
      });
    },
  });
}

function openRescheduleModal(apt, onSaved) {
  const dateVal = new Date(apt.appointment_date).toISOString().slice(0, 10);
  openModal({
    title: "Reschedule Appointment",
    description: `${apt.patient_name} with ${apt.doctor_name}`,
    size: "sm",
    contentHtml: `
      <form id="reschedule-form" class="space-y-4">
        <div id="res-error" class="hidden rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"></div>
        <div>
          <label class="mb-1 block text-sm font-medium text-slate-700">New Date</label>
          <input name="appointmentDate" type="date" required value="${escapeHtml(dateVal)}" class="w-full rounded-md border border-slate-300 px-3 py-2 text-sm" />
        </div>
        <div>
          <label class="mb-1 block text-sm font-medium text-slate-700">New Time</label>
          <input name="appointmentTime" type="time" required value="${escapeHtml(formatTime(apt.appointment_time))}" class="w-full rounded-md border border-slate-300 px-3 py-2 text-sm" />
        </div>
        <div class="flex justify-end gap-3 border-t border-slate-200 pt-4">
          <button type="button" id="res-cancel" class="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">Cancel</button>
          <button type="submit" id="res-submit" class="rounded-md bg-sky-700 px-4 py-2 text-sm font-medium text-white hover:bg-sky-800 disabled:opacity-50">Save</button>
        </div>
      </form>
    `,
    onMount: (body, close) => {
      const form = body.querySelector("#reschedule-form");
      const errBox = body.querySelector("#res-error");
      const submitBtn = body.querySelector("#res-submit");
      body.querySelector("#res-cancel").addEventListener("click", () => close());

      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        errBox.classList.add("hidden");
        const fd = new FormData(form);
        setModalPending(true);
        submitBtn.disabled = true;
        submitBtn.textContent = "Saving...";

        try {
          await api.patch(`/api/appointments/${apt.id}/reschedule`, {
            appointmentDate: String(fd.get("appointmentDate") || ""),
            appointmentTime: String(fd.get("appointmentTime") || ""),
          });
          showNotification("Appointment rescheduled.");
          setModalPending(false);
          close();
          await onSaved();
        } catch (err) {
          setModalPending(false);
          submitBtn.disabled = false;
          submitBtn.textContent = "Save";
          errBox.textContent = err.message || "Failed to reschedule.";
          errBox.classList.remove("hidden");
        }
      });
    },
  });
}

export async function initAppointmentsPage() {
  const user = await initDashboardLayout(["admin", "receptionist", "doctor", "patient"]);
  if (!user) return;

  const container = document.getElementById("main-content");
  const canBook = user.role === "admin" || user.role === "receptionist" || user.role === "patient";
  const showPatientSelect = user.role === "admin" || user.role === "receptionist";

  let state = {
    search: getQueryParam("search") || "",
    status: "",
    date: "",
    page: 1,
  };

  async function load() {
    const qs = new URLSearchParams({
      search: state.search,
      status: state.status,
      date: state.date,
      page: String(state.page),
    });

    const [{ appointments, total, page, totalPages }, docData, patData] = await Promise.all([
      api.get(`/api/appointments?${qs.toString()}`),
      canBook ? api.get("/api/doctors/options") : Promise.resolve({ doctors: [] }),
      showPatientSelect ? api.get("/api/patients/options") : Promise.resolve({ patients: [] }),
    ]);

    const bookBtnHtml = canBook
      ? `<button type="button" id="book-apt-btn" class="inline-flex items-center gap-1.5 rounded-md bg-sky-700 px-4 py-2 text-sm font-medium text-white hover:bg-sky-800">+ Book Appointment</button>`
      : "";

    let listHtml = "";
    if (appointments.length === 0) {
      listHtml = renderEmptyState({
        title: "No appointments found",
        description: "Adjust your filters or book a new appointment.",
        actionHtml: bookBtnHtml,
      });
    } else {
      const rowsHtml = appointments
        .map((apt) => {
          const canViewRecord = user.role !== "receptionist" && Boolean(apt.medical_record_id);
          let actionsHtml = "";

          if (apt.status === "completed" || apt.status === "cancelled") {
            actionsHtml = canViewRecord
              ? `<a href="/pages/dashboard/medical-record-detail.html?id=${apt.medical_record_id}" class="inline-flex rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50">View Prescription</a>`
              : `<span class="text-xs text-slate-400">No actions</span>`;
          } else if (user.role === "doctor") {
            actionsHtml = apt.medical_record_id
              ? `<a href="/pages/dashboard/medical-record-detail.html?id=${apt.medical_record_id}" class="inline-flex rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50">View Prescription</a>`
              : `<a href="/pages/dashboard/consultation.html?id=${apt.id}" class="inline-flex rounded-md bg-sky-700 px-2.5 py-1 text-xs font-medium text-white hover:bg-sky-800">Consult / Prescribe</a>`;
          } else if (user.role === "patient") {
            actionsHtml = `<button type="button" data-cancel-id="${apt.id}" class="rounded-md border border-red-200 bg-white px-2.5 py-1 text-xs font-medium text-red-600 hover:bg-red-50">Cancel</button>`;
          } else {
            actionsHtml = `
              <div class="inline-flex flex-wrap items-center justify-end gap-1.5">
                ${apt.status === "pending" ? `<button type="button" data-confirm-id="${apt.id}" class="rounded-md border border-sky-200 bg-sky-50 px-2.5 py-1 text-xs font-medium text-sky-700 hover:bg-sky-100">Confirm</button>` : ""}
                <button type="button" data-reschedule-id="${apt.id}" class="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50">Reschedule</button>
                <button type="button" data-cancel-id="${apt.id}" class="rounded-md border border-red-200 bg-white px-2.5 py-1 text-xs font-medium text-red-600 hover:bg-red-50">Cancel</button>
              </div>
            `;
          }

          return `
            <tr class="hover:bg-slate-50">
              <td class="px-6 py-3">
                <p class="font-medium text-slate-900">${escapeHtml(formatDate(apt.appointment_date))}</p>
                <p class="text-xs text-slate-500">${escapeHtml(formatTime(apt.appointment_time))}</p>
              </td>
              <td class="px-6 py-3">
                <p class="font-medium text-slate-900">${escapeHtml(apt.patient_name)}</p>
                <p class="font-mono text-xs text-slate-500">${escapeHtml(apt.patient_code)}</p>
              </td>
              <td class="px-6 py-3">
                <p class="font-medium text-slate-900">${escapeHtml(apt.doctor_name)}</p>
                <p class="text-xs text-slate-500">${escapeHtml(apt.department_name)}</p>
              </td>
              <td class="px-6 py-3 text-slate-600">${escapeHtml(apt.reason || "—")}</td>
              <td class="px-6 py-3 capitalize">${renderBadge(apt.status, STATUS_BADGE[apt.status] || "default")}</td>
              <td class="px-6 py-3 text-right">${actionsHtml}</td>
            </tr>
          `;
        })
        .join("");

      listHtml = `
        <div class="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div class="overflow-x-auto">
            <table class="w-full text-left text-sm">
              <thead class="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-600">
                <tr>
                  <th class="px-6 py-3">Date &amp; Time</th>
                  <th class="px-6 py-3">Patient</th>
                  <th class="px-6 py-3">Doctor</th>
                  <th class="px-6 py-3">Reason</th>
                  <th class="px-6 py-3">Status</th>
                  <th class="px-6 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-200">${rowsHtml}</tbody>
            </table>
          </div>
          ${renderPagination({ page, totalPages, total })}
        </div>
      `;
    }

    container.innerHTML = `
      ${renderPageHeader({
        title: "Appointments",
        description: "Schedule, confirm, reschedule, and track appointments.",
        actionHtml: bookBtnHtml,
      })}
      <div class="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <form id="apt-filter-form" class="flex flex-col gap-3 sm:flex-row">
          <input name="search" type="text" value="${escapeHtml(state.search)}" placeholder="Search by patient or doctor..." class="flex-1 rounded-md border border-slate-300 px-3 py-2 text-sm" />
          <select name="status" class="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm sm:w-44">
            <option value="">All Statuses</option>
            <option value="pending" ${state.status === "pending" ? "selected" : ""}>Pending</option>
            <option value="confirmed" ${state.status === "confirmed" ? "selected" : ""}>Confirmed</option>
            <option value="completed" ${state.status === "completed" ? "selected" : ""}>Completed</option>
            <option value="cancelled" ${state.status === "cancelled" ? "selected" : ""}>Cancelled</option>
          </select>
          <input name="date" type="date" value="${escapeHtml(state.date)}" class="rounded-md border border-slate-300 px-3 py-2 text-sm sm:w-44" />
          <button type="submit" class="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800">Filter</button>
        </form>
      </div>
      ${listHtml}
    `;

    const openBooking = () =>
      openBookModal({
        doctors: docData.doctors,
        patients: patData.patients,
        showPatientSelect,
        onSaved: load,
      });

    document.getElementById("book-apt-btn")?.addEventListener("click", openBooking);

    document.getElementById("apt-filter-form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      state.search = String(fd.get("search") || "");
      state.status = String(fd.get("status") || "");
      state.date = String(fd.get("date") || "");
      state.page = 1;
      load();
    });

    container.querySelectorAll("[data-page]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.page = Number(btn.dataset.page);
        load();
      });
    });

    container.querySelectorAll("[data-confirm-id]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const id = Number(btn.dataset.confirmId);
        try {
          await api.patch(`/api/appointments/${id}/status`, { status: "confirmed" });
          showNotification("Appointment confirmed.");
          await load();
        } catch (err) {
          showNotification(err.message || "Failed to confirm.", "error");
        }
      });
    });

    container.querySelectorAll("[data-reschedule-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const apt = appointments.find((a) => a.id === Number(btn.dataset.rescheduleId));
        if (apt) openRescheduleModal(apt, load);
      });
    });

    container.querySelectorAll("[data-cancel-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = Number(btn.dataset.cancelId);
        confirmDialog({
          title: "Cancel Appointment?",
          description: "Are you sure you want to cancel this appointment?",
          confirmLabel: "Cancel Appointment",
          onConfirm: async () => {
            await api.patch(`/api/appointments/${id}/status`, { status: "cancelled" });
            showNotification("Appointment cancelled.");
            await load();
          },
        });
      });
    });
  }

  await load();
}
