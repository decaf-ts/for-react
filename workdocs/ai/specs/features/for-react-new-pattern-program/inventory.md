# Inventory - for-angular to for-react

Snapshot of 2026-12-28: for-angular `b618a724` (`DECAF-26_newForAngular`), for-react `9b91152` (`master`). Paths are relative to
`src/` of each repository. Test fixtures of for-angular (five `Fixture*Component`, the `ZXingScannerComponent` stub) are
left out. `node check-program.mjs` proves that no decorated for-angular class and no for-react source file lacks a row.

Actions: `rewrite` = a counterpart exists and is rebuilt to the contract in [POLICY.md](POLICY.md); `create` = no
counterpart; `delete` = no for-angular equivalent (AD-001); `merge` = the content moves into another file. Names in
`Target` assume the answer recommended for Q2.

## Totals

| Kind | for-angular | rewrite | create |
| --- | ---: | ---: | ---: |
| component | 148 | 79 | 69 |
| directive | 22 | 10 | 12 |
| service | 32 | 25 | 7 |
| pipe | 4 | 3 | 1 |
| **decorated classes** | **206** | **117** | **89** |
| other source modules (section 2) | 146 | 73 | 70 (plus 3 not ported) |

No for-react component meets the new contract today: the tree has no `theme.ts`, no story and no component `README.md` under
`src/lib/components`, so nothing is marked as done.

## 1. Components, directives, services and pipes of for-angular

### Main library (`src/lib`)

