import React, { useMemo } from "react";
import { IonContent, IonPage } from "@ionic/react";
import { OperationKeys } from "@decaf-ts/db-decorators";
import { useNavigate } from "react-router-dom";
import { DecafRenderer } from "../../src/lib";
import { LoginForm } from "../forms/LoginForm";
import { handleLogin } from "../handlers/LoginHandler";

export function LoginPage() {
  const navigate = useNavigate();
  const model = useMemo(() => new LoginForm(), []);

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
                  className="dark:hidden"
                />
                <img
                  src="/assets/images/decaf-logo-white.svg"
                  alt="Decaf Logo"
                  width={220}
                  className="hidden dark:block"
                />
              </div>
              <DecafRenderer
                model={model}
                operation={OperationKeys.CREATE}
                handlers={{
                  login: (event: unknown) => handleLogin(event, navigate),
                }}
              />
            </div>
          </div>
        </div>
      </IonContent>
    </IonPage>
  );
}
