import type { ComponentType } from "react";
import { RgxRenderingEngine } from "../engine/RgxRenderingEngine.js";
import type { RgxComponentKind } from "../engine/ComponentRegistry.js";
import { DecafAddProperties } from "./add-properties/DecafAddProperties.js";
import { DecafAlert } from "./alert/DecafAlert.js";
import { DecafBadge } from "./badge/DecafBadge.js";
import { DecafButton } from "./button/DecafButton.js";
import { DecafCard } from "./card/DecafCard.js";
import { DecafCardDescription } from "./card/DecafCardDescription.js";
import { DecafCardMeta } from "./card/DecafCardMeta.js";
import { DecafCardSubtitle } from "./card/DecafCardSubtitle.js";
import { DecafCardTitle } from "./card/DecafCardTitle.js";
import { DecafContainer } from "./container/DecafContainer.js";
import { DecafContextMenu } from "./context-menu/DecafContextMenu.js";
import { DecafCrudField } from "./crud-field/DecafCrudField.js";
import { DecafCrudForm } from "./crud-form/DecafCrudForm.js";
import { DecafCrudWizard } from "./crud-wizard/DecafCrudWizard.js";
import { RgxDashboard } from "./dashboard/RgxDashboard.js";
import { DecafDialog } from "./dialog/DecafDialog.js";
import { DecafDialogSection } from "./dialog-section/DecafDialogSection.js";
import { DecafEmptyState } from "./empty-state/DecafEmptyState.js";
import { DecafFieldset } from "./fieldset/DecafFieldset.js";
import { DecafFileUpload } from "./file-upload/DecafFileUpload.js";
import { DecafFilter } from "./filter/DecafFilter.js";
import { DecafLabel } from "./form-elements/label/DecafLabel.js";
import { DecafFieldError } from "./form-elements/error-message/DecafFieldError.js";
import { DecafInputField } from "./form-elements/input-field/DecafInputField.js";
import { DecafPasswordField } from "./form-elements/password-field/DecafPasswordField.js";
import { DecafTextArea } from "./form-elements/text-area/DecafTextArea.js";
import { DecafRange } from "./form-elements/range/DecafRange.js";
import { DecafPin } from "./form-elements/pin/DecafPin.js";
import { DecafCheckbox } from "./form-elements/checkbox/DecafCheckbox.js";
import { DecafRadio } from "./form-elements/radio/DecafRadio.js";
import { DecafSelect } from "./form-elements/select/DecafSelect.js";
import { DecafMultiSelect } from "./form-elements/multi-select/DecafMultiSelect.js";
import { DecafMultiInput } from "./form-elements/multi-input/DecafMultiInput.js";
import { DecafDatePicker } from "./form-elements/date-picker/DecafDatePicker.js";
import { DecafTimePicker } from "./form-elements/time-picker/DecafTimePicker.js";
import { DecafFileInput } from "./form-elements/file-input/DecafFileInput.js";
import { DecafFolderInput } from "./form-elements/folder-input/DecafFolderInput.js";
import { DecafIcon } from "./icon/DecafIcon.js";
import { DecafLink } from "../link/DecafLink.js";
import { DecafLoading } from "./loading/DecafLoading.js";
import { DecafLayout } from "./layout/DecafLayout.js";
import { DecafGrid } from "./layout/grid/DecafGrid.js";
import { DecafFlex } from "./layout/flex/DecafFlex.js";
import { DecafCol } from "./layout/col/DecafCol.js";
import { DecafTab } from "./tab/DecafTab.js";
import { DecafList } from "./list/DecafList.js";
import { DecafListItem } from "./list-item/DecafListItem.js";
import { DecafModal } from "./modal/DecafModal.js";
import { DecafModalConfirm } from "./modal/DecafModalConfirm.js";
import { DecafOffcanvas } from "./offcanvas/DecafOffcanvas.js";
import { DecafToast } from "./toast/DecafToast.js";
import { RgxModelBuilder } from "./model-builder/RgxModelBuilder.js";
import { DecafProgress } from "./progress/DecafProgress.js";
import { DecafRenderer } from "./renderer/DecafRenderer.js";
import { DecafPagination } from "./pagination/DecafPagination.js";
import { DecafSearchbar } from "./searchbar/DecafSearchbar.js";
import { DecafSection } from "./section/DecafSection.js";
import { DecafSkeleton } from "./skeleton/DecafSkeleton.js";
import { DecafSpinner } from "./spinner/DecafSpinner.js";
import { DecafTable } from "./table/DecafTable.js";
import { DecafEditableTable } from "./editable-table/DecafEditableTable.js";
import { DecafText } from "../text/DecafText.js";
import { DecafLogo } from "./utils/logo/DecafLogo.js";
import { DecafPage } from "./page/DecafPage.js";
import { DecafHeader } from "./structure/header/DecafHeader.js";
import { DecafShell } from "./structure/shell/DecafShell.js";
import { DecafMenu } from "./menu/DecafMenu.js";
import { DecafMenuList } from "./menu/DecafMenuList.js";
import { DecafIMenu } from "./imenu/DecafIMenu.js";
import { DecafLangToggleButton } from "./utils/lang-toggle/DecafLangToggleButton.js";
import { DecafThemeToggleButton } from "./utils/theme-toggle/DecafThemeToggleButton.js";
import { DecafNotFound } from "./utils/not-found/DecafNotFound.js";