| for-angular class | Kind | Selector | File | for-react today | Action | Target | Row |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `DcfAddPropertiesComponent` | component | `ngx-decaf-add-properties` | `lib/components/add-properties/add-properties.component.ts` | none | create | component `RgxAddProperties` | R13 |
| `DcfAlertComponent` | component | `ngx-decaf-alert` | `lib/components/alert/alert.component.ts` | none | create | component `RgxAlert` | R07 |
| `DcfBadgeComponent` | component | `ngx-decaf-badge` | `lib/components/badge/badge.component.ts` | none | create | component `RgxBadge` | R06 |
| `DcfButtonComponent` | component | `ngx-decaf-button` | `lib/components/button/button.component.ts` | none | create | component `RgxButton` | R06 |
| `DcfCardMetaComponent` | component | `ngx-decaf-card-meta` | `lib/components/card/card.component.ts` | none | create | component `RgxCardMeta` | R07 |
| `DcfCardSubtitleComponent` | component | `ngx-decaf-card-subtitle` | `lib/components/card/card.component.ts` | none | create | component `RgxCardSubtitle` | R07 |
| `DcfCardTitleComponent` | component | `ngx-decaf-card-title` | `lib/components/card/card.component.ts` | none | create | component `RgxCardTitle` | R07 |
| `DcfCardDescriptionComponent` | component | `ngx-decaf-card-description` | `lib/components/card/card.component.ts` | none | create | component `RgxCardDescription` | R07 |
| `DcfCardComponent` | component | `ngx-decaf-card` | `lib/components/card/card.component.ts` | `RgxCard` (`lib/components/card/RgxCard.tsx`) | rewrite | component `RgxCard` | R07 |
| `DcfContainerComponent` | component | `ngx-decaf-container` | `lib/components/container/container.component.ts` | `RgxContainer` (`lib/components/container/RgxContainer.tsx`) | rewrite | component `RgxContainer` | R07 |
| `DcfCrudFieldComponent` | component | `ngx-decaf-crud-field` | `lib/components/crud-field/crud-field.component.ts` | `RgxCrudField` (`lib/components/crud-field/RgxCrudField.tsx`) | rewrite | component `RgxCrudField` | R13 |
| `DcfCrudFormComponent` | component | `ngx-decaf-crud-form` | `lib/components/crud-form/crud-form.component.ts` | `RgxCrudForm` (`lib/components/crud-form/RgxCrudForm.tsx`) | rewrite | component `RgxCrudForm` | R13 |
| `DcfCrudWizardComponent` | component | `ngx-decaf-crud-wizard` | `lib/components/crud-wizard/crud-wizard.component.ts` | `RgxSteppedForm` (`lib/components/stepped-form/RgxSteppedForm.tsx`) | rewrite | component `RgxCrudWizard` | R13 |
| `DcfDropdownComponent` | component | `ngx-decaf-dropdown` | `lib/components/dropdown/dropdown.component.ts` | none | create | component `RgxDropdown` | R08 |
| `DcfDropdownItemComponent` | component | `ngx-decaf-dropdown-item` | `lib/components/dropdown/item/dropdown-item.component.ts` | none | create | component `RgxDropdownItem` | R08 |
| `DcfEditableTableComponent` | component | `ngx-decaf-editable-table` | `lib/components/editable-table/editable-table.component.ts` | none | create | component `RgxEditableTable` | R14 |
| `DcfEmptyStateComponent` | component | `ngx-decaf-empty-state` | `lib/components/empty-state/empty-state.component.ts` | `RgxEmptyState` (`lib/components/empty-state/RgxEmptyState.tsx`) | rewrite | component `RgxEmptyState` | R07 |
| `DcfFieldsetComponent` | component | `ngx-decaf-fieldset` | `lib/components/fieldset/fieldset.component.ts` | `RgxFieldset` (`lib/components/fieldset/RgxFieldset.tsx`) | rewrite | component `RgxFieldset` | R13 |
| `DcfFileUploadComponent` | component | `ngx-decaf-file-upload` | `lib/components/file-upload/file-upload.component.ts` | `RgxFileUpload` (`lib/components/file-upload/RgxFileUpload.tsx`) | rewrite | component `RgxFileUpload` | R13 |
| `DcfFilterComponent` | component | `ngx-decaf-filter` | `lib/components/filter/filter.component.ts` | `RgxFilter` (`lib/components/filter/RgxFilter.tsx`) | rewrite | component `RgxFilter` | R14 |
| `DcfCheckboxComponent` | component | `ngx-decaf-checkbox` | `lib/components/form-elements/checkbox/checkbox.component.ts` | none | create | component `RgxCheckbox` | R10 |
| `DcfDatePickerComponent` | component | `ngx-decaf-date-picker` | `lib/components/form-elements/date-picker/date-picker.component.ts` | none | create | component `RgxDatePicker` | R11 |
| `DcfFieldErrorComponent` | component | `ngx-decaf-field-error` | `lib/components/form-elements/error-message/error.component.ts` | none | create | component `RgxFieldError` | R10 |
| `DcfFileInputComponent` | component | `ngx-decaf-file-input` | `lib/components/form-elements/file-input/file-input.component.ts` | none | create | component `RgxFileInput` | R11 |
| `DcfFolderInputComponent` | component | `ngx-decaf-folder-input` | `lib/components/form-elements/folder-input/folder-input.component.ts` | none | create | component `RgxFolderInput` | R11 |
| `DcfInputFieldComponent` | component | `ngx-decaf-input` | `lib/components/form-elements/input-field/input-field.component.ts` | none | create | component `RgxInputField` | R10 |
| `DcfLabelComponent` | component | `ngx-decaf-label` | `lib/components/form-elements/label/label.component.ts` | none | create | component `RgxLabel` | R10 |
| `DcfMultiInputComponent` | component | `ngx-decaf-multi-input` | `lib/components/form-elements/multi-input/multi-input.component.ts` | none | create | component `RgxMultiInput` | R11 |
| `DcfMultiSelectComponent` | component | `ngx-decaf-multi-select` | `lib/components/form-elements/multi-select/multi-select.component.ts` | none | create | component `RgxMultiSelect` | R11 |
| `DcfPasswordFieldComponent` | component | `ngx-decaf-password-field` | `lib/components/form-elements/password-field/password-field.component.ts` | none | create | component `RgxPasswordField` | R10 |
| `DcfPinComponent` | component | `ngx-decaf-pin` | `lib/components/form-elements/pin/pin.component.ts` | none | create | component `RgxPin` | R10 |
| `DcfRadioComponent` | component | `ngx-decaf-radio` | `lib/components/form-elements/radio/radio.component.ts` | none | create | component `RgxRadio` | R10 |
| `DcfRangeComponent` | component | `ngx-decaf-range` | `lib/components/form-elements/range/range.component.ts` | none | create | component `RgxRange` | R10 |
| `DcfSelectComponent` | component | `ngx-decaf-select` | `lib/components/form-elements/select/select.component.ts` | none | create | component `RgxSelect` | R11 |
| `DcfTextAreaComponent` | component | `ngx-decaf-text-area` | `lib/components/form-elements/text-area/text-area.component.ts` | none | create | component `RgxTextArea` | R10 |
| `DcfTimePickerComponent` | component | `ngx-decaf-time-picker` | `lib/components/form-elements/time-picker/time-picker.component.ts` | none | create | component `RgxTimePicker` | R11 |
| `DcfIconComponent` | component | `ngx-decaf-icon` | `lib/components/icon/icon.component.ts` | `RgxIcon` (`lib/components/icon/RgxIcon.tsx`) | rewrite | component `RgxIcon` | R06 |
| `DcfImageComponent` | component | `ngx-decaf-image` | `lib/components/image/image.component.ts` | none | create | component `RgxImage` | R07 |
| `DcfImageGridComponent` | component | `ngx-decaf-image-grid` | `lib/components/image/image.component.ts` | none | create | component `RgxImageGrid` | R07 |
| `DcfResponsiveImageComponent` | component | `ngx-decaf-responsive-image` | `lib/components/image/responsive-image/responsive-image.component.ts` | none | create | component `RgxResponsiveImage` | R07 |
| `DcfThreeColumnImageGridComponent` | component | `ngx-decaf-three-column-image-grid` | `lib/components/image/three-column-image-grid/three-column-image-grid.component.ts` | none | create | component `RgxThreeColumnImageGrid` | R07 |
| `DcfTwoColumnImageGridComponent` | component | `ngx-decaf-two-column-image-grid` | `lib/components/image/two-column-image-grid/two-column-image-grid.component.ts` | none | create | component `RgxTwoColumnImageGrid` | R07 |
| `DcfIMenuComponent` | component | `ngx-decaf-imenu` | `lib/components/imenu/imenu.component.ts` | none | create | component `RgxIMenu` | R15 |
| `DcfColComponent` | component | `ngx-decaf-col` | `lib/components/layout/col/col.component.ts` | none | create | component `RgxCol` | R08 |
| `DcfFlexComponent` | component | `ngx-decaf-flex` | `lib/components/layout/flex/flex.component.ts` | none | create | component `RgxFlex` | R08 |
| `DcfGridComponent` | component | `ngx-decaf-grid` | `lib/components/layout/grid/grid.component.ts` | none | create | component `RgxGrid` | R08 |
| `DcfLayoutComponent` | component | `ngx-decaf-layout` | `lib/components/layout/layout.component.ts` | `RgxLayout` (`lib/components/layout/RgxLayout.tsx`) | rewrite | component `RgxLayout` | R08 |
| `DcfListItemComponent` | component | `ngx-decaf-list-item` | `lib/components/list/list-item/list-item.component.ts` | `RgxListItem` (`lib/components/list-item/RgxListItem.tsx`) | rewrite | component `RgxListItem` | R14 |
| `DcfListComponent` | component | `ngx-decaf-list` | `lib/components/list/list.component.ts` | `RgxList` (`lib/components/list/RgxList.tsx`) | rewrite | component `RgxList` | R14 |
| `DcfLoadingComponent` | component | `ngx-decaf-loading` | `lib/components/loading/loading.component.ts` | `markup inside RgxSpinner` (`lib/utils/RgxSpinner.ts`) | rewrite | component `RgxLoading` | R06 |
| `DcfMenuListComponent` | component | `ngx-decaf-menu-list` | `lib/components/menu/menu-list.component.ts` | none | create | component `RgxMenuList` | R15 |
| `DcfMenuComponent` | component | `ngx-decaf-menu` | `lib/components/menu/menu.component.ts` | none | create | component `RgxMenu` | R15 |
| `DcfModalConfirmComponent` | component | `ngx-decaf-modal-confirm` | `lib/components/modal/modal-confirm.component.ts` | `RgxModalConfirm` (`lib/components/modal/RgxModal.tsx`) | rewrite | component `RgxModalConfirm` | R09 |
| `DcfModalComponent` | component | `ngx-decaf-modal` | `lib/components/modal/modal.component.ts` | `RgxModal` (`lib/components/modal/RgxModal.tsx`) | rewrite | component `RgxModal` | R09 |
| `DcfOffcanvasComponent` | component | `ngx-decaf-offcanvas` | `lib/components/offcanvas/offcanvas.component.ts` | none | create | component `RgxOffcanvas` | R09 |
| `DcfPageComponent` | component | `ngx-decaf-page` | `lib/components/page/page.component.ts` | none | create | component `RgxPage` | R15 |
| `DcfPaginationComponent` | component | `ngx-decaf-pagination` | `lib/components/pagination/pagination.component.ts` | `RgxPagination` (`lib/components/pagination/RgxPagination.tsx`) | rewrite | component `RgxPagination` | R14 |
| `DcfProgressComponent` | component | `ngx-decaf-progress` | `lib/components/progress/progress.component.ts` | none | create | component `RgxProgress` | R06 |
| `DcfRendererComponent` | component | `ngx-decaf-renderer` | `lib/components/renderer/renderer.component.ts` | `RgxComponentRenderer + RgxModelRenderer` (`lib/components/component-renderer/RgxComponentRenderer.tsx`) | rewrite | component `RgxRenderer` | R12 |
| `DcfSearchbarComponent` | component | `ngx-decaf-searchbar` | `lib/components/searchbar/searchbar.component.ts` | `RgxSearchbar` (`lib/components/searchbar/RgxSearchbar.tsx`) | rewrite | component `RgxSearchbar` | R14 |
| `DcfSectionComponent` | component | `ngx-decaf-section` | `lib/components/section/section.component.ts` | none | create | component `RgxSection` | R13 |
| `DcfSpinnerComponent` | component | `ngx-decaf-spinner` | `lib/components/spinner/spinner.component.ts` | none | create | component `RgxSpinner` | R06 |
| `DcfHeaderComponent` | component | `ngx-decaf-header` | `lib/components/structure/header/header.component.ts` | none | create | component `RgxHeader` | R15 |
| `DcfShellComponent` | component | `ngx-decaf-shell` | `lib/components/structure/shell/shell.component.ts` | none | create | component `RgxShell` | R15 |
| `DcfTabComponent` | component | `ngx-decaf-tab` | `lib/components/tab/tab.component.ts` | none | create | component `RgxTab` | R08 |
| `DcfTableComponent` | component | `ngx-decaf-table` | `lib/components/table/table.component.ts` | `RgxTable` (`lib/components/table/RgxTable.tsx`) | rewrite | component `RgxTable` | R14 |
| `DcfToastComponent` | component | `ngx-decaf-toast` | `lib/components/toast/toast.component.ts` | `markup inside RgxToast` (`lib/utils/RgxToast.ts`) | rewrite | component `RgxToast` | R09 |
| `DcfLangToggleButtonComponent` | component | `ngx-decaf-lang-toggle-button` | `lib/components/utils/lang-toggle/lang-toggle-button.component.ts` | none | create | component `RgxLangToggleButton` | R15 |
| `DcfLogoComponent` | component | `ngx-decaf-logo` | `lib/components/utils/logo/logo.component.ts` | none | create | component `RgxLogo` | R06 |
| `DcfNotFoundComponent` | component | `ngx-decaf-not-found` | `lib/components/utils/not-found/not-found.component.ts` | none | create | component `RgxNotFound` | R15 |
| `DcfThemeToggleButtonComponent` | component | `ngx-decaf-theme-toggle-button` | `lib/components/utils/theme-toggle/theme-toggle-button.component.ts` | none | create | component `RgxThemeToggleButton` | R15 |
| `DcfBaseDirective` | directive | - | `lib/directives/base/base.directive.ts` | `RgxComponentDirective` (`lib/engine/RgxComponentDirective.ts`) | rewrite | hook `useRgxBase` | R02 |
| `DcfFormDirective` | directive | - | `lib/directives/form/form.directive.ts` | `RgxFormDirective` (`lib/engine/RgxFormDirective.ts`) | rewrite | hook `useRgxForm` | R03 |
| `DcfFormFieldDirective` | directive | - | `lib/directives/form-field/form-field.directive.ts` | `RgxFormFieldDirective` (`lib/engine/RgxFormFieldDirective.ts`) | rewrite | hook `useRgxField` | R03 |
| `DcfFormSelectorFieldDirective` | directive | - | `lib/directives/form-selector-field/form-selector-field.directive.ts` | none | create | hook `useRgxSelectorField` | R03 |
| `DcfGridDirective` | directive | `[dcf-grid], .dcf-grid` | `lib/directives/grid/grid.directive.ts` | none | create | hook `useRgxGrid` | R08 |
| `DcfListDirective` | directive | - | `lib/directives/list/list.directive.ts` | none | create | hook `useRgxList` | R04 |
| `DcfModelDirective` | directive | - | `lib/directives/model/model.directive.ts` | `RgxModelPageDirective` (`lib/engine/RgxModelPageDirective.ts`) | rewrite | hook `useRgxModel` | R04 |
| `DcfOverlayPanelDirective` | directive | `[dcfOverlayPanel]` | `lib/directives/overlay-panel/overlay-panel.directive.ts` | none | create | hook `useRgxOverlayPanel` | R08 |
| `DcfPageDirective` | directive | - | `lib/directives/page/page.directive.ts` | `RgxPageDirective` (`lib/engine/RgxPageDirective.ts`) | rewrite | hook `useRgxPage` | R15 |
| `DcfParentComponentDirective` | directive | - | `lib/directives/parent-component/parent-component.directive.ts` | `RgxParentComponentDirective` (`lib/engine/RgxParentComponentDirective.ts`) | rewrite | hook `useRgxParent` | R03 |
| `DcfRenderableComponentDirective` | directive | - | `lib/directives/renderable-component/renderable-component.directive.ts` | `RgxRenderableComponentDirective` (`lib/engine/RgxRenderableComponentDirective.ts`) | rewrite | hook `useRgxRenderable` | R12 |
| `DcfRepositoryDirective` | directive | - | `lib/directives/repository/repository.directive.ts` | `RgxRepositoryDirective` (`lib/engine/RgxRepositoryDirective.ts`) | rewrite | hook `useRgxRepository` | R04 |
| `DcfSvgDirective` | directive | `[ngx-decaf-svg]` | `lib/directives/svg/svg.directive.ts` | `RgxSvgDirective` (`lib/directives/RgxSvgDirective.ts`) | rewrite | hook `useRgxSvg` | R06 |
| `DcfTooltipDirective` | directive | `[ngx-decaf-tooltip]` | `lib/directives/tooltip/tooltip.directive.ts` | `RgxTooltip` (`lib/directives/RgxTooltip.tsx`) | rewrite | component `RgxTooltip` | R08 |
| `DcfVisibleWhenDirective` | directive | `[visibleWhen]` | `lib/directives/visible-when/visible-when.directive.ts` | none | create | component `RgxVisibleWhen` | R08 |
| `DcfGuard` | service | - | `lib/guards/DcfGuard.ts` | none | create | class `RgxGuard` | R15 |
| `AgentTranslateFallbackPipe` | pipe | `translateFallback` | `lib/i18n/agent-translate-fallback.pipe.ts` | none | create | function `translateFallback` | R02 |
| `DcfLinkComponent` | component | `ngx-decaf-link` | `lib/link/link.component.ts` | none | create | component `RgxLink` | R06 |
| `DcfSafeHtmlPipe` | pipe | `safeHtml` | `lib/pipes/safe-html/safe-html.pipe.ts` | `safeHtml, DecafSafeHtml` (`lib/pipes/safe-html.tsx`) | rewrite | component `DecafSafeHtml` (sanitizing, POLICY S1) | R02 |
| `DcfTranslatePipe` | pipe | `translate` | `lib/pipes/translate/translate.pipe.ts` | `translate, useTranslated` (`lib/pipes/translate.ts`) | rewrite | function `translate`, hook `useTranslate` | R02 |
| `DcfTruncatePipe` | pipe | `truncate` | `lib/pipes/truncate/truncate.pipe.ts` | `truncate` (`lib/pipes/truncate.ts`) | rewrite | function `truncate` | R02 |
| `NgxMediaService` | service | - | `lib/services/media/media.service.ts` | `RgxMediaService` (`lib/services/RgxMediaService.ts`) | rewrite | class `RgxMediaService` | R02 |
| `NgxMenuService` | service | - | `lib/services/menu/menu.service.ts` | none | create | class `RgxMenuService` | R02 |
| `NgxRouterService` | service | - | `lib/services/router/router.service.ts` | `RgxRouterService` (`lib/services/RgxRouterService.ts`) | rewrite | class `RgxRouterService` | R02 |
| `NgxTranslateService` | service | - | `lib/services/translate/translate.service.ts` | `RgxTranslateService` (`lib/services/RgxTranslateService.ts`) | rewrite | class `RgxTranslateService` | R02 |
| `DcfTextComponent` | component | `ngx-decaf-text` | `lib/text/text.component.ts` | none | create | component `RgxText` | R06 |

