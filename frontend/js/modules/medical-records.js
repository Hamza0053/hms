import { api } from "../core/api.js";
import { openModal, setModalPending } from "../core/modal.js";
import { showNotification } from "../core/notifications.js";
import { initDashboardLayout, navigateTo } from "../core/sidebar.js";
import { renderBadge, renderEmptyState, renderPageHeader, renderPagination } from "../core/ui.js";
import { escapeHtml, formatDate, formatTime, getQueryParam } from "../core/utils.js";

function renderConsultationFormHtml({ lockedAppointmentId = null, consultable = [] }) {
  const aptField = lockedAppointmentId
    ? `<input type="hidden" name="appointmentId" value="${lockedAppointmentId}" />`
    : `
      <div>
        <label class="mb-1 block text-sm font-medium text-slate-700">Appointment</label>
        <select name="appointmentId" required class="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm">
          <option value="">Select pending/confirmed appointment</option>
          ${consultable
            .map(
              (a) =>
                `<option value="${a.appointment_id}">${escapeHtml(formatDate(a.appointment_date))} ${escapeHtml(formatTime(a.appointment_time))} — ${escapeHtml(a.patient_name)} (${escapeHtml(a.patient_code)})</option>`
            )
            .join("")}
        </select>
      </div>
    `;

  return `
    <form id="consultation-form" class="space-y-5">
      <div id="consult-error" class="hidden rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"></div>
      ${aptField}

      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label class="mb-1 block text-sm font-medium text-slate-700">Symptoms</label>
          <textarea name="symptoms" rows="3" required placeholder="Describe patient symptoms..." class="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"></textarea>
        </div>
        <div>
          <label class="mb-1 block text-sm font-medium text-slate-700">Diagnosis</label>
          <textarea name="diagnosis" rows="3" required placeholder="Primary clinical diagnosis..." class="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"></textarea>
        </div>
      </div>

      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label class="mb-1 block text-sm font-medium text-slate-700">Treatment Notes</label>
          <textarea name="treatmentNotes" rows="2" placeholder="Optional clinical notes..." class="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"></textarea>
        </div>
        <div>
          <label class="mb-1 block text-sm font-medium text-slate-700">Follow-up Date</label>
          <input name="followUpDate" type="date" class="w-full rounded-md border border-slate-300 px-3 py-2 text-sm" />
        </div>
      </div>

      <div class="space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-4">
        <div class="flex items-center justify-between">
          <div>
            <h3 class="text-sm font-semibold text-slate-900">Prescription Medications</h3>
            <p class="text-xs text-slate-500">Add one or more medications if required.</p>
          </div>
          <button type="button" id="add-med-row-btn" class="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50">+ Add Medication</button>
        </div>

        <div>
          <label class="mb-1 block text-xs font-medium text-slate-700">General Prescription Instructions</label>
          <input name="prescriptionInstructions" type="text" placeholder="e.g., Take after meals, drink plenty of water" class="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm" />
        </div>

        <div id="med-items-list" class="space-y-2"></div>
      </div>

      <div class="flex justify-end gap-3 border-t border-slate-200 pt-4">
        <button type="submit" id="consult-submit" class="rounded-md bg-sky-700 px-4 py-2 text-sm font-medium text-white hover:bg-sky-800 disabled:opacity-50">Save Consultation &amp; Complete</button>
      </div>
    </form>
  `;
}

