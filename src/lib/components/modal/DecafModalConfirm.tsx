/**
 * @module lib/components/modal
 * @description Confirmation and alert dialog built on the modal component.
 * @summary Exposes {@link DecafModalConfirm}, extending the modal contract with a translated
 * confirmation message, an icon badge, an optional typed confirmation code gate and
 * confirm/cancel actions.
 */
import React, { useCallback, useMemo, useRef, useState } from "react";
import { OperationKeys, type CrudOperations } from "@decaf-ts/db-decorators";
import { useTranslate } from "../../services/RgxContext.js";
import { useRgxBase } from "../../hooks/useRgxBase.js";
import { ActionRoles } from "../../engine/constants.js";
import { sanitizeHtmlContent } from "../../pipes/safe-html.js";
import { generateRandomValue, mergeTheme, type ThemeOverride } from "../../utils/helpers.js";
import { CrudOperationRoles } from "../../utils/constants.js";
import type { ElementColor } from "../../shared/types.js";
import type { KeyValue } from "../../engine/types.js";
import { DecafButton } from "../button/DecafButton.js";
import { DecafInputField } from "../form-elements/input-field/DecafInputField.js";
import { DecafIcon } from "../icon/DecafIcon.js";
import { DecafModal, type DecafModalHandle, type DecafModalProps } from "./DecafModal.js";
import type {
  IModalConfirmTheme,
  IModalTheme,
} from "./theme.js";
import { modalConfirmTheme, modalTheme } from "./theme.js";

/**
 * @description Public props accepted by {@link DecafModalConfirm}.
 * @summary Keeps every {@link DecafModal} prop and adds the confirm-specific message, role,
 * badge, button and confirmation-code props.
 * @memberOf module:for-react
 */
export interface DecafModalConfirmProps extends Omit<DecafModalProps, "theme"> {
  /** @description Consumer theme override merged over the modal and confirm theme maps. */
  theme?: ThemeOverride<IModalTheme & IModalConfirmTheme>;
  /** @description Data interpolated into the confirmation message (`uid`, `item`, `pk`). */
  data?: KeyValue;
  /** @description CRUD operation role; unknown values fall back to `delete`. */
  role?: CrudOperations | string;
  /** @description Custom confirmation message overriding the translated operation message. */
  message?: string;
  /** @description Renders the alert layout with a single OK button; default `false`. */
  alert?: boolean;
  /** @description Whether the cancel button renders; default `true`. */
  showCancelButton?: boolean;
  /** @description Whether the confirm/OK button renders; default `true`. */
  showConfirmButton?: boolean;
  /** @description Overrides the action button and badge color. */
  buttonColor?: ElementColor;
  /** @description Overrides the badge icon name. */
  icon?: string;
  /** @description Gates submission behind a typed 6-character confirmation code; default `false`. */
  requireConfirmCode?: boolean;
  /**
   * @description Internal modal-child marker set by {@link DecafModal} when it renders this
   * component as its body content; renders only the confirm body instead of a nested modal.
   */
  isModalChild?: boolean;
  /**
   * @description Internal child-emission bridge provided by {@link DecafModal}; the confirm
   * buttons route confirm/cancel events through it when mounted as modal content.
   */
  onListenEvent?: (event: unknown) => void | Promise<void>;
}

/**
 * @description Confirmation and alert dialog built on {@link DecafModal}.
 * @summary Resolves the translated operation message, renders the colored icon badge, the plain
 * or alert title layout, the optional typed confirmation code gate and the action buttons, and
 * confirms or cancels through the inner modal controller. Rendered as modal content
 * (`isModalChild` + `onListenEvent` from {@link DecafModal}) it renders only the confirm body
 * and routes confirm/cancel through the bridge; standalone it renders a `DecafModal` whose
 * header has no title so the title shows once in the body.
 * @param {DecafModalConfirmProps} props - Confirm content, role, actions and modal props.
 * @returns {React.ReactElement} The rendered confirm body or standalone confirm modal.
 * @memberOf module:for-react
 * @example
 * ```tsx
 * <DecafModalConfirm
 *   isOpen
 *   uid="confirm-delete"
 *   title="Delete item"
 *   role="delete"
 *   data={{ uid: "1", item: "User", pk: "id" }}
 * />
 * ```
 */