### builders

| for-angular class | Kind | Selector | File | for-react today | Action | Target | Row |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `DcfBuilderDashboardComponent` | component | `ngx-decaf-builder-dashboard` | `builders/dashboard/builder-dashboard.component.ts` | `RgxDashboard` (`lib/components/dashboard/RgxDashboard.tsx`) | rewrite | component `RgxBuilderDashboard` | R18 |
| `DcfDashboardCatalogService` | service | - | `builders/dashboard/dashboard-catalog.service.ts` | none | create | class `RgxDashboardCatalogService` | R18 |
| `DcfModelBuilderComponent` | component | `ngx-decaf-model-builder` | `builders/model/model-builder.component.ts` | `RgxModelBuilder` (`lib/components/model-builder/RgxModelBuilder.tsx`) | rewrite | component `RgxModelBuilder` | R18 |

### barcode

| for-angular class | Kind | Selector | File | for-react today | Action | Target | Row |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `DcfBarcodeComponent` | component | `ngx-decaf-barcode` | `barcode/components/barcode/barcode.component.ts` | `Barcode` (`barcode/components/Barcode.tsx`) | rewrite | component `RgxBarcode` | R19 |

### math

| for-angular class | Kind | Selector | File | for-react today | Action | Target | Row |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `DcfMathInputComponent` | component | `ngx-decaf-math-input` | `math/components/math-input/math-input.component.ts` | `MathInput` (`math/components/math-input/MathInput.tsx`) | rewrite | component `RgxMathInput` | R20 |

### code-editor

| for-angular class | Kind | Selector | File | for-react today | Action | Target | Row |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `DcfCodeEditorComponent` | component | `ngx-decaf-code-editor` | `code-editor/components/code-editor/code-editor.component.ts` | `CodeEditor` (`code-editor/components/code-editor/CodeEditor.tsx`) | rewrite | component `RgxCodeEditor` | R21 |

### charts

| for-angular class | Kind | Selector | File | for-react today | Action | Target | Row |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `DcfApexChartComponent` | component | `ngx-decaf-apex-chart` | `charts/components/apex/apex-chart/apex-chart.component.ts` | none | create | component `RgxApexChart` | R23 |
| `DcfApexBarChartComponent` | component | `ngx-decaf-apex-bar-chart` | `charts/components/apex/bar/apex-bar-chart.component.ts` | none | create | component `RgxApexBarChart` | R23 |
| `DcfApexFunnelChartComponent` | component | `ngx-decaf-apex-funnel-chart` | `charts/components/apex/funnel/apex-funnel-chart.component.ts` | none | create | component `RgxApexFunnelChart` | R23 |
| `DcfApexHeatmapChartComponent` | component | `ngx-decaf-apex-heatmap-chart` | `charts/components/apex/heatmap/apex-heatmap-chart.component.ts` | none | create | component `RgxApexHeatmapChart` | R23 |
| `DcfApexLineChartComponent` | component | `ngx-decaf-apex-line-chart` | `charts/components/apex/line/apex-line-chart.component.ts` | none | create | component `RgxApexLineChart` | R23 |
| `DcfApexPieChartComponent` | component | `ngx-decaf-apex-pie-chart` | `charts/components/apex/pie/apex-pie-chart.component.ts` | none | create | component `RgxApexPieChart` | R23 |
| `DcfApexRadarChartComponent` | component | `ngx-decaf-apex-radar-chart` | `charts/components/apex/radar/apex-radar-chart.component.ts` | none | create | component `RgxApexRadarChart` | R23 |
| `DcfApexRadialChartComponent` | component | `ngx-decaf-apex-radial-chart` | `charts/components/apex/radial/apex-radial-chart.component.ts` | none | create | component `RgxApexRadialChart` | R23 |
| `DcfApexScatterChartComponent` | component | `ngx-decaf-apex-scatter-chart` | `charts/components/apex/scatter/apex-scatter-chart.component.ts` | none | create | component `RgxApexScatterChart` | R23 |
| `DcfApexTreemapChartComponent` | component | `ngx-decaf-apex-treemap-chart` | `charts/components/apex/treemap/apex-treemap-chart.component.ts` | none | create | component `RgxApexTreemapChart` | R23 |
| `DcfBarChartComponent` | component | `ngx-decaf-bar-chart` | `charts/components/echarts/bar/bar-chart.component.ts` | `BarChart` (`charts/components/BaseChart.tsx`) | rewrite | component `RgxBarChart` | R22 |
| `DcfChartComponent` | component | `ngx-decaf-chart` | `charts/components/echarts/chart/chart.component.ts` | `BaseChart` (`charts/components/BaseChart.tsx`) | rewrite | component `RgxChart` | R22 |
| `DcfCurveEditorComponent` | component | `ngx-decaf-curve-editor` | `charts/components/echarts/curve-editor/curve-editor.component.ts` | `CurveEditor` (`charts/components/CurveEditor.tsx`) | rewrite | component `RgxCurveEditor` | R22 |
| `DcfLineChartComponent` | component | `ngx-decaf-line-chart` | `charts/components/echarts/line/line-chart.component.ts` | `LineChart` (`charts/components/BaseChart.tsx`) | rewrite | component `RgxLineChart` | R22 |
| `DcfPieChartComponent` | component | `ngx-decaf-pie-chart` | `charts/components/echarts/pie/pie-chart.component.ts` | `PieChart` (`charts/components/BaseChart.tsx`) | rewrite | component `RgxPieChart` | R22 |
| `DcfScatterChartComponent` | component | `ngx-decaf-scatter-chart` | `charts/components/echarts/scatter/scatter-chart.component.ts` | `ScatterChart` (`charts/components/BaseChart.tsx`) | rewrite | component `RgxScatterChart` | R22 |

### calendar

| for-angular class | Kind | Selector | File | for-react today | Action | Target | Row |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `DcfCalendarComponent` | component | `ngx-decaf-calendar` | `calendar/components/calendar/calendar.component.ts` | `Calendar` (`calendar/Calendar.tsx`) | rewrite | component `RgxCalendar` | R24 |

### cron

| for-angular class | Kind | Selector | File | for-react today | Action | Target | Row |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `DcfCronBuilderComponent` | component | `ngx-decaf-cron-builder` | `cron/components/cron-builder/cron-builder.component.ts` | `CronBuilder` (`cron/CronBuilder.tsx`) | rewrite | component `RgxCronBuilder` | R25 |
| `DcfCronSelectorFieldComponent` | component | `ngx-decaf-cron-selector-field` | `cron/components/cron-selector-field/cron-selector-field.component.ts` | `CronSelectorField` (`cron/CronSelectorField.tsx`) | rewrite | component `RgxCronSelectorField` | R25 |

### kanban

| for-angular class | Kind | Selector | File | for-react today | Action | Target | Row |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `DcfKanbanBoardComponent` | component | `ngx-decaf-kanban-board` | `kanban/components/kanban-board/kanban-board.component.ts` | `KanbanBoard` (`kanban/KanbanBoard.tsx`) | rewrite | component `RgxKanbanBoard` | R26 |
| `DcfKanbanCardComponent` | component | `ngx-decaf-kanban-card` | `kanban/components/kanban-card/kanban-card.component.ts` | `KanbanCard` (`kanban/KanbanCard.tsx`) | rewrite | component `RgxKanbanCard` | R26 |
| `DcfKanbanColumnComponent` | component | `ngx-decaf-kanban-column` | `kanban/components/kanban-column/kanban-column.component.ts` | `KanbanColumn` (`kanban/KanbanColumn.tsx`) | rewrite | component `RgxKanbanColumn` | R26 |
| `DcfKanbanCardDirective` | directive | `[ngx-decaf-kanban-card]` | `kanban/directives/kanban-template.directives.ts` | none | create | render prop `renderCard` | R26 |
| `DcfKanbanColumnHeaderDirective` | directive | `[ngx-decaf-kanban-column-header]` | `kanban/directives/kanban-template.directives.ts` | none | create | render prop `renderColumnHeader` | R26 |
| `DcfKanbanEmptyDirective` | directive | `[ngx-decaf-kanban-empty]` | `kanban/directives/kanban-template.directives.ts` | none | create | render prop `renderEmpty` | R26 |

### scrum

| for-angular class | Kind | Selector | File | for-react today | Action | Target | Row |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `DcfScrumBacklogComponent` | component | `ngx-decaf-scrum-backlog` | `scrum/components/scrum-backlog/scrum-backlog.component.ts` | `Backlog` (`scrum/Backlog.tsx`) | rewrite | component `RgxScrumBacklog` | R27 |
| `DcfScrumSprintBoardComponent` | component | `ngx-decaf-scrum-sprint-board` | `scrum/components/scrum-sprint-board/scrum-sprint-board.component.ts` | `SprintBoard` (`scrum/SprintBoard.tsx`) | rewrite | component `RgxScrumSprintBoard` | R27 |
| `DcfSprintSelectorComponent` | component | `ngx-decaf-sprint-selector` | `scrum/components/sprint-selector/sprint-selector.component.ts` | `SprintSelector` (`scrum/SprintSelector.tsx`) | rewrite | component `RgxSprintSelector` | R27 |

### gantt

| for-angular class | Kind | Selector | File | for-react today | Action | Target | Row |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `DcfGanttComponent` | component | `ngx-decaf-gantt` | `gantt/components/gantt/gantt.component.ts` | `Gantt` (`gantt/components/gantt/Gantt.tsx`) | rewrite | component `RgxGantt` | R28 |
| `DcfGanttBarDirective` | directive | `[ngx-decaf-gantt-bar]` | `gantt/directives/gantt-template.directives.ts` | none | create | render prop `renderBar` | R28 |
| `DcfGanttTaskDetailDirective` | directive | `[ngx-decaf-gantt-task-detail]` | `gantt/directives/gantt-template.directives.ts` | none | create | render prop `renderTaskDetail` | R28 |
| `DcfGanttEmptyDirective` | directive | `[ngx-decaf-gantt-empty]` | `gantt/directives/gantt-template.directives.ts` | none | create | render prop `renderEmpty` | R28 |