function wireConsultationForm(rootEl, { onSuccess }) {
  const form = rootEl.querySelector("#consultation-form");
  const errBox = rootEl.querySelector("#consult-error");
  const submitBtn = rootEl.querySelector("#consult-submit");
  const itemsList = rootEl.querySelector("#med-items-list");
  const addBtn = rootEl.querySelector("#add-med-row-btn");

  function addMedicationRow() {
    const row = document.createElement("div");
    row.className = "grid grid-cols-1 gap-2 rounded-md border border-slate-200 bg-white p-3 sm:grid-cols-5";
    row.innerHTML = `
      <input data-field="medicationName" type="text" required placeholder="Medication" class="rounded-md border border-slate-300 px-2.5 py-1.5 text-xs" />
      <input data-field="dosage" type="text" required placeholder="Dosage (500mg)" class="rounded-md border border-slate-300 px-2.5 py-1.5 text-xs" />
      <input data-field="frequency" type="text" required placeholder="Frequency (Twice daily)" class="rounded-md border border-slate-300 px-2.5 py-1.5 text-xs" />
      <input data-field="duration" type="text" required placeholder="Duration (5 days)" class="rounded-md border border-slate-300 px-2.5 py-1.5 text-xs" />
      <div class="flex gap-1">
        <input data-field="notes" type="text" placeholder="Notes" class="w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-xs" />
        <button type="button" data-remove-med class="rounded-md border border-red-200 px-2 py-1 text-xs text-red-600 hover:bg-red-50">✕</button>
      </div>
    `;
    row.querySelector("[data-remove-med]").addEventListener("click", () => row.remove());
    itemsList.appendChild(row);
  }

  addBtn?.addEventListener("click", addMedicationRow);

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    errBox.classList.add("hidden");

    const fd = new FormData(form);
    const items = Array.from(itemsList.children)
      .map((row) => ({
        medicationName: row.querySelector('[data-field="medicationName"]').value.trim(),
        dosage: row.querySelector('[data-field="dosage"]').value.trim(),
        frequency: row.querySelector('[data-field="frequency"]').value.trim(),
        duration: row.querySelector('[data-field="duration"]').value.trim(),
        notes: row.querySelector('[data-field="notes"]').value.trim(),
      }))
      .filter((it) => it.medicationName || it.dosage || it.frequency || it.duration);

    setModalPending(true);
    submitBtn.disabled = true;
    submitBtn.textContent = "Saving...";

    try {
      const res = await api.post("/api/consultations", {
        appointmentId: Number(fd.get("appointmentId")),
        symptoms: String(fd.get("symptoms") || ""),
        diagnosis: String(fd.get("diagnosis") || ""),
        treatmentNotes: String(fd.get("treatmentNotes") || ""),
        followUpDate: String(fd.get("followUpDate") || ""),
        prescriptionInstructions: String(fd.get("prescriptionInstructions") || ""),
        items,
      });
      showNotification(res.message || "Consultation saved.");
      setModalPending(false);
      await onSuccess(res.medicalRecordId);
    } catch (err) {
      setModalPending(false);
      submitBtn.disabled = false;
      submitBtn.textContent = "Save Consultation & Complete";
      errBox.textContent = err.message || "Failed to save consultation.";
      errBox.classList.remove("hidden");
    }
  });
}