export function DecafModalConfirm(
  props: DecafModalConfirmProps
): React.ReactElement {
  const {
    theme,
    data,
    role,
    message,
    alert = false,
    showCancelButton = true,
    showConfirmButton = true,
    buttonColor,
    icon,
    requireConfirmCode = false,
    title = "",
    translatable = true,
    name = "ModalComponent",
    locale,
    enableDarkMode = true,
    uid,
    handleRef,
    isModalChild = false,
    onListenEvent,
    ...modalProps
  } = props;
  const childMode = isModalChild === true && typeof onListenEvent === "function";

  const translate = useTranslate();
  const { locale: resolvedLocale } = useRgxBase({
    name,
    locale,
    enableDarkMode,
  });
  const mergedBase = useMemo(
    () =>
      ({ ...modalTheme, ...modalConfirmTheme } as unknown as IModalTheme &
        IModalConfirmTheme),
    []
  );
  const resolvedTheme = mergeTheme<IModalTheme & IModalConfirmTheme>(
    mergedBase,
    theme
  );

  const ownHandleRef = useRef<DecafModalHandle | null>(null);
  const [confirmCode] = useState<string>(() =>
    generateRandomValue(6).toLowerCase()
  );
  const [typedCode, setTypedCode] = useState("");

  const roleValue = role as string | undefined;
  const resolvedRole: CrudOperations =
    roleValue && (CrudOperationRoles as readonly string[]).includes(roleValue)
      ? (roleValue as CrudOperations)
      : OperationKeys.DELETE;
  const allowSubmit = !requireConfirmCode || typedCode === confirmCode;

  const baseMessage =
    message ??
    translate(
      `${resolvedLocale}.confirm.operations.${resolvedRole}.message`,
      {
        "0": data?.["uid"],
        "1": data?.["item"],
        "2": data?.["pk"],
      }
    );
  const resolvedMessage = translatable ? translate(baseMessage) : baseMessage;
  const resolvedTitle = translatable ? translate(title) : title;
  const sanitizedMessage = sanitizeHtmlContent(resolvedMessage);
  const sanitizedTitle = sanitizeHtmlContent(resolvedTitle);

  const badgeColor: ElementColor = buttonColor ?? (alert ? "primary" : "danger");
  const badgeColorClasses =
    resolvedTheme.iconBadgeColor[badgeColor] ??
    resolvedTheme.iconBadgeColor["default"];
  const badgeIcon =
    icon ??
    (alert
      ? "ti-alert-square-rounded"
      : resolvedRole === OperationKeys.DELETE
        ? "ti-trash"
        : "ti-info-circle");

  const messageId = `${uid}-confirm-code-message`;
  const codeMessage = translate("component.modal.confirm.code.message", {
    "0": confirmCode,
  });
  const codeLabel = translate("component.modal.confirm.code.label");

  const combinedHandleRef = useCallback(
    (handle: DecafModalHandle | null): void => {
      ownHandleRef.current = handle;
      if (typeof handleRef === "function") handleRef(handle);
      else if (handleRef && typeof handleRef === "object") {
        (
          handleRef as React.MutableRefObject<DecafModalHandle | null>
        ).current = handle;
      }
    },
    [handleRef]
  );

  const handleAction = useCallback(
    async (actionRole: "confirm" | "cancel" = "confirm"): Promise<void> => {
      const event =
        actionRole === ActionRoles.confirm
          ? {
              name: "ModalConfirmComponent",
              data: { role: actionRole, data },
            }
          : { name: "ModalConfirmComponent" };
      if (childMode && onListenEvent) {
        await onListenEvent(event);
        return;
      }
      if (actionRole === ActionRoles.confirm) {
        await ownHandleRef.current?.confirm(event);
        return;
      }
      await ownHandleRef.current?.cancel();
    },
    [data, childMode, onListenEvent]
  );

  const confirmBody = (
    <div
      className={[resolvedTheme.body, alert ? "dcf-modal-alert" : ""]
        .filter(Boolean)
        .join(" ")
        .trim()}
    >
      <div
        className={`${resolvedTheme.iconBadge} ${badgeColorClasses}`}
        aria-hidden="true"
      >
        <DecafIcon name={badgeIcon} size={22} />
      </div>
      {alert ? (
        <div className={resolvedTheme.titleContainer}>
          {title.length ? (
            <h2
              className={resolvedTheme.title}
              dangerouslySetInnerHTML={{ __html: sanitizedTitle }}
            />
          ) : null}
        </div>
      ) : (
        <h2
          className={resolvedTheme.title}
          dangerouslySetInnerHTML={{ __html: sanitizedTitle }}
        />
      )}
      <div className={resolvedTheme.content}>
        <div dangerouslySetInnerHTML={{ __html: sanitizedMessage }} />
      </div>
      {requireConfirmCode ? (
        <div className={resolvedTheme.confirmCodeContainer}>
          <div
            className={resolvedTheme.message}
            id={messageId}
            dangerouslySetInnerHTML={{
              __html: sanitizeHtmlContent(codeMessage),
            }}
          />
          <DecafInputField
            className={resolvedTheme.codeInput}
            type="text"
            size="small"
            name="confirmCode"
            label={codeLabel}
            ariaDescribedBy={messageId}
            autocomplete="one-time-code"
            maxlength={confirmCode.length}
            value={typedCode}
            onInput={(detail) =>
              setTypedCode(String(detail?.value ?? ""))
            }
          />
        </div>
      ) : null}
      <div className={resolvedTheme.buttonsGrid}>
        {alert ? (
          showConfirmButton ? (
            <DecafButton
              color={buttonColor ?? "primary"}
              onClick={() => void handleAction("cancel")}
            >
              {translate(`${resolvedLocale}.confirm.buttons.ok`)}
            </DecafButton>
          ) : null
        ) : (
          <>
            <div>
              {showCancelButton ? (
                <DecafButton
                  fill="clear"
                  color="default"
                  onClick={() => void handleAction("cancel")}
                >
                  {translate(`${resolvedLocale}.confirm.buttons.cancel`)}
                </DecafButton>
              ) : null}
            </div>
            <div>
              {showConfirmButton ? (
                <DecafButton
                  color={buttonColor ?? "danger"}
                  disabled={!allowSubmit}
                  ariaDescribedBy={requireConfirmCode ? messageId : undefined}
                  onClick={() => void handleAction("confirm")}
                >
                  {translate(`${resolvedLocale}.confirm.buttons.confirm`)}
                </DecafButton>
              ) : null}
            </div>
          </>
        )}
      </div>
    </div>
  );

  if (childMode) return confirmBody;

  return (
    <DecafModal
      {...modalProps}
      className={[
        modalProps.className,
        "dcf-modal-confirm",
        alert ? "dcf-modal-alert" : "",
        `dcf-${resolvedRole}`,
      ]
        .filter(Boolean)
        .join(" ")}
      headerTransparent={modalProps.headerTransparent ?? alert}
      title=""
      translatable={translatable}
      name={name}
      locale={resolvedLocale}
      enableDarkMode={enableDarkMode}
      uid={uid}
      theme={resolvedTheme}
      handleRef={combinedHandleRef}
    >
      {confirmBody}
    </DecafModal>
  );
}