### storyboard

| for-angular class | Kind | Selector | File | for-react today | Action | Target | Row |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `DcfStoryboardTutorialComponent` | component | `ngx-decaf-storyboard-tutorial` | `storyboard/components/storyboard-tutorial/storyboard-tutorial.component.ts` | `StoryboardTutorial` (`storyboard/StoryboardTutorial.tsx`) | rewrite | component `RgxStoryboardTutorial` | R29 |
| `StoryboardTutorialService` | service | - | `storyboard/components/storyboard-tutorial/storyboard-tutorial.service.ts` | `StoryboardTutorialStore` (`storyboard/storyboard.store.ts`) | rewrite | class `StoryboardTutorialService` | R29 |

### camera

| for-angular class | Kind | Selector | File | for-react today | Action | Target | Row |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `DcfCameraComponent` | component | `ngx-decaf-camera` | `camera/camera/camera.component.ts` | none | create | component `RgxCamera` | R30 |

### scanner

| for-angular class | Kind | Selector | File | for-react today | Action | Target | Row |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `DcfScannerComponent` | component | `ngx-decaf-scanner` | `scanner/scanner/scanner.component.ts` | none | create | component `RgxScanner` | R31 |

### terminal

| for-angular class | Kind | Selector | File | for-react today | Action | Target | Row |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `TerminalApprovalComponent` | component | `ngx-decaf-terminal-approval` | `terminal/components/terminal-approval/terminal-approval.component.ts` | none | create | component `RgxTerminalApproval` | R32 |
| `TerminalEmulatorComponent` | component | `ngx-decaf-terminal-emulator` | `terminal/components/terminal-emulator/terminal-emulator.component.ts` | none | create | component `RgxTerminalEmulator` | R32 |
| `TerminalQuestionComponent` | component | `ngx-decaf-terminal-question` | `terminal/components/terminal-question/terminal-question.component.ts` | none | create | component `RgxTerminalQuestion` | R32 |
| `TerminalSurfaceComponent` | component | `ngx-decaf-terminal-surface` | `terminal/components/terminal-surface/terminal-surface.component.ts` | none | create | component `RgxTerminalSurface` | R32 |

### diagrams

