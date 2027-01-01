/**
 * @module demo/pages/UserRequestPage
 * @description Demo page for the modal user-request flow.
 * @summary React port of the for-angular `/features/user-request` route: a trigger button opens
 * the `UserDataForm` wizard modal and mirrors the resolved JSON payload or error into the live
 * output badge.
 */
import React, { useState } from "react";
import { OperationKeys } from "@decaf-ts/db-decorators";
import {
  DecafBadge,
  DecafButton,
  DecafCardDescription,
  DecafCardTitle,
  DecafModal,
  DecafRenderer,
  useTranslate,
} from "../../src/lib";
import { UserDataForm } from "../forms/UserDataForm";

/** @description Output badge class marker from the Angular handler contract. */
export const USER_REQUEST_OUTPUT_CLASS = "dcf-ur-output";

/**
 * @description Modal user-request demo page.
 * @return {React.ReactElement} The rendered page content.
 * @function UserRequestPage
 * @memberOf module:demo/pages/UserRequestPage
 */
export function UserRequestPage(): React.ReactElement {
  const translate = useTranslate();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [output, setOutput] = useState("");
  const [form] = useState(() => new UserDataForm({}));

  const handleRequest = (): void => {
    if (pending) return;
    setPending(true);
    setOutput("");
    setOpen(true);
  };

  const finish = (payload: unknown): void => {
    setPending(false);
    setOpen(false);
    setOutput(JSON.stringify(payload ?? {}));
  };

  const cancel = (): void => {
    setPending(false);
    setOpen(false);
  };

  return (
    <div data-testid="user-request-page">
      <DecafCardTitle content="user-request.title" translatable />
      <DecafCardDescription content="user-request.description" translatable />
      <div className="mt-4">
        <DecafButton
          type="button"
          className="dcf-ur-trigger"
          disabled={pending}
          onClick={handleRequest}
        >
          {translate("user-request.action")}
        </DecafButton>
      </div>
      <div className="mt-4">
        <DecafBadge
          color="light"
          size="small"
          content={output}
          ariaLive="polite"
          className={`${USER_REQUEST_OUTPUT_CLASS} w-full`}
        />
      </div>
      <DecafModal
        isOpen={open}
        title={translate("user-request.title")}
        translatable={false}
        onWillDismiss={() => {
          if (pending) cancel();
        }}
        onIsOpenChange={(next) => {
          if (!next) cancel();
        }}
        inlineContent={
          <DecafRenderer
            model={form}
            operation={OperationKeys.CREATE}
            handlers={{
              SubmitEvent: (event: { data?: unknown }) => {
                finish(event?.data ?? {});
              },
            }}
          />
        }
      />
    </div>
  );
}