export async function initMedicalRecordsPage() {
  const user = await initDashboardLayout(["admin", "doctor", "patient"]);
  if (!user) return;

  const container = document.getElementById("main-content");
  let state = { search: "", page: 1 };

  async function load() {
    const qs = new URLSearchParams({ search: state.search, page: String(state.page) });
    const [{ records, total, page, totalPages }, pendingData] = await Promise.all([
      api.get(`/api/medical-records?${qs.toString()}`),
      user.role === "doctor" ? api.get("/api/consultations/pending") : Promise.resolve({ appointments: [] }),
    ]);

    const addBtnHtml =
      user.role === "doctor"
        ? `<button type="button" id="new-consult-btn" class="inline-flex items-center gap-1.5 rounded-md bg-sky-700 px-4 py-2 text-sm font-medium text-white hover:bg-sky-800">+ Record Consultation</button>`
        : "";

    let listHtml = "";
    if (records.length === 0) {
      listHtml = renderEmptyState({
        title: "No medical records found",
        description: "Consultation records and prescriptions will appear here.",
        actionHtml: addBtnHtml,
      });
    } else {
      const rowsHtml = records
        .map(
          (r) => `
          <tr class="hover:bg-slate-50">
            <td class="px-6 py-3 text-slate-700">${escapeHtml(formatDate(r.appointment_date))}</td>
            <td class="px-6 py-3">
              <p class="font-medium text-slate-900">${escapeHtml(r.patient_name)}</p>
              <p class="font-mono text-xs text-slate-500">${escapeHtml(r.patient_code)}</p>
            </td>
            <td class="px-6 py-3">
              <p class="font-medium text-slate-900">${escapeHtml(r.doctor_name)}</p>
              <p class="text-xs text-slate-500">${escapeHtml(r.department_name)}</p>
            </td>
            <td class="px-6 py-3 text-slate-700">${escapeHtml(r.diagnosis)}</td>
            <td class="px-6 py-3">${r.has_prescription ? renderBadge("Issued", "success") : renderBadge("None", "default")}</td>
            <td class="px-6 py-3 text-right">
              <a href="/pages/dashboard/medical-record-detail.html?id=${r.id}" class="inline-flex rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50">View</a>
            </td>
          </tr>
        `
        )
        .join("");

      listHtml = `
        <div class="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div class="overflow-x-auto">
            <table class="w-full text-left text-sm">
              <thead class="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-600">
                <tr>
                  <th class="px-6 py-3">Date</th>
                  <th class="px-6 py-3">Patient</th>
                  <th class="px-6 py-3">Doctor</th>
                  <th class="px-6 py-3">Diagnosis</th>
                  <th class="px-6 py-3">Prescription</th>
                  <th class="px-6 py-3 text-right">Action</th>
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
        title: "Medical Records & Prescriptions",
        description: "View clinical consultations, diagnoses, and prescriptions.",
        actionHtml: addBtnHtml,
      })}
      <div class="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <form id="records-filter-form" class="flex flex-col gap-3 sm:flex-row">
          <input name="search" type="text" value="${escapeHtml(state.search)}" placeholder="Search by patient, doctor, or diagnosis..." class="flex-1 rounded-md border border-slate-300 px-3 py-2 text-sm" />
          <button type="submit" class="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800">Search</button>
        </form>
      </div>
      ${listHtml}
    `;

    document.getElementById("new-consult-btn")?.addEventListener("click", () => {
      openModal({
        title: "Record Consultation & Prescription",
        description: "Complete an assigned appointment and issue a prescription.",
        size: "xl",
        contentHtml: renderConsultationFormHtml({ consultable: pendingData.appointments }),
        onMount: (body, close) => {
          wireConsultationForm(body, {
            onSuccess: async () => {
              close();
              await load();
            },
          });
        },
      });
    });

    document.getElementById("records-filter-form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      state.search = String(new FormData(e.target).get("search") || "");
      state.page = 1;
      load();
    });

    container.querySelectorAll("[data-page]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.page = Number(btn.dataset.page);
        load();
      });
    });
  }

  await load();
}