| for-angular class | Kind | Selector | File | for-react today | Action | Target | Row |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `NgxGraphDirective` | directive | - | `diagrams/components/graph/NgxGraphDirective.ts` | none | create | hook `useGraphEditor` | R34 |
| `GraphEngineCapabilityApi` | service | - | `diagrams/components/graph/capabilities/GraphEngineCapabilityApi.ts` | `GraphEngineCapabilityApi` (`diagrams/capabilities/GraphEngineCapabilityApi.ts`) | rewrite | class `GraphEngineCapabilityApi` | R33 |
| `GraphEngineCapabilityService` | service | - | `diagrams/components/graph/capabilities/GraphEngineCapabilityService.ts` | `GraphEngineCapabilityService` (`diagrams/capabilities/GraphEngineCapabilityService.ts`) | rewrite | class `GraphEngineCapabilityService` | R33 |
| `GraphEngineCapabilityStore` | service | - | `diagrams/components/graph/capabilities/GraphEngineCapabilityStore.ts` | `GraphEngineCapabilityStore` (`diagrams/capabilities/GraphEngineCapabilityStore.ts`) | rewrite | class `GraphEngineCapabilityStore` | R33 |
| `GraphNodeCatalogApi` | service | - | `diagrams/components/graph/catalog/GraphNodeCatalogApi.ts` | `GraphNodeCatalogApi` (`diagrams/catalog/GraphNodeCatalogApi.ts`) | rewrite | class `GraphNodeCatalogApi` | R33 |
| `GraphNodeCatalogCompositeSource` | service | - | `diagrams/components/graph/catalog/GraphNodeCatalogCompositeSource.ts` | `GraphNodeCatalogCompositeSource` (`diagrams/catalog/GraphNodeCatalogCompositeSource.ts`) | rewrite | class `GraphNodeCatalogCompositeSource` | R33 |
| `GraphNodeCatalogService` | service | - | `diagrams/components/graph/catalog/GraphNodeCatalogService.ts` | `GraphNodeCatalogService` (`diagrams/catalog/GraphNodeCatalogService.ts`) | rewrite | class `GraphNodeCatalogService` | R33 |
| `GraphNodeCatalogStore` | service | - | `diagrams/components/graph/catalog/GraphNodeCatalogStore.ts` | `GraphNodeCatalogStore` (`diagrams/catalog/GraphNodeCatalogStore.ts`) | rewrite | class `GraphNodeCatalogStore` | R33 |
| `GraphNodeCatalogFixtureSource` | service | - | `diagrams/components/graph/catalog/GraphNodeManifestFixtures.ts` | `GraphNodeCatalogFixtureSource` (`diagrams/catalog/GraphNodeManifestFixtures.ts`) | rewrite | class `GraphNodeCatalogFixtureSource` | R33 |
| `GraphBoundaryNodeTemplateComponent` | component | `app-graph-boundary-node-template` | `diagrams/components/graph/components/boundary-node-template/boundary-node-template.component.ts` | `BoundaryNodeTemplate` (`diagrams/components/graph/BoundaryNodeTemplate.tsx`) | rewrite | component `GraphBoundaryNodeTemplate` | R34 |
| `GraphChatComponent` | component | `ngx-decaf-graph-chat` | `diagrams/components/graph/components/chat/chat.component.ts` | `GraphChatComponent` (`diagrams/components/graph/GraphChat.tsx`) | rewrite | component `GraphChat` | R34 |
| `GraphCodeEditorHostComponent` | component | `app-code-editor` | `diagrams/components/graph/components/feature-host/graph-code-editor-host.component.ts` | `GraphCodeEditorHostComponent` (`diagrams/components/graph/GraphFeatureHosts.tsx`) | rewrite | component `GraphCodeEditorHost` | R34 |
| `GraphModelBuilderHostComponent` | component | `ngx-decaf-model-builder` | `diagrams/components/graph/components/feature-host/graph-model-builder-host.component.ts` | `GraphModelBuilderHostComponent` (`diagrams/components/graph/GraphFeatureHosts.tsx`) | rewrite | component `GraphModelBuilderHost` | R34 |
| `GraphConditionEditorComponent` | component | `app-graph-condition-editor` | `diagrams/components/graph/components/graph-condition-editor/graph-condition-editor.component.ts` | `GraphConditionEditorComponent` (`diagrams/components/graph/GraphConditionEditor.tsx`) | rewrite | component `GraphConditionEditor` | R34 |
| `GraphEdgeTemplateComponent` | component | `ngx-decaf-graph-edge-template` | `diagrams/components/graph/components/graph-edge-template/graph-edge-template.component.ts` | `GraphEdgeTemplateComponent` (`diagrams/components/graph/GraphEdgeTemplate.tsx`) | rewrite | component `GraphEdgeTemplate` | R34 |
| `GraphEngineWorkflowPickerComponent` | component | `app-graph-engine-workflow-picker` | `diagrams/components/graph/components/graph-engine-workflow-picker/graph-engine-workflow-picker.component.ts` | `GraphEngineWorkflowPickerComponent` (`diagrams/components/graph/GraphEngineWorkflowPicker.tsx`) | rewrite | component `GraphEngineWorkflowPicker` | R34 |
| `GraphGhostNodeTemplateComponent` | component | `app-graph-ghost-node-template` | `diagrams/components/graph/components/graph-ghost-node-template/graph-ghost-node-template.component.ts` | `GraphGhostNodeTemplateComponent` (`diagrams/components/graph/GraphGhostNodeTemplate.tsx`) | rewrite | component `GraphGhostNodeTemplate` | R34 |
| `GraphHeaderbarComponent` | component | `ngx-decaf-graph-headerbar` | `diagrams/components/graph/components/graph-headerbar/graph-headerbar.component.ts` | `GraphHeaderbarComponent` (`diagrams/components/graph/GraphHeaderbar.tsx`) | rewrite | component `GraphHeaderbar` | R34 |
| `GraphIoViewerComponent` | component | `app-graph-io-viewer` | `diagrams/components/graph/components/graph-io-viewer/graph-io-viewer.component.ts` | `GraphIoViewerComponent` (`diagrams/components/graph/graph-io-viewer.component.tsx`) | rewrite | component `GraphIoViewer` | R34 |
| `GraphLogsWidgetComponent` | component | `app-graph-logs-widget` | `diagrams/components/graph/components/graph-logs-widget/graph-logs-widget.component.ts` | `GraphLogsWidgetComponent` (`diagrams/components/graph/graph-logs-widget.component.tsx`) | rewrite | component `GraphLogsWidget` | R34 |
| `GraphNodeEditModalComponent` | component | `app-graph-node-edit-modal` | `diagrams/components/graph/components/graph-node-edit-modal/graph-node-edit-modal.component.ts` | `GraphNodeEditModalComponent` (`diagrams/components/graph/GraphNodeEditModal.tsx`) | rewrite | component `GraphNodeEditModal` | R34 |
| `GraphNodeInlineEditorComponent` | component | `app-graph-node-inline-editor` | `diagrams/components/graph/components/graph-node-inspection/graph-node-inline-editor.component.ts` | `GraphNodeInlineEditorComponent` (`diagrams/components/graph/GraphInlineEditors.tsx`) | rewrite | component `GraphNodeInlineEditor` | R34 |
| `GraphNodeInspectionComponent` | component | `app-graph-node-inspection` | `diagrams/components/graph/components/graph-node-inspection/graph-node-inspection.component.ts` | `GraphNodeInspectionComponent` (`diagrams/components/graph/GraphNodeInspection.tsx`) | rewrite | component `GraphNodeInspection` | R34 |
| `GraphNodePinningService` | service | - | `diagrams/components/graph/components/graph-node-inspection/graph-node-pinning.service.ts` | none | create | class `GraphNodePinningService` | R34 |
| `GraphWorkflowInputEditorComponent` | component | `app-graph-workflow-input-editor` | `diagrams/components/graph/components/graph-node-inspection/graph-workflow-input-editor.component.ts` | `GraphWorkflowInputEditorComponent` (`diagrams/components/graph/GraphInlineEditors.tsx`) | rewrite | component `GraphWorkflowInputEditor` | R34 |
| `GraphNodeTemplateComponent` | component | `app-graph-node-template` | `diagrams/components/graph/components/graph-node-template/graph-node-template.component.ts` | `GraphNodeTemplateComponent` (`diagrams/components/graph/GraphNodeTemplate.tsx`) | rewrite | component `GraphNodeTemplate` | R34 |
| `GraphPortFieldComponent` | component | `app-graph-port-field` | `diagrams/components/graph/components/graph-port-field/graph-port-field.component.ts` | `GraphPortFieldComponent` (`diagrams/components/graph/GraphPortField.tsx`) | rewrite | component `GraphPortField` | R34 |
| `GraphCanvasControlService` | service | - | `diagrams/components/graph/components/graph-renderer/graph-canvas-control.service.ts` | none | create | class `GraphCanvasControlService` | R34 |
| `GraphRendererComponent` | component | `app-graph-renderer` | `diagrams/components/graph/components/graph-renderer/graph-renderer.component.ts` | `GraphRendererComponent` (`diagrams/components/graph/GraphRenderer.tsx`) | rewrite | component `GraphRenderer` | R34 |
| `GraphSwitchEditModalComponent` | component | `app-graph-switch-edit-modal` | `diagrams/components/graph/components/graph-switch-edit-modal/graph-switch-edit-modal.component.ts` | `GraphSwitchEditModalComponent` (`diagrams/components/graph/GraphSwitchEditModal.tsx`) | rewrite | component `GraphSwitchEditModal` | R34 |
| `GraphTemplatesGalleryComponent` | component | `ngx-decaf-graph-templates-gallery` | `diagrams/components/graph/components/graph-templates-gallery/graph-templates-gallery.component.ts` | none | create | component `GraphTemplatesGallery` | R34 |
| `GraphToolbarComponent` | component | `app-graph-toolbar` | `diagrams/components/graph/components/graph-toolbar/graph-toolbar.component.ts` | `GraphToolbarComponent` (`diagrams/components/graph/GraphToolbar.tsx`) | rewrite | component `GraphToolbar` | R34 |
| `GraphHomeComponent` | component | `ngx-decaf-graph-home` | `diagrams/components/graph/components/home/home.component.ts` | `GraphHomeComponent` (`diagrams/components/graph/GraphHome.tsx`) | rewrite | component `GraphHome` | R34 |
| `GraphSidebarMenuComponent` | component | `ngx-decaf-graph-sidebar-menu` | `diagrams/components/graph/components/sidebar-menu/sidebar-menu.component.ts` | `GraphSidebarMenuComponent` (`diagrams/components/graph/GraphSidebarMenu.tsx`) | rewrite | component `GraphSidebarMenu` | R34 |
| `GraphWorkflowDocumentStore` | service | - | `diagrams/components/graph/document/GraphWorkflowDocumentStore.ts` | `GraphWorkflowDocumentStore` (`diagrams/document/GraphWorkflowDocumentStore.ts`) | rewrite | class `GraphWorkflowDocumentStore` | R33 |
| `GraphExecutionService` | service | - | `diagrams/components/graph/execution/GraphExecutionService.ts` | `GraphExecutionService` (`diagrams/execution/GraphExecutionService.ts`) | rewrite | class `GraphExecutionService` | R33 |
| `GraphNodeExecutionService` | service | - | `diagrams/components/graph/execution/GraphNodeExecutionService.ts` | none | create | class `GraphNodeExecutionService` | R33 |
| `GraphTranslateService` | service | - | `diagrams/components/graph/i18n/graph-translate.service.ts` | `GraphTranslateService` (`diagrams/i18n/GraphTranslate.ts`) | rewrite | class `GraphTranslateService` | R33 |
| `GraphParameterFormBuilder` | service | - | `diagrams/components/graph/parameters/GraphParameterFormBuilder.ts` | `GraphParameterFormBuilder` (`diagrams/parameters/GraphParameterFormBuilder.ts`) | rewrite | class `GraphParameterFormBuilder` | R33 |
| `GraphParameterRendererRegistry` | service | - | `diagrams/components/graph/parameters/GraphParameterRendererRegistry.ts` | `GraphParameterRendererRegistry` (`diagrams/parameters/GraphParameterRendererRegistry.ts`) | rewrite | class `GraphParameterRendererRegistry` | R33 |
| `GraphBooleanParameterComponent` | component | `app-graph-boolean-parameter` | `diagrams/components/graph/parameters/components/graph-boolean-parameter.component.ts` | `GraphBooleanParameterComponent` (`diagrams/parameters/components/graph-boolean-parameter.component.tsx`) | rewrite | component `GraphBooleanParameter` | R34 |
| `GraphCodeParameterComponent` | component | `app-graph-code-parameter` | `diagrams/components/graph/parameters/components/graph-code-parameter.component.ts` | `GraphCodeParameterComponent` (`diagrams/parameters/components/graph-code-parameter.component.tsx`) | rewrite | component `GraphCodeParameter` | R34 |
| `GraphCollectionParameterComponent` | component | `app-graph-collection-parameter` | `diagrams/components/graph/parameters/components/graph-collection-parameter.component.ts` | `GraphCollectionParameterComponent` (`diagrams/parameters/components/graph-collection-parameter.component.tsx`) | rewrite | component `GraphCollectionParameter` | R34 |
| `GraphCredentialParameterComponent` | component | `app-graph-credential-parameter` | `diagrams/components/graph/parameters/components/graph-credential-parameter.component.ts` | `GraphCredentialParameterComponent` (`diagrams/parameters/components/graph-credential-parameter.component.tsx`) | rewrite | component `GraphCredentialParameter` | R34 |
| `GraphExpressionParameterComponent` | component | `app-graph-expression-parameter` | `diagrams/components/graph/parameters/components/graph-expression-parameter.component.ts` | `GraphExpressionParameterComponent` (`diagrams/parameters/components/graph-expression-parameter.component.tsx`) | rewrite | component `GraphExpressionParameter` | R34 |
| `GraphGenericParameterComponent` | component | `app-graph-generic-parameter` | `diagrams/components/graph/parameters/components/graph-generic-parameter.component.ts` | `GraphGenericParameterComponent` (`diagrams/parameters/components/graph-generic-parameter.component.tsx`) | rewrite | component `GraphGenericParameter` | R34 |
| `GraphHiddenParameterComponent` | component | `app-graph-hidden-parameter` | `diagrams/components/graph/parameters/components/graph-hidden-parameter.component.ts` | `GraphHiddenParameterComponent` (`diagrams/parameters/components/graph-hidden-parameter.component.tsx`) | rewrite | component `GraphHiddenParameter` | R34 |
| `GraphNoticeParameterComponent` | component | `app-graph-notice-parameter` | `diagrams/components/graph/parameters/components/graph-notice-parameter.component.ts` | `GraphNoticeParameterComponent` (`diagrams/parameters/components/graph-notice-parameter.component.tsx`) | rewrite | component `GraphNoticeParameter` | R34 |
| `GraphNumberParameterComponent` | component | `app-graph-number-parameter` | `diagrams/components/graph/parameters/components/graph-number-parameter.component.ts` | `GraphNumberParameterComponent` (`diagrams/parameters/components/graph-number-parameter.component.tsx`) | rewrite | component `GraphNumberParameter` | R34 |
| `GraphObjectParameterComponent` | component | `app-graph-object-parameter` | `diagrams/components/graph/parameters/components/graph-object-parameter.component.ts` | `GraphObjectParameterComponent` (`diagrams/parameters/components/graph-object-parameter.component.tsx`) | rewrite | component `GraphObjectParameter` | R34 |
| `GraphOptionsParameterComponent` | component | `app-graph-options-parameter` | `diagrams/components/graph/parameters/components/graph-options-parameter.component.ts` | `GraphOptionsParameterComponent` (`diagrams/parameters/components/graph-options-parameter.component.tsx`) | rewrite | component `GraphOptionsParameter` | R34 |
| `GraphParameterFieldComponent` | component | `app-graph-parameter-field` | `diagrams/components/graph/parameters/components/graph-parameter-field.component.ts` | `GraphParameterFieldComponent` (`diagrams/parameters/components/graph-parameter-field.component.tsx`) | rewrite | component `GraphParameterField` | R34 |
| `GraphResourceLocatorParameterComponent` | component | `app-graph-resource-locator-parameter` | `diagrams/components/graph/parameters/components/graph-resource-locator-parameter.component.ts` | `GraphResourceLocatorParameterComponent` (`diagrams/parameters/components/graph-resource-locator-parameter.component.tsx`) | rewrite | component `GraphResourceLocatorParameter` | R34 |
| `GraphTextParameterComponent` | component | `app-graph-text-parameter` | `diagrams/components/graph/parameters/components/graph-text-parameter.component.ts` | `GraphTextParameterComponent` (`diagrams/parameters/components/graph-text-parameter.component.tsx`) | rewrite | component `GraphTextParameter` | R34 |
| `GraphRunClient` | service | - | `diagrams/components/graph/runs/GraphRunClient.ts` | `GraphRunClient` (`diagrams/runs/GraphRunClient.ts`) | rewrite | class `GraphRunClient` | R33 |
| `GraphRunEventClient` | service | - | `diagrams/components/graph/runs/GraphRunEventClient.ts` | `GraphRunEventClient` (`diagrams/runs/GraphRunEventClient.ts`) | rewrite | class `GraphRunEventClient` | R33 |
| `GraphAutoSaveService` | service | - | `diagrams/components/graph/services/GraphAutoSaveService.ts` | `GraphAutoSaveService` (`diagrams/services/GraphAutoSaveService.ts`) | rewrite | class `GraphAutoSaveService` | R33 |
| `GraphHistoryService` | service | - | `diagrams/components/graph/services/GraphHistoryService.ts` | `GraphHistoryService` (`diagrams/services/GraphHistoryService.ts`) | rewrite | class `GraphHistoryService` | R33 |
| `GraphKeyboardShortcutsService` | service | - | `diagrams/components/graph/services/GraphKeyboardShortcutsService.ts` | `GraphKeyboardShortcutsService` (`diagrams/services/GraphKeyboardShortcutsService.ts`) | rewrite | class `GraphKeyboardShortcutsService` | R33 |
| `GraphMutationDetectorService` | service | - | `diagrams/components/graph/services/GraphMutationDetectorService.ts` | `GraphMutationDetectorService` (`diagrams/services/GraphMutationDetectorService.ts`) | rewrite | class `GraphMutationDetectorService` | R33 |
| `GraphSaveService` | service | - | `diagrams/components/graph/services/GraphSaveService.ts` | `GraphSaveService` (`diagrams/services/GraphSaveService.ts`) | rewrite | class `GraphSaveService` | R33 |
| `GraphWorkflowTransferService` | service | - | `diagrams/components/graph/services/GraphWorkflowTransferService.ts` | none | create | class `GraphWorkflowTransferService` | R33 |
| `GraphWorkflowValidateClient` | service | - | `diagrams/components/graph/validation/GraphWorkflowValidateClient.ts` | `GraphWorkflowValidateClient` (`diagrams/validation/GraphWorkflowValidateClient.ts`) | rewrite | class `GraphWorkflowValidateClient` | R33 |

