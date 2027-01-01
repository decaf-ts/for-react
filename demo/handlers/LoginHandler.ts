/**
 * @module app/handlers/LoginHandler
 * @description Event handler managing user login submissions.
 * @summary Ported from the for-angular `LoginHandler`: validates user credentials, records the
 * authenticated session state on the window object, presents a feedback toast and navigates to
 * the dashboard upon successful authentication.
 */
import type { NavigateFunction } from "react-router-dom";
import { getRgxToast, setOnWindow } from "../../src/lib";

/**
 * @description Handles the login submit event emitted by the login form.
 * @summary Mirrors the for-angular handler: success stores `loggedUser`, shows the dark success
 * toast and navigates to `/dashboard` after a short delay; failure shows the danger toast and
 * stays on the login page.
 * @param {unknown} event - Submitted CRUD form event carrying `data`.
 * @param {NavigateFunction} navigate - Router navigation function.
 * @return {Promise<void>} Resolves once the feedback is presented and navigation scheduled.
 * @function handleLogin
 * @memberOf module:app/handlers/LoginHandler
 */
export async function handleLogin(
  event: unknown,
  navigate: NavigateFunction
): Promise<void> {
  const data = ((event as { data?: Record<string, unknown> })?.data ??
    {}) as Record<string, unknown>;
  const username = data["username"];
  const password = data["password"];
  const success = Boolean(
    username && password && String(username).trim() && String(password).trim()
  );

  if (success) {
    setOnWindow("loggedUser", username);
    setTimeout(() => {
      navigate("/dashboard", { replace: true });
    }, 50);
  }

  try {
    await getRgxToast().create({
      message: success
        ? "Login successful!"
        : "Invalid username or password.",
      duration: 3000,
      color: success ? "dark" : "danger",
      position: "top",
    });
  } catch {
    // Ignore toast presentation errors in headless test environments
  }
}