/**
 * @description Registers the library's built-in components with the rendering engine.
 * @summary Registers the 72 entries of the typed default component table through the strict
 * `RgxRenderingEngine.registerComponent(tag, component, { kind })` API with explicit kinds
 * (16 `field` and 56 `display`: `ngx-decaf-image*`, `ngx-decaf-dropdown*`, `ngx-decaf-tooltip`
 * and `ngx-decaf-visible-when` stay unregistered). Registering the same component again is a
 * no-op, so repeated calls and calls after `RgxComponentRegistry.clear()` restore every entry.
 * A different component already registered under a default tag is refused by the strict
 * registry. The table is built per call so component references resolve when registration runs.
 * @returns {void}
 * @throws {InternalError} When a different component is already registered under a default tag.
 * @memberOf module:for-react
 */
export function registerDefaultComponents(): void {
  const DEFAULT_COMPONENTS: ReadonlyArray<[string, ComponentType<any>, RgxComponentKind]> = [
    ["ngx-decaf-add-properties", DecafAddProperties, "display"],
    ["ngx-decaf-alert", DecafAlert, "display"],
    ["ngx-decaf-badge", DecafBadge, "display"],
    ["ngx-decaf-button", DecafButton, "display"],
    ["ngx-decaf-card", DecafCard, "display"],
    ["ngx-decaf-card-title", DecafCardTitle, "display"],
    ["ngx-decaf-card-subtitle", DecafCardSubtitle, "display"],
    ["ngx-decaf-card-description", DecafCardDescription, "display"],
    ["ngx-decaf-card-meta", DecafCardMeta, "display"],
    ["ngx-decaf-container", DecafContainer, "display"],
    ["ngx-decaf-context-menu", DecafContextMenu, "display"],
    ["ngx-decaf-crud-field", DecafCrudField, "field"],
    ["ngx-decaf-crud-form", DecafCrudForm, "display"],
    ["ngx-decaf-crud-wizard", DecafCrudWizard, "display"],
    ["ngx-decaf-dashboard", RgxDashboard, "display"],
    ["ngx-decaf-dialog", DecafDialog, "display"],
    ["ngx-decaf-dialog-section", DecafDialogSection, "display"],
    ["ngx-decaf-empty-state", DecafEmptyState, "display"],
    ["ngx-decaf-fieldset", DecafFieldset, "display"],
    ["ngx-decaf-file-upload", DecafFileUpload, "field"],
    ["ngx-decaf-filter", DecafFilter, "display"],
    ["ngx-decaf-label", DecafLabel, "display"],
    ["ngx-decaf-field-error", DecafFieldError, "display"],
    ["ngx-decaf-input", DecafInputField, "field"],
    ["ngx-decaf-password-field", DecafPasswordField, "field"],
    ["ngx-decaf-text-area", DecafTextArea, "field"],
    ["ngx-decaf-pin", DecafPin, "field"],
    ["ngx-decaf-checkbox", DecafCheckbox, "field"],
    ["ngx-decaf-radio", DecafRadio, "field"],
    ["ngx-decaf-range", DecafRange, "field"],
    ["ngx-decaf-select", DecafSelect, "field"],
    ["ngx-decaf-multi-select", DecafMultiSelect, "field"],
    ["ngx-decaf-multi-input", DecafMultiInput, "field"],
    ["ngx-decaf-date-picker", DecafDatePicker, "field"],
    ["ngx-decaf-time-picker", DecafTimePicker, "field"],
    ["ngx-decaf-file-input", DecafFileInput, "field"],
    ["ngx-decaf-folder-input", DecafFolderInput, "field"],
    ["ngx-decaf-icon", DecafIcon, "display"],
    ["ngx-decaf-link", DecafLink, "display"],
    ["ngx-decaf-loading", DecafLoading, "display"],
    ["ngx-decaf-logo", DecafLogo, "display"],
    ["ngx-decaf-layout", DecafLayout, "display"],
    ["ngx-decaf-grid", DecafGrid, "display"],
    ["ngx-decaf-flex", DecafFlex, "display"],
    ["ngx-decaf-col", DecafCol, "display"],
    ["ngx-decaf-list", DecafList, "display"],
    ["ngx-decaf-list-item", DecafListItem, "display"],
    ["ngx-decaf-modal", DecafModal, "display"],
    ["ngx-decaf-modal-confirm", DecafModalConfirm, "display"],
    ["ngx-decaf-offcanvas", DecafOffcanvas, "display"],
    ["ngx-decaf-toast", DecafToast, "display"],
    ["ngx-decaf-model-builder", RgxModelBuilder, "display"],
    ["ngx-decaf-progress", DecafProgress, "display"],
    ["ngx-decaf-renderer", DecafRenderer, "display"],
    ["ngx-decaf-pagination", DecafPagination, "display"],
    ["ngx-decaf-searchbar", DecafSearchbar, "display"],
    ["ngx-decaf-section", DecafSection, "display"],
    ["ngx-decaf-skeleton", DecafSkeleton, "display"],
    ["ngx-decaf-spinner", DecafSpinner, "display"],
    ["ngx-decaf-table", DecafTable, "display"],
    ["ngx-decaf-editable-table", DecafEditableTable, "display"],
    ["ngx-decaf-tab", DecafTab, "display"],
    ["ngx-decaf-text", DecafText, "display"],
    ["ngx-decaf-page", DecafPage, "display"],
    ["ngx-decaf-header", DecafHeader, "display"],
    ["ngx-decaf-shell", DecafShell, "display"],
    ["ngx-decaf-menu", DecafMenu, "display"],
    ["ngx-decaf-menu-list", DecafMenuList, "display"],
    ["ngx-decaf-imenu", DecafIMenu, "display"],
    ["ngx-decaf-lang-toggle-button", DecafLangToggleButton, "display"],
    ["ngx-decaf-theme-toggle-button", DecafThemeToggleButton, "display"],
    ["ngx-decaf-not-found", DecafNotFound, "display"],
  ];
  for (const [tag, component, kind] of DEFAULT_COMPONENTS) {
    RgxRenderingEngine.registerComponent(tag, component, { kind });
  }
}
