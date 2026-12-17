import { escapeHtml } from "./utils.js";

const SIZE_CLASSES = {
  sm: "max-w-sm",
  md: "max-w-md",
  lg: "max-w-lg",
  xl: "max-w-2xl",
};

let activeModalClose = null;
let modalPending = false;

export function setModalPending(pending) {
  modalPending = Boolean(pending);
}

export function closeModal() {
  if (modalPending) return;
  if (activeModalClose) {
    activeModalClose();
    activeModalClose = null;
  }
}

export function openModal({
  title,
  description = "",
  contentHtml,
  size = "md",
  onMount,
}) {
  closeModal();

  const overlay = document.createElement("div");
  overlay.id = "hms-modal-overlay";
  overlay.className =
    "fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 overflow-y-auto";

  const widthClass = SIZE_CLASSES[size] || SIZE_CLASSES.md;
  overlay.innerHTML = `
    <div class="relative w-full ${widthClass} rounded-xl border border-slate-200 bg-white shadow-xl" role="dialog" aria-modal="true">
      <div class="flex items-start justify-between border-b border-slate-200 px-6 py-4">
        <div>
          <h2 class="text-lg font-semibold text-slate-900">${escapeHtml(title)}</h2>
          ${description ? `<p class="mt-0.5 text-sm text-slate-500">${escapeHtml(description)}</p>` : ""}
        </div>
        <button type="button" data-modal-close aria-label="Close" class="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600">
          <svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
        </button>
      </div>
      <div id="hms-modal-body" class="p-6 max-h-[80vh] overflow-y-auto">
        ${contentHtml}
      </div>
    </div>
  `;

  function handleKeyDown(e) {
    if (e.key === "Escape") {
      closeModal();
    }
  }

  function cleanup() {
    modalPending = false;
    window.removeEventListener("keydown", handleKeyDown);
    overlay.remove();
  }

  activeModalClose = cleanup;

  overlay.addEventListener("mousedown", (e) => {
    if (e.target === overlay) {
      closeModal();
    }
  });
  overlay
    .querySelector("[data-modal-close]")
    ?.addEventListener("click", () => closeModal());
  window.addEventListener("keydown", handleKeyDown);

  document.body.appendChild(overlay);
  if (typeof onMount === "function") {
    onMount(overlay.querySelector("#hms-modal-body"), closeModal);
  }
}

export function confirmDialog({
  title,
  description,
  confirmLabel = "Confirm",
  variant = "danger",
  onConfirm,
}) {
  const confirmClass =
    variant === "danger"
      ? "bg-red-600 text-white hover:bg-red-700"
      : "bg-sky-700 text-white hover:bg-sky-800";

  openModal({
    title,
    size: "sm",
    contentHtml: `
      <div class="space-y-4">
        <p class="text-sm text-slate-600">${escapeHtml(description)}</p>
        <div id="confirm-error" class="hidden rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"></div>
        <div class="flex justify-end gap-3 pt-2">
          <button type="button" id="confirm-cancel" class="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">Cancel</button>
          <button type="button" id="confirm-submit" class="rounded-md px-4 py-2 text-sm font-medium ${confirmClass} disabled:opacity-50">${escapeHtml(confirmLabel)}</button>
        </div>
      </div>
    `,
    onMount: (body, close) => {
      const cancelBtn = body.querySelector("#confirm-cancel");
      const submitBtn = body.querySelector("#confirm-submit");
      const errBox = body.querySelector("#confirm-error");

      cancelBtn.addEventListener("click", () => close());
      submitBtn.addEventListener("click", async () => {
        setModalPending(true);
        submitBtn.disabled = true;
        cancelBtn.disabled = true;
        submitBtn.textContent = "Processing...";
        errBox.classList.add("hidden");
        try {
          await onConfirm();
          setModalPending(false);
          close();
        } catch (err) {
          setModalPending(false);
          submitBtn.disabled = false;
          cancelBtn.disabled = false;
          submitBtn.textContent = confirmLabel;
          errBox.textContent = err.message || "Operation failed.";
          errBox.classList.remove("hidden");
        }
      });
    },
  });
}
