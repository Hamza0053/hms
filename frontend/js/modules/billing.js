import { api } from "../core/api.js";
import { openModal, setModalPending } from "../core/modal.js";
import { showNotification } from "../core/notifications.js";
import { initDashboardLayout } from "../core/sidebar.js";
import { renderBadge, renderEmptyState, renderPageHeader, renderPagination } from "../core/ui.js";
import { escapeHtml, formatCurrency, formatDate, getQueryParam } from "../core/utils.js";

const BILL_STATUS_BADGE = {
  unpaid: "danger",
  partially_paid: "warning",
  paid: "success",
};

function openGenerateBillModal(appointments, onSaved) {
  const options = appointments
    .map(
      (a) =>
        `<option value="${a.appointment_id}">${escapeHtml(formatDate(a.appointment_date))} — ${escapeHtml(a.patient_name)} (${escapeHtml(a.patient_code)}) · ${escapeHtml(a.doctor_name)} (${escapeHtml(formatCurrency(a.consultation_fee))})</option>`
    )
    .join("");

  openModal({
    title: "Generate Bill",
    description: "Create an invoice for a confirmed or completed appointment.",
    size: "lg",
    contentHtml: `
      <form id="generate-bill-form" class="space-y-4">
        <div id="bill-error" class="hidden rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"></div>
        <div>
          <label class="mb-1 block text-sm font-medium text-slate-700">Billable Appointment</label>
          <select name="appointmentId" required class="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm">
            <option value="">Select appointment</option>
            ${options}
          </select>
        </div>
        <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label class="mb-1 block text-sm font-medium text-slate-700">Additional Charges (PKR)</label>
            <input name="additionalCharges" type="number" min="0" step="0.01" value="0" class="w-full rounded-md border border-slate-300 px-3 py-2 text-sm" />
          </div>
          <div>
            <label class="mb-1 block text-sm font-medium text-slate-700">Discount (PKR)</label>
            <input name="discount" type="number" min="0" step="0.01" value="0" class="w-full rounded-md border border-slate-300 px-3 py-2 text-sm" />
          </div>
        </div>
        <div class="flex justify-end gap-3 border-t border-slate-200 pt-4">
          <button type="button" id="bill-cancel" class="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">Cancel</button>
          <button type="submit" id="bill-submit" class="rounded-md bg-sky-700 px-4 py-2 text-sm font-medium text-white hover:bg-sky-800 disabled:opacity-50">Generate Invoice</button>
        </div>
      </form>
    `,
    onMount: (body, close) => {
      const form = body.querySelector("#generate-bill-form");
      const errBox = body.querySelector("#bill-error");
      const submitBtn = body.querySelector("#bill-submit");
      body.querySelector("#bill-cancel").addEventListener("click", () => close());

      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        errBox.classList.add("hidden");
        const fd = new FormData(form);
        setModalPending(true);
        submitBtn.disabled = true;
        submitBtn.textContent = "Generating...";
        try {
          const res = await api.post("/api/bills", {
            appointmentId: Number(fd.get("appointmentId")),
            additionalCharges: Number(fd.get("additionalCharges") || 0),
            discount: Number(fd.get("discount") || 0),
          });
          showNotification(res.message || "Bill generated.");
          setModalPending(false);
          close();
          await onSaved();
        } catch (err) {
          setModalPending(false);
          submitBtn.disabled = false;
          submitBtn.textContent = "Generate Invoice";
          errBox.textContent = err.message || "Failed to generate bill.";
          errBox.classList.remove("hidden");
        }
      });
    },
  });
}

function openRecordPaymentModal(billId, remainingBalance, onSaved) {
  openModal({
    title: "Record Payment",
    description: `Remaining balance: ${formatCurrency(remainingBalance)}`,
    size: "md",
    contentHtml: `
      <form id="record-payment-form" class="space-y-4">
        <div id="pay-error" class="hidden rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"></div>
        <div>
          <label class="mb-1 block text-sm font-medium text-slate-700">Amount (PKR)</label>
          <input name="amount" type="number" min="0.01" max="${remainingBalance}" step="0.01" required value="${remainingBalance}" class="w-full rounded-md border border-slate-300 px-3 py-2 text-sm" />
        </div>
        <div>
          <label class="mb-1 block text-sm font-medium text-slate-700">Payment Method</label>
          <select name="paymentMethod" required class="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm">
            <option value="cash">Cash</option>
            <option value="card">Card</option>
            <option value="bank_transfer">Bank Transfer</option>
          </select>
        </div>
        <div>
          <label class="mb-1 block text-sm font-medium text-slate-700">Reference Number</label>
          <input name="referenceNumber" type="text" placeholder="Optional receipt / transaction ref" class="w-full rounded-md border border-slate-300 px-3 py-2 text-sm" />
        </div>
        <div>
          <label class="mb-1 block text-sm font-medium text-slate-700">Notes</label>
          <textarea name="notes" rows="2" class="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"></textarea>
        </div>
        <div class="flex justify-end gap-3 border-t border-slate-200 pt-4">
          <button type="button" id="pay-cancel" class="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">Cancel</button>
          <button type="submit" id="pay-submit" class="rounded-md bg-sky-700 px-4 py-2 text-sm font-medium text-white hover:bg-sky-800 disabled:opacity-50">Record Payment</button>
        </div>
      </form>
    `,
    onMount: (body, close) => {
      const form = body.querySelector("#record-payment-form");
      const errBox = body.querySelector("#pay-error");
      const submitBtn = body.querySelector("#pay-submit");
      body.querySelector("#pay-cancel").addEventListener("click", () => close());

      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        errBox.classList.add("hidden");
        const fd = new FormData(form);
        setModalPending(true);
        submitBtn.disabled = true;
        submitBtn.textContent = "Recording...";
        try {
          const res = await api.post(`/api/bills/${billId}/payments`, {
            amount: Number(fd.get("amount")),
            paymentMethod: String(fd.get("paymentMethod") || "cash"),
            referenceNumber: String(fd.get("referenceNumber") || ""),
            notes: String(fd.get("notes") || ""),
          });
          showNotification(res.message || "Payment recorded.");
          setModalPending(false);
          close();
          await onSaved();
        } catch (err) {
          setModalPending(false);
          submitBtn.disabled = false;
          submitBtn.textContent = "Record Payment";
          errBox.textContent = err.message || "Failed to record payment.";
          errBox.classList.remove("hidden");
        }
      });
    },
  });
}