## 2. Other for-angular source modules

Engine, handlers, stores, helpers and types that carry no Angular class decorator. Barrels and `theme.ts` files are not listed:
a barrel follows its folder and a `theme.ts` follows its component.

| for-angular module | for-react today | Action | Row |
| --- | --- | --- | --- |
| `barcode/barcode-renderer/barcode-renderer.ts` | `barcode/components/barcode-renderer.ts` | rewrite | R19 |
| `barcode/barcode-renderer/constants.ts` | none | create | R19 |
| `barcode/barcode-renderer/interfaces.ts` | none | create | R19 |
| `barcode/barcode-renderer/types.ts` | none | create | R19 |
| `builders/dashboard/builder-dashboard.types.ts` | `lib/components/dashboard/dashboard.types.ts` | rewrite | R18 |
| `builders/dashboard/builder-dashboard.utils.ts` | `lib/components/dashboard/dashboard.utils.ts` | rewrite | R18 |
| `calendar/components/calendar/calendar.utils.ts` | `calendar/calendar.utils.ts` | rewrite | R24 |
| `camera/camera/camera.helpers.ts` | none | create | R30 |
| `charts/components/apex/apex-config.ts` | none | create | R23 |
| `charts/components/apex/apex-options.ts` | none | create | R23 |
| `charts/components/echarts/chart-config.models.ts` | `charts/chart-config.models.ts` | rewrite | R22 |
| `charts/components/echarts/chart-options.ts` | `charts/chart-options.ts` | rewrite | R22 |
| `charts/components/echarts/curve-editor/curve-interpolation.ts` | `charts/curve-interpolation.ts` | rewrite | R22 |
| `charts/components/echarts/echarts-presets.ts` | none | create | R22 |
| `charts/components/echarts/echarts-runtime.ts` | `charts/register-charts.ts` | rewrite | R22 |
| `charts/components/echarts/echarts-sanitize.ts` | none | create | R22 |
| `charts/components/echarts/echarts-theme.ts` | none | create | R22 |
| `charts/components/echarts/virtual-dataset.ts` | `charts/virtual-dataset.ts` | rewrite | R22 |
| `cron/components/cron-builder/half-hour-step.ts` | none | create | R25 |
| `diagrams/components/graph/capabilities/GraphEngineCapability.ts` | `diagrams/capabilities/GraphEngineCapability.ts` | rewrite | R33 |
| `diagrams/components/graph/capabilities/GraphEngineCapabilityGates.ts` | `diagrams/capabilities/GraphEngineCapabilityGates.ts` | rewrite | R33 |
| `diagrams/components/graph/catalog/GraphNodeBackendCatalogueKinds.ts` | none | create | R33 |
| `diagrams/components/graph/catalog/GraphNodeCatalogReader.ts` | `diagrams/catalog/GraphNodeCatalogReader.ts` | rewrite | R33 |
| `diagrams/components/graph/catalog/GraphNodeManifestSnapshot.ts` | `diagrams/catalog/GraphNodeManifestSnapshot.ts` | rewrite | R33 |
| `diagrams/components/graph/catalog/GraphNodeResolution.ts` | `diagrams/catalog/GraphNodeResolution.ts` | rewrite | R33 |
| `diagrams/components/graph/components/feature-host/graph-feature-components.ts` | none | create | R34 |
| `diagrams/components/graph/components/feature-host/graph-feature-host-helpers.ts` | none | create | R34 |
| `diagrams/components/graph/components/for-angular-graph-components.module.ts` | none | do not port | R34 |
| `diagrams/components/graph/components/graph-node-template/graph-node-status.ts` | none | create | R34 |
| `diagrams/components/graph/components/graph-port-field/graph-port-value.ts` | `diagrams/components/graph/graph-port-value.ts` | rewrite | R34 |
| `diagrams/components/graph/components/graph-port-field/graph-preview.ts` | none | create | R34 |
| `diagrams/components/graph/components/graph-renderer/graph-node-picker.ts` | none | create | R34 |
| `diagrams/components/graph/document/GraphCanvasAnnotations.ts` | none | create | R33 |
| `diagrams/components/graph/document/GraphCanvasPortIds.ts` | none | create | R33 |
| `diagrams/components/graph/document/GraphDiagramAdapter.ts` | `diagrams/document/GraphDiagramAdapter.ts` | rewrite | R33 |
| `diagrams/components/graph/document/GraphDiagramMutationTranslator.ts` | `diagrams/document/GraphDiagramMutationTranslator.ts` | rewrite | R33 |
| `diagrams/components/graph/document/GraphDocumentCommands.ts` | `diagrams/document/GraphDocumentCommands.ts` | rewrite | R33 |
| `diagrams/components/graph/document/GraphDocumentMutation.ts` | `diagrams/document/GraphDocumentMutation.ts` | rewrite | R33 |
| `diagrams/components/graph/document/GraphDocumentSelectors.ts` | `diagrams/document/GraphDocumentSelectors.ts` | rewrite | R33 |
| `diagrams/components/graph/document/GraphNodePaletteFactory.ts` | `diagrams/document/GraphNodePaletteFactory.ts` | rewrite | R33 |
| `diagrams/components/graph/document/GraphNodeValueHydration.ts` | `diagrams/document/GraphNodeValueHydration.ts` | rewrite | R33 |
| `diagrams/components/graph/document/GraphWorkflowLayoutLoader.ts` | `diagrams/document/GraphWorkflowLayoutLoader.ts` | rewrite | R33 |
| `diagrams/components/graph/document/LoopChainRepair.ts` | `diagrams/document/LoopChainRepair.ts` | rewrite | R33 |
| `diagrams/components/graph/execution/GhostNodeStore.ts` | `diagrams/execution/GhostNodeStore.ts` | rewrite | R33 |
| `diagrams/components/graph/execution/GraphExecutionStateMapper.ts` | `diagrams/execution/GraphExecutionStateMapper.ts` | rewrite | R33 |
| `diagrams/components/graph/execution/GraphExecutionStateService.ts` | `diagrams/execution/GraphExecutionStateService.ts` | rewrite | R33 |
| `diagrams/components/graph/execution/GraphInspectionStore.ts` | `diagrams/execution/GraphInspectionStore.ts` | rewrite | R33 |
| `diagrams/components/graph/execution/GraphRunLogStore.ts` | `diagrams/execution/GraphRunLogStore.ts` | rewrite | R33 |
| `diagrams/components/graph/execution/GraphSelectionStore.ts` | `diagrams/execution/GraphSelectionStore.ts` | rewrite | R33 |
| `diagrams/components/graph/interfaces.ts` | `diagrams/interfaces.ts` | rewrite | R33 |
| `diagrams/components/graph/n8n/GraphN8nImport.ts` | none | create | R33 |
| `diagrams/components/graph/parameters/GraphParameterRendererContract.ts` | `diagrams/parameters/GraphParameterRendererContract.ts` | rewrite | R33 |
| `diagrams/components/graph/parameters/GraphParameterValidationMapper.ts` | `diagrams/parameters/GraphParameterValidationMapper.ts` | rewrite | R33 |
| `diagrams/components/graph/parameters/GraphParameterVisibilityEvaluator.ts` | `diagrams/parameters/GraphParameterVisibilityEvaluator.ts` | rewrite | R33 |
| `diagrams/components/graph/port-zones.ts` | `diagrams/port-zones.ts` | rewrite | R33 |
| `diagrams/components/graph/runs/GraphRunPresentation.ts` | `diagrams/runs/GraphRunPresentation.ts` | rewrite | R33 |
| `diagrams/components/graph/runs/GraphRunStateStore.ts` | `diagrams/runs/GraphRunStateStore.ts` | rewrite | R33 |
| `diagrams/components/graph/templates/GraphWorkflowTemplates.ts` | none | create | R33 |
| `diagrams/components/graph/tokens/graph-configuration.tokens.ts` | `diagrams/tokens/graph-configuration.tokens.ts` | rewrite | R34 |
| `diagrams/components/graph/tokens/graph-design.tokens.ts` | none | create | R34 |
| `diagrams/components/graph/types.ts` | `diagrams/types.ts` | rewrite | R33 |
| `diagrams/components/graph/utils.ts` | `diagrams/utils.ts` | rewrite | R33 |
| `diagrams/components/graph/utils/graphAngularServiceShare.ts` | none | do not port | R33 |
| `diagrams/components/graph/validation/GraphWorkflowValidityStore.ts` | `diagrams/validation/GraphWorkflowValidityStore.ts` | rewrite | R33 |
| `diagrams/components/graph/workflow-inputs.ts` | `diagrams/workflow-inputs.ts` | rewrite | R33 |
| `diagrams/structured-output.ts` | `lib/utils/structured-output.ts` | rewrite | R33 |
| `gantt/components/gantt/gantt-locale.ts` | none | create | R28 |
| `gantt/components/gantt/gantt-mapping.ts` | `gantt/components/gantt/gantt-mapping.ts` | rewrite | R28 |
| `gantt/components/gantt/gantt-task-detail.handler.ts` | none | create | R28 |
| `gantt/components/gantt/gantt-task-detail.model.ts` | none | create | R28 |
| `gantt/components/gantt/gantt.utils.ts` | none | create | R28 |
| `kanban/components/kanban-board/kanban-board.utils.ts` | `kanban/kanban.utils.ts` | rewrite | R26 |
| `kanban/helpers.ts` | none | create | R26 |
| `kanban/interfaces.ts` | `kanban/kanban.types.ts` | rewrite | R26 |
| `kanban/types.ts` | `kanban/kanban.types.ts` | rewrite | R26 |
| `lib/components/form-elements/folder-input/paths.ts` | none | create | R11 |
| `lib/components/form-elements/pin/pin-modal.ts` | none | create | R10 |
| `lib/components/image/image-grid.theme.ts` | none | create | R07 |
| `lib/components/image/image.theme.ts` | none | create | R07 |
| `lib/components/layout/layout.helpers.ts` | none | create | R08 |
| `lib/components/menu/menu.builder.ts` | none | create | R15 |
| `lib/components/structure/shell/ShellModel.ts` | none | create | R15 |
| `lib/directives/base/helpers.ts` | none | create | R02 |
| `lib/directives/form-field/config.ts` | none | create | R03 |
| `lib/directives/grid/constants.ts` | none | create | R08 |
| `lib/directives/grid/helpers.ts` | none | create | R08 |
| `lib/directives/grid/interfaces.ts` | none | create | R08 |
| `lib/directives/overlay-panel/overlay-panel.helpers.ts` | none | create | R08 |
| `lib/directives/repository/config.ts` | none | create | R04 |
| `lib/directives/tooltip/config.ts` | none | create | R08 |
| `lib/directives/visible-when/config.ts` | none | create | R08 |
| `lib/engine/NgxRenderingEngine.ts` | `lib/engine/RgxRenderingEngine.tsx` | rewrite | R01 |
| `lib/engine/decorators.ts` | `lib/engine/decorators.ts` | rewrite | R04 |
| `lib/engine/helpers.ts` | `lib/engine/helpers.ts` | rewrite | R04 |
| `lib/engine/interfaces.ts` | `lib/engine/interfaces.ts` | rewrite | R01 |
| `lib/engine/routes.ts` | none | create | R15 |
| `lib/engine/types.ts` | `lib/engine/types.ts` | rewrite | R01 |
| `lib/engine/uidecorators/DecafComponent.ts` | none | create | R01 |
| `lib/engine/uidecorators/constants.ts` | none | create | R15 |
| `lib/engine/uidecorators/decorators.ts` | none | create | R15 |
| `lib/engine/uidecorators/interfaces.ts` | none | create | R15 |
| `lib/engine/uidecorators/readers.ts` | none | create | R01 |
| `lib/engine/uidecorators/types.ts` | none | create | R15 |
| `lib/engine/uidecorators/utils.ts` | none | create | R15 |
| `lib/for-angular-common.module.ts` | `lib/for-react-common.ts` | do not port | R16 |
| `lib/handlers/NgxEventHandler.ts` | none | create | R04 |
| `lib/handlers/NgxTransactionHandler.ts` | none | create | R04 |
| `lib/i18n/FakeLoader.ts` | `lib/i18n/FakeLoader.ts` | rewrite | R02 |
| `lib/i18n/Loader.ts` | `lib/i18n/Loader.ts` | rewrite | R02 |
| `lib/services/NgxFormService/NgxFormService.ts` | `lib/engine/RgxFormService.ts` | rewrite | R03 |
| `lib/shared/SessionRamAdapter.ts` | `lib/engine/SessionRamAdapter.ts` | rewrite | R04 |
| `lib/shared/ValidatorFactory.ts` | `lib/engine/ValidatorFactory.ts` | rewrite | R03 |
| `lib/shared/constants.ts` | `lib/engine/constants.ts` | rewrite | R01 |
| `lib/shared/dynamic-components.ts` | `lib/engine/ComponentRegistry.ts` | rewrite | R01 |
| `lib/shared/helpers.ts` | `lib/utils/helpers.ts` | rewrite | R01 |
| `lib/shared/interfaces.ts` | `lib/engine/interfaces.ts` | rewrite | R01 |
| `lib/shared/providers.ts` | `lib/engine/providers.tsx` | rewrite | R04 |
| `lib/shared/theme-testing.ts` | none | create | R05 |
| `lib/shared/tokens.ts` | none | create | R03 |
| `lib/shared/types.ts` | `lib/engine/types.ts` | rewrite | R01 |
| `lib/storage/NgxIndexedDbKeyProvider.ts` | none | create | R02 |
| `lib/storage/NgxPassphraseKeyProvider.ts` | none | create | R02 |
| `lib/storage/NgxStorage.ts` | none | create | R02 |
| `lib/storage/constants.ts` | none | create | R02 |
| `lib/storage/crypto.ts` | none | create | R02 |
| `lib/storage/interfaces.ts` | none | create | R02 |
| `lib/utils/DecafFakerRepository.ts` | `lib/utils/DecafFakerRepository.ts` | rewrite | R04 |
| `lib/utils/NgxSpinner.ts` | `lib/utils/RgxSpinner.ts` | rewrite | R09 |
| `lib/utils/NgxToast.ts` | `lib/utils/RgxToast.ts` | rewrite | R09 |
| `math/components/math-input/virtual-keyboard.ts` | none | create | R20 |
| `scanner/scanner/scanner.helpers.ts` | none | create | R31 |
| `scrum/constants.ts` | none | create | R27 |
| `scrum/helpers.ts` | none | create | R27 |
| `scrum/interfaces.ts` | `scrum/scrum.types.ts` | rewrite | R27 |
| `scrum/types.ts` | `scrum/scrum.types.ts` | rewrite | R27 |
| `storyboard/components/storyboard-tutorial/storyboard-tutorial.completion.ts` | `storyboard/storyboard.completion.ts` | rewrite | R29 |
| `storyboard/components/storyboard-tutorial/storyboard-tutorial.dom.ts` | none | create | R29 |
| `storyboard/components/storyboard-tutorial/storyboard-tutorial.engine.ts` | `storyboard/storyboard.engine.ts` | rewrite | R29 |
| `storyboard/components/storyboard-tutorial/storyboard-tutorial.focus.ts` | `storyboard/storyboard.focus.ts` | rewrite | R29 |
| `storyboard/components/storyboard-tutorial/storyboard-tutorial.message.ts` | `storyboard/storyboard.message.ts` | rewrite | R29 |
| `storyboard/components/storyboard-tutorial/storyboard-tutorial.serialization.ts` | none | create | R29 |
| `storyboard/components/storyboard-tutorial/storyboard-tutorial.types.ts` | `storyboard/storyboard.types.ts` | rewrite | R29 |
| `terminal/components/terminal-emulator/terminal-cursor.ts` | none | create | R32 |
| `terminal/components/terminal-emulator/terminal-ime.ts` | none | create | R32 |
| `terminal/components/terminal-emulator/terminal-theme.ts` | none | create | R32 |
| `terminal/types.ts` | none | create | R32 |

