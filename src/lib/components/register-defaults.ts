import { RgxComponentRegistry } from "../engine/ComponentRegistry.js";
import { DecafAlert } from "./alert/DecafAlert.js";
import { DecafBadge } from "./badge/DecafBadge.js";
import { DecafButton } from "./button/DecafButton.js";
import { DecafCard } from "./card/DecafCard.js";
import { DecafCardDescription } from "./card/DecafCardDescription.js";
import { DecafCardMeta } from "./card/DecafCardMeta.js";
import { DecafCardSubtitle } from "./card/DecafCardSubtitle.js";
import { DecafCardTitle } from "./card/DecafCardTitle.js";
import { RgxComponentRenderer } from "./component-renderer/RgxComponentRenderer.js";
import { DecafContainer } from "./container/DecafContainer.js";
import { RgxCrudField } from "./crud-field/RgxCrudField.js";
import { RgxCrudForm } from "./crud-form/RgxCrudForm.js";
import { RgxDashboard } from "./dashboard/RgxDashboard.js";
import { DecafEmptyState } from "./empty-state/DecafEmptyState.js";
import { RgxFieldset } from "./fieldset/RgxFieldset.js";
import { RgxFileUpload } from "./file-upload/RgxFileUpload.js";
import { RgxFilter } from "./filter/RgxFilter.js";
import { DecafLabel } from "./form-elements/label/DecafLabel.js";
import { DecafFieldError } from "./form-elements/error-message/DecafFieldError.js";
import { DecafInputField } from "./form-elements/input-field/DecafInputField.js";
import { DecafPasswordField } from "./form-elements/password-field/DecafPasswordField.js";
import { DecafTextArea } from "./form-elements/text-area/DecafTextArea.js";
import { DecafRange } from "./form-elements/range/DecafRange.js";
import { DecafPin } from "./form-elements/pin/DecafPin.js";
import { DecafCheckbox } from "./form-elements/checkbox/DecafCheckbox.js";
import { DecafRadio } from "./form-elements/radio/DecafRadio.js";
import { DecafIcon } from "./icon/DecafIcon.js";
import { DecafLink } from "../link/DecafLink.js";
import { DecafLoading } from "./loading/DecafLoading.js";
import { DecafLayout } from "./layout/DecafLayout.js";
import { DecafGrid } from "./layout/grid/DecafGrid.js";
import { DecafFlex } from "./layout/flex/DecafFlex.js";
import { DecafCol } from "./layout/col/DecafCol.js";
import { DecafTab } from "./tab/DecafTab.js";
import { RgxList } from "./list/RgxList.js";
import { RgxListItem } from "./list-item/RgxListItem.js";
import { DecafModal } from "./modal/DecafModal.js";
import { DecafModalConfirm } from "./modal/DecafModalConfirm.js";
import { DecafOffcanvas } from "./offcanvas/DecafOffcanvas.js";
import { DecafToast } from "./toast/DecafToast.js";
import { RgxModelBuilder } from "./model-builder/RgxModelBuilder.js";
import { RgxModelRenderer } from "./model-renderer/RgxModelRenderer.js";
import { DecafProgress } from "./progress/DecafProgress.js";
import { RgxPagination } from "./pagination/RgxPagination.js";
import { RgxSearchbar } from "./searchbar/RgxSearchbar.js";
import { DecafSpinner } from "./spinner/DecafSpinner.js";
import { RgxSteppedForm } from "./stepped-form/RgxSteppedForm.js";
import { RgxTable } from "./table/RgxTable.js";
import { DecafText } from "../text/DecafText.js";
import { DecafLogo } from "./utils/logo/DecafLogo.js";

let registered = false;

/**
 * @description Registers the library's built-in components with the registry.
 * @summary Maps every default component to its `ngx-decaf-*` tag so rendered
 * configurations can resolve them by name. The work runs at most once per
 * process; subsequent calls are no-ops.
 * @returns {void}
 * @memberOf module:for-react
 */