export async function initBillingPage() {
  const user = await initDashboardLayout(["admin", "receptionist", "patient"]);
  if (!user) return;

  const container = document.getElementById("main-content");
  const canManage = user.role === "admin" || user.role === "receptionist";
  let state = { search: "", status: "", page: 1 };

  async function load() {
    const qs = new URLSearchParams({
      search: state.search,
      status: state.status,
      page: String(state.page),
    });
    const [{ bills, total, page, totalPages }, billableData] = await Promise.all([
      api.get(`/api/bills?${qs.toString()}`),
      canManage ? api.get("/api/bills/billable-appointments") : Promise.resolve({ appointments: [] }),
    ]);

    const addBtnHtml = canManage
      ? `<button type="button" id="gen-bill-btn" class="inline-flex items-center gap-1.5 rounded-md bg-sky-700 px-4 py-2 text-sm font-medium text-white hover:bg-sky-800">+ Generate Bill</button>`
      : "";

    let listHtml = "";
    if (bills.length === 0) {
      listHtml = renderEmptyState({
        title: "No bills found",
        description: "Invoices will appear here once generated.",
        actionHtml: addBtnHtml,
      });
    } else {
      const rowsHtml = bills
        .map(
          (b) => `
          <tr class="hover:bg-slate-50">
            <td class="px-6 py-3 font-mono text-xs font-medium text-slate-800">${escapeHtml(b.bill_number)}</td>
            <td class="px-6 py-3">
              <p class="font-medium text-slate-900">${escapeHtml(b.patient_name)}</p>
              <p class="font-mono text-xs text-slate-500">${escapeHtml(b.patient_code)}</p>
            </td>
            <td class="px-6 py-3 text-slate-700">${escapeHtml(b.doctor_name)}</td>
            <td class="px-6 py-3 font-medium text-slate-900">${escapeHtml(formatCurrency(b.total_amount))}</td>
            <td class="px-6 py-3 text-slate-700">${escapeHtml(formatCurrency(b.paid_amount))}</td>
            <td class="px-6 py-3 capitalize">${renderBadge(b.status.replace("_", " "), BILL_STATUS_BADGE[b.status] || "default")}</td>
            <td class="px-6 py-3 text-right">
              <a href="/pages/dashboard/bill-detail.html?id=${b.id}" class="inline-flex rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50">View</a>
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
                  <th class="px-6 py-3">Invoice #</th>
                  <th class="px-6 py-3">Patient</th>
                  <th class="px-6 py-3">Doctor</th>
                  <th class="px-6 py-3">Total</th>
                  <th class="px-6 py-3">Paid</th>
                  <th class="px-6 py-3">Status</th>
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
        title: "Billing & Payments",
        description: "Generate invoices, record payments, and view receipts.",
        actionHtml: addBtnHtml,
      })}
      <div class="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <form id="billing-filter-form" class="flex flex-col gap-3 sm:flex-row">
          <input name="search" type="text" value="${escapeHtml(state.search)}" placeholder="Search by invoice #, patient name, or code..." class="flex-1 rounded-md border border-slate-300 px-3 py-2 text-sm" />
          <select name="status" class="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm sm:w-48">
            <option value="">All Statuses</option>
            <option value="unpaid" ${state.status === "unpaid" ? "selected" : ""}>Unpaid</option>
            <option value="partially_paid" ${state.status === "partially_paid" ? "selected" : ""}>Partially Paid</option>
            <option value="paid" ${state.status === "paid" ? "selected" : ""}>Paid</option>
          </select>
          <button type="submit" class="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800">Filter</button>
        </form>
      </div>
      ${listHtml}
    `;

    document.getElementById("gen-bill-btn")?.addEventListener("click", () => {
      openGenerateBillModal(billableData.appointments, load);
    });

    document.getElementById("billing-filter-form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      state.search = String(fd.get("search") || "");
      state.status = String(fd.get("status") || "");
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

export async function initBillDetailPage() {
  const user = await initDashboardLayout(["admin", "receptionist", "patient"]);
  if (!user) return;

  const container = document.getElementById("main-content");
  const id = getQueryParam("id");
  if (!id) {
    container.innerHTML = `<p class="text-sm text-red-600">Missing bill ID.</p>`;
    return;
  }

  const canManage = user.role === "admin" || user.role === "receptionist";

  async function load() {
    const { bill } = await api.get(`/api/bills/${id}`);
    const remaining = Number((Number(bill.total_amount) - Number(bill.paid_amount)).toFixed(2));

    const paymentsHtml =
      bill.payments.length === 0
        ? `<p class="text-sm text-slate-600">No payments recorded yet.</p>`
        : `<div class="overflow-x-auto"><table class="w-full text-left text-sm"><thead class="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-600"><tr><th class="px-4 py-2.5">Date</th><th class="px-4 py-2.5">Amount</th><th class="px-4 py-2.5">Method</th><th class="px-4 py-2.5">Reference</th><th class="px-4 py-2.5">Notes</th></tr></thead><tbody class="divide-y divide-slate-200">${bill.payments
            .map(
              (p) =>
                `<tr><td class="px-4 py-2.5 text-slate-700">${escapeHtml(formatDate(p.paid_at))}</td><td class="px-4 py-2.5 font-medium text-slate-900">${escapeHtml(formatCurrency(p.amount))}</td><td class="px-4 py-2.5 capitalize text-slate-700">${escapeHtml(p.payment_method.replace("_", " "))}</td><td class="px-4 py-2.5 text-slate-600">${escapeHtml(p.reference_number || "—")}</td><td class="px-4 py-2.5 text-slate-600">${escapeHtml(p.notes || "—")}</td></tr>`
            )
            .join("")}</tbody></table></div>`;

    container.innerHTML = `
      ${renderPageHeader({
        title: `Invoice ${bill.bill_number}`,
        description: `${bill.patient_name} (${bill.patient_code}) · Issued ${formatDate(bill.created_at)}`,
        actionHtml: `
          <div class="flex flex-wrap items-center gap-2 print:hidden">
            ${canManage && bill.status !== "paid" && remaining > 0 ? `<button type="button" id="record-pay-btn" class="rounded-md bg-sky-700 px-3 py-2 text-sm font-medium text-white hover:bg-sky-800">Record Payment</button>` : ""}
            <button type="button" id="print-receipt-btn" class="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">Print Receipt</button>
            <a href="/pages/dashboard/billing.html" class="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">Back to Billing</a>
          </div>
        `,
      })}

      <div class="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
        <div class="flex items-center justify-between">
          <h2 class="text-base font-semibold text-slate-900">Invoice Summary</h2>
          ${renderBadge(bill.status.replace("_", " "), BILL_STATUS_BADGE[bill.status] || "default", "capitalize")}
        </div>
        <div class="grid grid-cols-1 gap-4 text-sm sm:grid-cols-3">
          <div><p class="text-slate-500">Doctor</p><p class="font-medium text-slate-900">${escapeHtml(bill.doctor_name)} (${escapeHtml(bill.department_name)})</p></div>
          <div><p class="text-slate-500">Appointment Date</p><p class="font-medium text-slate-900">${escapeHtml(formatDate(bill.appointment_date))}</p></div>
          <div><p class="text-slate-500">Consultation Fee</p><p class="font-medium text-slate-900">${escapeHtml(formatCurrency(bill.consultation_fee))}</p></div>
          <div><p class="text-slate-500">Additional Charges</p><p class="font-medium text-slate-900">${escapeHtml(formatCurrency(bill.additional_charges))}</p></div>
          <div><p class="text-slate-500">Discount</p><p class="font-medium text-slate-900">${escapeHtml(formatCurrency(bill.discount))}</p></div>
          <div><p class="text-slate-500">Total Amount</p><p class="font-bold text-slate-900">${escapeHtml(formatCurrency(bill.total_amount))}</p></div>
          <div><p class="text-slate-500">Paid Amount</p><p class="font-medium text-emerald-700">${escapeHtml(formatCurrency(bill.paid_amount))}</p></div>
          <div><p class="text-slate-500">Remaining Balance</p><p class="font-bold text-red-700">${escapeHtml(formatCurrency(remaining))}</p></div>
        </div>
      </div>

      <div class="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
        <h2 class="text-base font-semibold text-slate-900">Payment History</h2>
        ${paymentsHtml}
      </div>
    `;

    document.getElementById("print-receipt-btn")?.addEventListener("click", () => window.print());
    document.getElementById("record-pay-btn")?.addEventListener("click", () => {
      openRecordPaymentModal(bill.id, remaining, load);
    });
  }

  await load();
}