`do not port`: `ForAngularCommonModule`, `ForAngularGraphComponentsModule` and `graphAngularServiceShare` exist only for
Angular modules and dependency injection.

## 3. for-react without a for-angular equivalent

### 3.1 Components removed (AD-001)

| for-react | Where | Why | Row |
| --- | --- | --- | --- |
| `CronSelector` (aliases `CronSelectorComponent`, `RgxCronSelector`; tag `ngx-decaf-cron-selector`) | `cron/CronSelector.tsx`, `cron/CronSelector.css` | for-angular has only the cron builder and the cron selector field | R25 |
| `AgentChat` | `agent/components/` | the `agent` entry left for-angular on 2026-12-26 (`5229227c`, "it belongs to the harness") | R17 |
| `ChatAgentStep` | `agent/components/` | the `agent` entry left for-angular on 2026-12-26 (`5229227c`, "it belongs to the harness") | R17 |
| `ChatApproval` | `agent/components/` | the `agent` entry left for-angular on 2026-12-26 (`5229227c`, "it belongs to the harness") | R17 |
| `ChatArtifactConsole` | `agent/components/` | the `agent` entry left for-angular on 2026-12-26 (`5229227c`, "it belongs to the harness") | R17 |
| `ChatArtifactDiff` | `agent/components/` | the `agent` entry left for-angular on 2026-12-26 (`5229227c`, "it belongs to the harness") | R17 |
| `ChatArtifactDocument` | `agent/components/` | the `agent` entry left for-angular on 2026-12-26 (`5229227c`, "it belongs to the harness") | R17 |
| `ChatArtifactEditor` | `agent/components/` | the `agent` entry left for-angular on 2026-12-26 (`5229227c`, "it belongs to the harness") | R17 |
| `ChatArtifactSkeleton` | `agent/components/` | the `agent` entry left for-angular on 2026-12-26 (`5229227c`, "it belongs to the harness") | R17 |
| `ChatArtifactToolbar` | `agent/components/` | the `agent` entry left for-angular on 2026-12-26 (`5229227c`, "it belongs to the harness") | R17 |
| `ChatArtifactVersionFooter` | `agent/components/` | the `agent` entry left for-angular on 2026-12-26 (`5229227c`, "it belongs to the harness") | R17 |
| `ChatArtifact` | `agent/components/` | the `agent` entry left for-angular on 2026-12-26 (`5229227c`, "it belongs to the harness") | R17 |
| `ChatAttachmentInput` | `agent/components/` | the `agent` entry left for-angular on 2026-12-26 (`5229227c`, "it belongs to the harness") | R17 |
| `ChatAttachmentPart` | `agent/components/` | the `agent` entry left for-angular on 2026-12-26 (`5229227c`, "it belongs to the harness") | R17 |
| `ChatAttachmentPreview` | `agent/components/` | the `agent` entry left for-angular on 2026-12-26 (`5229227c`, "it belongs to the harness") | R17 |
| `ChatCodeBlock` | `agent/components/` | the `agent` entry left for-angular on 2026-12-26 (`5229227c`, "it belongs to the harness") | R17 |
| `ChatComposer` | `agent/components/` | the `agent` entry left for-angular on 2026-12-26 (`5229227c`, "it belongs to the harness") | R17 |
| `ChatConversation` | `agent/components/` | the `agent` entry left for-angular on 2026-12-26 (`5229227c`, "it belongs to the harness") | R17 |
| `ChatGreeting` | `agent/components/` | the `agent` entry left for-angular on 2026-12-26 (`5229227c`, "it belongs to the harness") | R17 |
| `ChatHeader` | `agent/components/` | the `agent` entry left for-angular on 2026-12-26 (`5229227c`, "it belongs to the harness") | R17 |
| `ChatHistoryItem` | `agent/components/` | the `agent` entry left for-angular on 2026-12-26 (`5229227c`, "it belongs to the harness") | R17 |
| `ChatHistory` | `agent/components/` | the `agent` entry left for-angular on 2026-12-26 (`5229227c`, "it belongs to the harness") | R17 |
| `ChatIcon` | `agent/components/` | the `agent` entry left for-angular on 2026-12-26 (`5229227c`, "it belongs to the harness") | R17 |
| `ChatKnowledgeBaseSelector` | `agent/components/` | the `agent` entry left for-angular on 2026-12-26 (`5229227c`, "it belongs to the harness") | R17 |
| `ChatMessageActions` | `agent/components/` | the `agent` entry left for-angular on 2026-12-26 (`5229227c`, "it belongs to the harness") | R17 |
| `ChatMessageEditor` | `agent/components/` | the `agent` entry left for-angular on 2026-12-26 (`5229227c`, "it belongs to the harness") | R17 |
| `ChatMessage` | `agent/components/` | the `agent` entry left for-angular on 2026-12-26 (`5229227c`, "it belongs to the harness") | R17 |
| `ChatModelSelector` | `agent/components/` | the `agent` entry left for-angular on 2026-12-26 (`5229227c`, "it belongs to the harness") | R17 |
| `ChatNestedAgent` | `agent/components/` | the `agent` entry left for-angular on 2026-12-26 (`5229227c`, "it belongs to the harness") | R17 |
| `ChatNotification` | `agent/components/` | the `agent` entry left for-angular on 2026-12-26 (`5229227c`, "it belongs to the harness") | R17 |
| `ChatProgress` | `agent/components/` | the `agent` entry left for-angular on 2026-12-26 (`5229227c`, "it belongs to the harness") | R17 |
| `ChatReasoning` | `agent/components/` | the `agent` entry left for-angular on 2026-12-26 (`5229227c`, "it belongs to the harness") | R17 |
| `ChatSlashCommands` | `agent/components/` | the `agent` entry left for-angular on 2026-12-26 (`5229227c`, "it belongs to the harness") | R17 |
| `ChatStructuredObject` | `agent/components/` | the `agent` entry left for-angular on 2026-12-26 (`5229227c`, "it belongs to the harness") | R17 |
| `ChatSuggestedActions` | `agent/components/` | the `agent` entry left for-angular on 2026-12-26 (`5229227c`, "it belongs to the harness") | R17 |
| `ChatSuggestionDialog` | `agent/components/` | the `agent` entry left for-angular on 2026-12-26 (`5229227c`, "it belongs to the harness") | R17 |
| `ChatTelemetry` | `agent/components/` | the `agent` entry left for-angular on 2026-12-26 (`5229227c`, "it belongs to the harness") | R17 |
| `ChatThinkingMessage` | `agent/components/` | the `agent` entry left for-angular on 2026-12-26 (`5229227c`, "it belongs to the harness") | R17 |
| `ChatToolOrders` | `agent/components/` | the `agent` entry left for-angular on 2026-12-26 (`5229227c`, "it belongs to the harness") | R17 |
| `ChatToolTracker` | `agent/components/` | the `agent` entry left for-angular on 2026-12-26 (`5229227c`, "it belongs to the harness") | R17 |
| `ChatToolWeather` | `agent/components/` | the `agent` entry left for-angular on 2026-12-26 (`5229227c`, "it belongs to the harness") | R17 |
| `ChatTool` | `agent/components/` | the `agent` entry left for-angular on 2026-12-26 (`5229227c`, "it belongs to the harness") | R17 |
| `ChatVisibilitySelector` | `agent/components/` | the `agent` entry left for-angular on 2026-12-26 (`5229227c`, "it belongs to the harness") | R17 |
| `ChatWorkflowStatus` | `agent/components/` | the `agent` entry left for-angular on 2026-12-26 (`5229227c`, "it belongs to the harness") | R17 |
| `DswComposerShell` | `agent/components/` | the `agent` entry left for-angular on 2026-12-26 (`5229227c`, "it belongs to the harness") | R17 |
| `DswSessionHeader` | `agent/components/` | the `agent` entry left for-angular on 2026-12-26 (`5229227c`, "it belongs to the harness") | R17 |
| `DswSettingsDrawer` | `agent/components/` | the `agent` entry left for-angular on 2026-12-26 (`5229227c`, "it belongs to the harness") | R17 |
| `DswSidebar` | `agent/components/` | the `agent` entry left for-angular on 2026-12-26 (`5229227c`, "it belongs to the harness") | R17 |