export async function initConsultationPage() {
  const user = await initDashboardLayout(["doctor"]);
  if (!user) return;

  const container = document.getElementById("main-content");
  const appointmentId = getQueryParam("id");
  if (!appointmentId) {
    container.innerHTML = `<p class="text-sm text-red-600">Missing appointment ID.</p>`;
    return;
  }

  const { appointment, priorHistory } = await api.get(`/api/consultations/appointment/${appointmentId}`);
  if (appointment.medical_record_id) {
    window.location.href = `/pages/dashboard/medical-record-detail.html?id=${appointment.medical_record_id}`;
    return;
  }

  const historyHtml =
    priorHistory.length === 0
      ? `<p class="text-sm text-slate-600">First visit — no previous consultations or prescriptions on file for this patient.</p>`
      : priorHistory
          .map(
            (rec) => `
          <div class="space-y-2.5 rounded-lg border border-slate-200 p-4">
            <div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
              <div>
                <p class="text-sm font-semibold text-slate-900">${escapeHtml(formatDate(rec.appointment_date))} — ${escapeHtml(rec.doctor_name)} (${escapeHtml(rec.department_name)})</p>
                <p class="text-xs text-slate-600">Diagnosis: ${escapeHtml(rec.diagnosis)}</p>
              </div>
              <a href="/pages/dashboard/medical-record-detail.html?id=${rec.id}" class="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50">View Full Record</a>
            </div>
            ${
              rec.prescription_id
                ? `<div class="rounded-md bg-slate-50 p-3 text-xs">
                    <p class="mb-1.5 font-semibold text-slate-800">Prescribed Medications${rec.prescription_instructions ? ` — ${escapeHtml(rec.prescription_instructions)}` : ""}</p>
                    <ul class="space-y-1 text-slate-700">${rec.items
                      .map(
                        (it) =>
                          `<li><span class="font-medium">${escapeHtml(it.medication_name)}</span> — ${escapeHtml(it.dosage)}, ${escapeHtml(it.frequency)}, ${escapeHtml(it.duration)}${it.notes ? ` (${escapeHtml(it.notes)})` : ""}</li>`
                      )
                      .join("")}</ul>
                  </div>`
                : `<p class="text-xs text-slate-500">No prescription issued on this visit.</p>`
            }
          </div>
        `
          )
          .join("");

  container.innerHTML = `
    ${renderPageHeader({
      title: `Consultation — ${appointment.patient_name}`,
      description: `${appointment.patient_code} · ${formatDate(appointment.appointment_date)} at ${formatTime(appointment.appointment_time)}`,
      actionHtml: `
        <div class="flex flex-wrap items-center gap-2">
          <a href="/pages/dashboard/patient-detail.html?id=${appointment.patient_id}" class="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">Patient Profile</a>
          <a href="/pages/dashboard/appointments.html" class="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">Back to Appointments</a>
        </div>
      `,
    })}

    <div class="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <div class="mb-4 flex items-center justify-between">
        <h2 class="text-base font-semibold text-slate-900">Patient Summary</h2>
        ${renderBadge(appointment.status, "info", "capitalize")}
      </div>
      <div class="grid grid-cols-1 gap-4 text-sm sm:grid-cols-4">
        <div><p class="text-slate-500">Gender</p><p class="font-medium capitalize text-slate-900">${escapeHtml(appointment.patient_gender || "—")}</p></div>
        <div><p class="text-slate-500">Date of Birth</p><p class="font-medium text-slate-900">${escapeHtml(formatDate(appointment.patient_dob))}</p></div>
        <div><p class="text-slate-500">Blood Group</p><p class="font-medium text-slate-900">${escapeHtml(appointment.patient_blood_group || "—")}</p></div>
        <div><p class="text-slate-500">Visit Reason</p><p class="font-medium text-slate-900">${escapeHtml(appointment.reason || "—")}</p></div>
      </div>
    </div>

    <div class="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <h2 class="mb-4 text-base font-semibold text-slate-900">Previous Prescription History (${priorHistory.length})</h2>
      <div class="space-y-4">${historyHtml}</div>
    </div>

    <div class="rounded-xl border border-slate-200 bg-white p-6 shadow-sm" id="consult-form-card">
      <h2 class="mb-4 text-base font-semibold text-slate-900">Record Consultation &amp; Prescription</h2>
      ${renderConsultationFormHtml({ lockedAppointmentId: appointment.id })}
    </div>
  `;

  wireConsultationForm(document.getElementById("consult-form-card"), {
    onSuccess: async (medicalRecordId) => {
      navigateTo(`/pages/dashboard/medical-record-detail.html?id=${medicalRecordId}`);
    },
  });
}