export function registerDefaultComponents(): void {
  if (registered) return;
  RgxComponentRegistry.register("ngx-decaf-alert", DecafAlert);
  RgxComponentRegistry.register("ngx-decaf-badge", DecafBadge);
  RgxComponentRegistry.register("ngx-decaf-button", DecafButton);
  RgxComponentRegistry.register("ngx-decaf-card", DecafCard);
  RgxComponentRegistry.register("ngx-decaf-card-title", DecafCardTitle);
  RgxComponentRegistry.register("ngx-decaf-card-subtitle", DecafCardSubtitle);
  RgxComponentRegistry.register("ngx-decaf-card-description", DecafCardDescription);
  RgxComponentRegistry.register("ngx-decaf-card-meta", DecafCardMeta);
  RgxComponentRegistry.register("ngx-decaf-component-renderer", RgxComponentRenderer);
  RgxComponentRegistry.register("ngx-decaf-container", DecafContainer);
  RgxComponentRegistry.register("ngx-decaf-crud-field", RgxCrudField);
  RgxComponentRegistry.register("ngx-decaf-crud-form", RgxCrudForm);
  RgxComponentRegistry.register("ngx-decaf-dashboard", RgxDashboard);
  RgxComponentRegistry.register("ngx-decaf-empty-state", DecafEmptyState);
  RgxComponentRegistry.register("ngx-decaf-fieldset", RgxFieldset);
  RgxComponentRegistry.register("ngx-decaf-file-upload", RgxFileUpload);
  RgxComponentRegistry.register("ngx-decaf-filter", RgxFilter);
  RgxComponentRegistry.register("ngx-decaf-label", DecafLabel);
  RgxComponentRegistry.register("ngx-decaf-field-error", DecafFieldError);
  RgxComponentRegistry.register("ngx-decaf-input", DecafInputField);
  RgxComponentRegistry.register("ngx-decaf-password-field", DecafPasswordField);
  RgxComponentRegistry.register("ngx-decaf-text-area", DecafTextArea);
  RgxComponentRegistry.register("ngx-decaf-pin", DecafPin);
  RgxComponentRegistry.register("ngx-decaf-checkbox", DecafCheckbox);
  RgxComponentRegistry.register("ngx-decaf-radio", DecafRadio);
  RgxComponentRegistry.register("ngx-decaf-range", DecafRange);
  RgxComponentRegistry.register("ngx-decaf-icon", DecafIcon);
  RgxComponentRegistry.register("ngx-decaf-link", DecafLink);
  RgxComponentRegistry.register("ngx-decaf-loading", DecafLoading);
  RgxComponentRegistry.register("ngx-decaf-logo", DecafLogo);
  RgxComponentRegistry.register("ngx-decaf-layout", DecafLayout);
  RgxComponentRegistry.register("ngx-decaf-grid", DecafGrid);
  RgxComponentRegistry.register("ngx-decaf-flex", DecafFlex);
  RgxComponentRegistry.register("ngx-decaf-col", DecafCol);
  RgxComponentRegistry.register("ngx-decaf-list", RgxList);
  RgxComponentRegistry.register("ngx-decaf-list-item", RgxListItem);
  RgxComponentRegistry.register("ngx-decaf-modal", DecafModal);
  RgxComponentRegistry.register("ngx-decaf-modal-confirm", DecafModalConfirm);
  RgxComponentRegistry.register("ngx-decaf-offcanvas", DecafOffcanvas);
  RgxComponentRegistry.register("ngx-decaf-toast", DecafToast);
  RgxComponentRegistry.register("ngx-decaf-model-builder", RgxModelBuilder);
  RgxComponentRegistry.register("ngx-decaf-model-renderer", RgxModelRenderer);
  RgxComponentRegistry.register("ngx-decaf-progress", DecafProgress);
  RgxComponentRegistry.register("ngx-decaf-pagination", RgxPagination);
  RgxComponentRegistry.register("ngx-decaf-searchbar", RgxSearchbar);
  RgxComponentRegistry.register("ngx-decaf-spinner", DecafSpinner);
  RgxComponentRegistry.register("ngx-decaf-stepped-form", RgxSteppedForm);
  RgxComponentRegistry.register("ngx-decaf-table", RgxTable);
  RgxComponentRegistry.register("ngx-decaf-tab", DecafTab);
  RgxComponentRegistry.register("ngx-decaf-text", DecafText);
  registered = true;
}
