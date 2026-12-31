import React, { useState } from "react";
import { IonContent } from "@ionic/react";
import { useNavigate } from "react-router-dom";
import { DemoForm } from "../components/DemoForm";
import { LoginForm } from "../forms/LoginForm";

export function LoginPage() {
  const navigate = useNavigate();
  const [message, setMessage] = useState<string | null>(null);

  return (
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
            <DemoForm
              id="login-form"
              fields={[
                {
                  name: "username",
                  label: "login.username.label",
                  placeholder: "login.username.placeholder",
                  required: true,
                },
                {
                  name: "password",
                  label: "login.password.label",
                  placeholder: "login.password.placeholder",
                  type: "password",
                  required: true,
                },
              ]}
              initialValues={{ username: "User", password: "Passd-123" }}
              submitLabel="login.submit"
              onSubmit={(data) => {
                const user = String(data.username || "");
                (window as unknown as Record<string, unknown>).loggedUser =
                  user;
                setMessage("login.success");
                navigate("/dashboard", { replace: true });
              }}
              onCancel={() => setMessage(null)}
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
  );
}