export async function initMedicalRecordDetailPage() {
  const user = await initDashboardLayout(["admin", "doctor", "patient"]);
  if (!user) return;

  const container = document.getElementById("main-content");
  const id = getQueryParam("id");
  if (!id) {
    container.innerHTML = `<p class="text-sm text-red-600">Missing medical record ID.</p>`;
    return;
  }

  const { record } = await api.get(`/api/medical-records/${id}`);

  const prescriptionHtml = !record.prescription_id
    ? `<p class="text-sm text-slate-600">No prescription was issued for this consultation.</p>`
    : `
      ${record.prescription_instructions ? `<p class="text-sm text-slate-700"><span class="font-medium">Instructions:</span> ${escapeHtml(record.prescription_instructions)}</p>` : ""}
      ${
        record.items.length === 0
          ? `<p class="text-sm text-slate-600">No medications listed.</p>`
          : `<div class="overflow-x-auto"><table class="w-full text-left text-sm"><thead class="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-600"><tr><th class="px-4 py-2.5">Medication</th><th class="px-4 py-2.5">Dosage</th><th class="px-4 py-2.5">Frequency</th><th class="px-4 py-2.5">Duration</th><th class="px-4 py-2.5">Notes</th></tr></thead><tbody class="divide-y divide-slate-200">${record.items
              .map(
                (it) =>
                  `<tr><td class="px-4 py-2.5 font-medium text-slate-900">${escapeHtml(it.medication_name)}</td><td class="px-4 py-2.5 text-slate-700">${escapeHtml(it.dosage)}</td><td class="px-4 py-2.5 text-slate-700">${escapeHtml(it.frequency)}</td><td class="px-4 py-2.5 text-slate-700">${escapeHtml(it.duration)}</td><td class="px-4 py-2.5 text-slate-600">${escapeHtml(it.notes || "—")}</td></tr>`
              )
              .join("")}</tbody></table></div>`
      }
    `;

  container.innerHTML = `
    ${renderPageHeader({
      title: `Consultation Record #${record.id}`,
      description: `${record.patient_name} (${record.patient_code}) · ${formatDate(record.appointment_date)}`,
      actionHtml: `
        <div class="flex flex-wrap items-center gap-2 print:hidden">
          <button type="button" id="print-rx-btn" class="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">Print Prescription</button>
          ${user.role !== "patient" ? `<a href="/pages/dashboard/patient-detail.html?id=${record.patient_id}" class="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">View Patient</a>` : ""}
          <a href="/pages/dashboard/medical-records.html" class="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">Back to Records</a>
        </div>
      `,
    })}

    <div class="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-4 text-sm">
      <h2 class="text-base font-semibold text-slate-900">Clinical Notes</h2>
      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <p class="text-slate-500">Patient</p>
          <p class="font-medium text-slate-900">${escapeHtml(record.patient_name)} (${escapeHtml(record.patient_code)})</p>
          <p class="text-xs capitalize text-slate-500">${escapeHtml(record.patient_gender || "—")} · DOB: ${escapeHtml(formatDate(record.patient_dob))}</p>
        </div>
        <div>
          <p class="text-slate-500">Doctor</p>
          <p class="font-medium text-slate-900">${escapeHtml(record.doctor_name)}</p>
          <p class="text-xs text-slate-500">${escapeHtml(record.doctor_specialization)} (${escapeHtml(record.doctor_qualification)}) · ${escapeHtml(record.department_name)}</p>
        </div>
        <div>
          <p class="text-slate-500">Appointment</p>
          <p class="font-medium text-slate-900">${escapeHtml(formatDate(record.appointment_date))} ${escapeHtml(formatTime(record.appointment_time))}</p>
        </div>
        <div>
          <p class="text-slate-500">Follow-up Date</p>
          <p class="font-medium text-slate-900">${escapeHtml(formatDate(record.follow_up_date))}</p>
        </div>
      </div>

      <div class="border-t border-slate-100 pt-4">
        <p class="text-slate-500">Symptoms</p>
        <p class="mt-1 whitespace-pre-wrap text-slate-900">${escapeHtml(record.symptoms)}</p>
      </div>
      <div>
        <p class="text-slate-500">Diagnosis</p>
        <p class="mt-1 whitespace-pre-wrap font-medium text-slate-900">${escapeHtml(record.diagnosis)}</p>
      </div>
      ${record.treatment_notes ? `<div><p class="text-slate-500">Treatment Notes</p><p class="mt-1 whitespace-pre-wrap text-slate-900">${escapeHtml(record.treatment_notes)}</p></div>` : ""}
    </div>

    <div class="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
      <h2 class="text-base font-semibold text-slate-900">Prescription</h2>
      ${prescriptionHtml}
    </div>
  `;

  document.getElementById("print-rx-btn")?.addEventListener("click", () => window.print());
}
