import React, { useMemo, useState } from "react";
import { IonContent, IonPage } from "@ionic/react";
import { OperationKeys } from "@decaf-ts/db-decorators";
import { useNavigate } from "react-router-dom";
import { DecafRenderer } from "../../src/lib";
import { LoginForm } from "../forms/LoginForm";

export function LoginPage() {
  const navigate = useNavigate();
  const model = useMemo(() => new LoginForm(), []);
  const [message, setMessage] = useState<string | null>(null);

  const handleLogin = (event: unknown): void => {
    const data = ((event as { data?: Record<string, unknown> })?.data ??
      {}) as Record<string, unknown>;
    const username = String(data["username"] ?? "");
    const password = String(data["password"] ?? "");
    if (!username.trim() || !password.trim()) {
      setMessage("login.invalid");
      return;
    }
    (window as unknown as Record<string, unknown>).loggedUser = username;
    setMessage("login.success");
    navigate("/dashboard", { replace: true });
  };

  return (
    <IonPage>
      <IonContent fullscreen data-testid="login-page">
        <div className="dcf-login-page">
          <div className="dcf-card-container">
            <div className="dcf-card bg-white dark:bg-gray-800 rounded-xl shadow-lg border border-gray-100 dark:border-gray-700 p-6">
              <div id="dcf-logo">
                <img
                  src="/assets/images/decaf-logo.svg"
                  alt="Decaf Logo"
                  width={220}
                />
              </div>
              <h2 id="login-title" className="app-visually-hidden">
                {new LoginForm().constructor.name}
              </h2>
              <DecafRenderer
                model={model}
                operation={OperationKeys.CREATE}
                handlers={{ login: handleLogin }}
              />
              {message ? (
                <p role="status" aria-live="polite" className="app-status">
                  {message}
                </p>
              ) : null}
            </div>
          </div>
        </div>
      </IonContent>
    </IonPage>
  );
}
