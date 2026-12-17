import { api, setCsrfToken } from "../core/api.js";
import { redirectIfAuthenticated } from "../core/auth.js";
import { getQueryParam } from "../core/utils.js";

function showBanner(elementId, message) {
  const el = document.getElementById(elementId);
  if (!el) return;
  el.textContent = message;
  el.classList.remove("hidden");
}

function hideBanner(elementId) {
  const el = document.getElementById(elementId);
  if (!el) return;
  el.classList.add("hidden");
}

export async function initLoginPage() {
  await redirectIfAuthenticated();

  if (getQueryParam("registered") === "1") {
    showBanner(
      "login-success",
      "Registration successful. You can now sign in."
    );
  }

  const form = document.getElementById("login-form");
  const submitBtn = document.getElementById("login-submit");
  if (!form) return;

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    hideBanner("login-error");

    const formData = new FormData(form);
    const payload = {
      email: String(formData.get("email") || ""),
      password: String(formData.get("password") || ""),
    };

    submitBtn.disabled = true;
    submitBtn.textContent = "Signing in...";

    try {
      const data = await api.post("/api/auth/login", payload, {
        allowUnauthorized: true,
      });
      if (data?.csrfToken) {
        setCsrfToken(data.csrfToken);
      }
      window.location.href = "/pages/dashboard/index.html";
    } catch (error) {
      showBanner(
        "login-error",
        error.message || "Invalid email or password, or account is inactive."
      );
      submitBtn.disabled = false;
      submitBtn.textContent = "Sign In";
    }
  });
}

export async function initRegisterPage() {
  await redirectIfAuthenticated();

  const form = document.getElementById("register-form");
  const submitBtn = document.getElementById("register-submit");
  if (!form) return;

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    hideBanner("register-error");

    const formData = new FormData(form);
    const payload = {
      fullName: String(formData.get("fullName") || ""),
      email: String(formData.get("email") || ""),
      phone: String(formData.get("phone") || ""),
      password: String(formData.get("password") || ""),
      dateOfBirth: String(formData.get("dateOfBirth") || ""),
      gender: String(formData.get("gender") || ""),
    };

    submitBtn.disabled = true;
    submitBtn.textContent = "Creating account...";

    try {
      await api.post("/api/auth/register", payload, {
        allowUnauthorized: true,
      });
      window.location.href = "/pages/auth/login.html?registered=1";
    } catch (error) {
      showBanner(
        "register-error",
        error.message || "Failed to register patient account."
      );
      submitBtn.disabled = false;
      submitBtn.textContent = "Create Patient Account";
    }
  });
}
