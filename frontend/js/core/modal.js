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

export function openLoginDetailsModal({
  name,
  role,
  email,
  isActive = true,
  hasAccount = true,
  canResetPassword = false,
  onResetPassword,
}) {
  const statusBadge = !hasAccount
    ? `<span class="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">No Portal Login</span>`
    : isActive
      ? `<span class="inline-flex items-center rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-800">Active</span>`
      : `<span class="inline-flex items-center rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-medium text-red-800">Inactive</span>`;

  openModal({
    title: `Login Details — ${name}`,
    description: `Portal account credentials (${role}).`,
    size: "md",
    contentHtml: `
      <div class="space-y-4 text-sm">
        <div class="rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-2.5">
          <div class="flex items-center justify-between">
            <span class="text-slate-500">Account Status</span>
            ${statusBadge}
          </div>
          <div class="flex items-center justify-between gap-2">
            <span class="text-slate-500">Role</span>
            <span class="font-medium uppercase text-slate-900">${escapeHtml(role)}</span>
          </div>
          <div class="border-t border-slate-200 pt-2.5">
            <p class="text-xs font-medium text-slate-500">Login Email</p>
            ${
              hasAccount && email
                ? `<div class="mt-1 flex items-center justify-between gap-2">
                     <code id="login-detail-email" class="rounded bg-white px-2.5 py-1.5 font-mono text-xs font-semibold text-slate-900 border border-slate-200 flex-1 truncate">${escapeHtml(email)}</code>
                     <button type="button" id="copy-email-btn" class="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100">Copy</button>
                   </div>`
                : `<p class="mt-1 text-xs text-slate-600">This walk-in patient does not have a portal login account.</p>`
            }
          </div>
        </div>

        ${
          hasAccount
            ? `<div class="rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-800">
                 Passwords are securely encrypted in the database and cannot be viewed.
                 ${canResetPassword ? "You can set a new shareable password below." : ""}
               </div>`
            : ""
        }

        ${
          hasAccount && canResetPassword && typeof onResetPassword === "function"
            ? `
          <form id="reset-password-form" class="space-y-3 border-t border-slate-200 pt-4">
            <div id="reset-pw-error" class="hidden rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"></div>
            <div>
              <div class="mb-1 flex items-center justify-between">
                <label for="new-user-password" class="block text-xs font-medium text-slate-700">Set New Password (min 6 chars)</label>
                <button type="button" id="fill-default-pw" class="text-xs font-medium text-sky-700 hover:underline">Use 12345678</button>
              </div>
              <input id="new-user-password" name="password" type="text" required minlength="6" placeholder="Enter new password to share" class="w-full rounded-md border border-slate-300 px-3 py-2 text-sm" />
            </div>
            <div class="flex justify-end gap-2">
              <button type="submit" id="reset-pw-submit" class="rounded-md bg-sky-700 px-3.5 py-2 text-xs font-medium text-white hover:bg-sky-800 disabled:opacity-50">Set &amp; Show Credentials</button>
            </div>
          </form>

          <div id="shareable-creds-box" class="hidden rounded-lg border border-emerald-200 bg-emerald-50 p-4 space-y-2">
            <p class="text-xs font-semibold text-emerald-900">Ready to Share with User</p>
            <p class="font-mono text-xs text-emerald-800">Email: <span id="share-email"></span></p>
            <p class="font-mono text-xs text-emerald-800">Password: <span id="share-password"></span></p>
            <button type="button" id="copy-both-btn" class="mt-1 rounded-md border border-emerald-300 bg-white px-2.5 py-1 text-xs font-medium text-emerald-800 hover:bg-emerald-100">Copy Email &amp; Password</button>
          </div>
        `
            : ""
        }

        <div class="flex justify-end border-t border-slate-200 pt-3">
          <button type="button" id="login-detail-close" class="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">Close</button>
        </div>
      </div>
    `,
    onMount: (body, close) => {
      body.querySelector("#login-detail-close")?.addEventListener("click", () => close());

      const copyEmailBtn = body.querySelector("#copy-email-btn");
      copyEmailBtn?.addEventListener("click", async () => {
        if (!email) return;
        await navigator.clipboard?.writeText(email).catch(() => {});
        copyEmailBtn.textContent = "Copied!";
        setTimeout(() => {
          copyEmailBtn.textContent = "Copy";
        }, 1500);
      });

      const fillBtn = body.querySelector("#fill-default-pw");
      const pwInput = body.querySelector("#new-user-password");
      fillBtn?.addEventListener("click", () => {
        if (pwInput) pwInput.value = "12345678";
      });

      const form = body.querySelector("#reset-password-form");
      const errBox = body.querySelector("#reset-pw-error");
      const submitBtn = body.querySelector("#reset-pw-submit");
      const shareBox = body.querySelector("#shareable-creds-box");

      form?.addEventListener("submit", async (e) => {
        e.preventDefault();
        errBox.classList.add("hidden");
        const newPw = String(pwInput?.value || "");
        setModalPending(true);
        submitBtn.disabled = true;
        submitBtn.textContent = "Updating...";

        try {
          const result = await onResetPassword(newPw);
          const finalEmail = result?.email || email;
          body.querySelector("#share-email").textContent = finalEmail;
          body.querySelector("#share-password").textContent = newPw;
          shareBox.classList.remove("hidden");
          setModalPending(false);
          submitBtn.disabled = false;
          submitBtn.textContent = "Set & Show Credentials";
        } catch (err) {
          setModalPending(false);
          submitBtn.disabled = false;
          submitBtn.textContent = "Set & Show Credentials";
          errBox.textContent = err.message || "Failed to update password.";
          errBox.classList.remove("hidden");
        }
      });

      const copyBothBtn = body.querySelector("#copy-both-btn");
      copyBothBtn?.addEventListener("click", async () => {
        const eText = body.querySelector("#share-email")?.textContent || "";
        const pText = body.querySelector("#share-password")?.textContent || "";
        await navigator.clipboard?.writeText(`Email: ${eText}\nPassword: ${pText}`).catch(() => {});
        copyBothBtn.textContent = "Copied!";
        setTimeout(() => {
          copyBothBtn.textContent = "Copy Email & Password";
        }, 1500);
      });
    },
  });
}