Total: 48 components. With them R17 removes the rest of `src/agent` (16 modules: `i18n/agentTranslate.ts`, `models/AgentChatComposerModel.ts`, `models/AgentChatMessageModel.ts`, `react/AgentChatProvider.tsx`, `react/agentChatStore.ts`, `react/useAgentChat.ts`, `services/AgentChatFakeTransport.ts`, `services/AgentChatLegacyChatTransportAdapter.ts`, `services/GraphRunAgentChatTransport.ts`, `services/InMemoryAgentChatHistorySource.ts`, `services/InMemoryAgentKnowledgeBaseSource.ts`, `services/agentEnvelopeChunks.ts`, `services/agentEnvelopeFold.ts`, `services/agentTranscriptMarkdown.ts`, `types.ts`, `utils/agentMediaUrl.ts`),
plus the wiring listed in the R17 row of [roadmap.md](roadmap.md).

### 3.2 Components whose tag or class disappears because another one replaces them

| for-react today | Replaced by | Row |
| --- | --- | --- |
| `RgxComponentRenderer` (`ngx-decaf-component-renderer`) and `RgxModelRenderer` (`ngx-decaf-model-renderer`) | `RgxRenderer` (`ngx-decaf-renderer`), delivered by R12; the old pair leaves with the legacy engine path | R13 |
| `RgxSteppedForm` (`ngx-decaf-stepped-form`) | `RgxCrudWizard` (`ngx-decaf-crud-wizard`) | R13 |
| `RgxDashboard` (`ngx-decaf-dashboard`) in `src/lib` | `RgxBuilderDashboard` (`ngx-decaf-builder-dashboard`) in `src/builders` | R18 |
| `RgxModelBuilder` in `src/lib` | the same component in `src/builders` | R18 |
| the seven abstract `Rgx*Directive` classes of `src/lib/engine` that no component extends | the hooks of section 1, delivered by R02, R03, R04, R12 and R15. The classes extend each other and use `RgxEventEmitter`, so all of them leave together | R16 |
| `RgxRepositoryDirective` / `RgxSvgDirective` | `useRgxRepository` / `useRgxSvg` | R04 / R06 |
| `*Component` and unprefixed aliases in the entries (`KanbanBoardComponent`, `RgxKanban`, ...) | one name per component (Q2) | each entry row |

### 3.3 Other files

| for-react file | Action | Note | Row |
| --- | --- | --- | --- |
| `calendar/calendar.locales.ts` | rewrite | locale loading for `react-day-picker`; stays | R24 |
| `calendar/calendar.types.ts` | merge | into the calendar `theme.ts` | R24 |
| `charts/chart.types.ts` | merge | into each chart `theme.ts` and the entry types | R22 |
| `charts/hooks/useECharts.ts` | rewrite | React-only lifecycle hook; stays | R22 |
| `cron/CronSelector.tsx` | delete | for-angular has only `ngx-decaf-cron-builder` and `ngx-decaf-cron-selector-field`; `CronSelectorField` and `CronBuilder` import from it today, so R25 cuts those imports first | R25 |
| `cron/cron-utils.ts` | merge | into the cron builder folder | R25 |
| `diagrams/components/graph/GraphCanvasContext.ts` | rewrite | React-only context that replaces `GraphCanvasControlService` injection; stays | R34 |
| `diagrams/components/graph/graph-node-utils.ts` | merge | helpers that for-angular keeps inside the renderer, adapter or template component; the row confirms the destination | R34 |
| `diagrams/document/GraphConnectionGuard.ts` | merge | helpers that for-angular keeps inside the renderer, adapter or template component; the row confirms the destination | R33 |
| `diagrams/internal/config.ts` | rewrite | React-only replacement of Angular signals/RxJS; R33 decides if it survives | R33 |
| `diagrams/internal/observable.ts` | rewrite | React-only replacement of Angular signals/RxJS; R33 decides if it survives | R33 |
| `diagrams/internal/reactive.ts` | rewrite | React-only replacement of Angular signals/RxJS; R33 decides if it survives | R33 |
| `gantt/components/gantt/gantt.types.ts` | merge | into the gantt `theme.ts` and entry types | R28 |
| `global.d.ts` | keep | ambient types | R16 |
| `index.ts` | keep | package entry | R16 |
| `lib/components/register-defaults.ts` | rewrite | React-only: replaces `@Dynamic()` self-registration; stays | R16 |
| `lib/engine/DynamicModule.ts` | delete | placeholder with no behaviour; no NgModule in React | R16 |
| `lib/engine/RgxEventHandler.ts` | delete | `RgxEventEmitter`: outputs become callback props plus `node.emit`; the name is freed for the event handler base | R16 |
| `lib/engine/overrides.ts` | ask owner (Q9) | `DecafAxiosHttpAdapter`: no counterpart in for-angular `src/`; not a component | R04 |
| `lib/i18n/data/en.ts` | rewrite | from `src/lib/i18n/data/en.json` of for-angular (whole catalog, 3085 lines) | R02 |
| `lib/i18n/data/pt.ts` | rewrite | from `src/lib/i18n/data/pt.json` of for-angular (whole catalog, 3085 lines) | R02 |
| `lib/index.ts` | keep | barrel | R16 |
| `lib/model-builder/index.ts` | ask owner (Q9) | re-exports `ModelBuilder`/`AttributeBuilder` of `@decaf-ts/decorator-validation`; for-angular has no such export; not a component | R16 |
| `lib/services/RgxContext.tsx` | rewrite | React-only: providers and hooks that replace Angular DI; stays | R02 |
| `lib/utils/window.ts` | merge | into `src/lib/shared/helpers.ts`, as in for-angular | R02 |
