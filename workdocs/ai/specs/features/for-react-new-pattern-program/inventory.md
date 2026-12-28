# Inventory - for-angular to for-react

Snapshot of 2026-12-28: for-angular `b618a724` (`DECAF-26_newForAngular`), for-react `9b91152` (`master`). Paths are relative to
`src/` of each repository. Test fixtures of for-angular (five `Fixture*Component`, the `ZXingScannerComponent` stub) are
left out. `node check-program.mjs` proves that no decorated for-angular class and no for-react source file lacks a row.

Actions: `rewrite` = a counterpart exists and is rebuilt to the contract in [POLICY.md](POLICY.md); `create` = no
counterpart; `delete` = no for-angular equivalent (AD-001); `merge` = the content moves into another file. Names in
`Target` follow AD-005 and AD-015 (component classes).

The graph editor is out of the program (AD-010), so its 63 decorated classes and 46 other modules are not listed or counted.
It is all of `src/diagrams` in both repositories: the `./diagrams` entry of for-angular exports only
`components/graph`. The one module beside the editor is the helper `diagrams/structured-output.ts`, which has no component.
In for-react it lives in `src/lib/utils` and the model builder imports it, so it stays in the program, in R18.

The Ionic elements of each component are listed in POLICY.md, section Ionic (AD-014). They change no action or count.

## Totals

| Kind | for-angular | rewrite | create |
| --- | ---: | ---: | ---: |
| component | 111 | 43 | 68 |
| directive | 21 | 10 | 11 |
| service | 7 | 4 | 3 |
| pipe | 4 | 3 | 1 |
| **decorated classes** | **143** | **60** | **83** |
| other source modules (section 2) | 100 | 40 | 59 (plus 1 not ported) |

No for-react component meets the new contract today: the tree has no `theme.ts`, no story and no component `README.md` under
`src/lib/components`, so nothing is marked as done.

## 1. Components, directives, services and pipes of for-angular

### Main library (`src/lib`)

| for-angular class | Kind | Selector | File | for-react today | Action | Target | Row |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `DcfAddPropertiesComponent` | component | `ngx-decaf-add-properties` | `lib/components/add-properties/add-properties.component.ts` | none | create | component `DecafAddPropertiesComponent` | R13 |
| `DcfAlertComponent` | component | `ngx-decaf-alert` | `lib/components/alert/alert.component.ts` | none | create | component `DecafAlertComponent` | R07 |
| `DcfBadgeComponent` | component | `ngx-decaf-badge` | `lib/components/badge/badge.component.ts` | none | create | component `DecafBadgeComponent` | R06 |
| `DcfButtonComponent` | component | `ngx-decaf-button` | `lib/components/button/button.component.ts` | none | create | component `DecafButtonComponent` | R06 |
| `DcfCardMetaComponent` | component | `ngx-decaf-card-meta` | `lib/components/card/card.component.ts` | none | create | component `DecafCardMetaComponent` | R07 |
| `DcfCardSubtitleComponent` | component | `ngx-decaf-card-subtitle` | `lib/components/card/card.component.ts` | none | create | component `DecafCardSubtitleComponent` | R07 |
| `DcfCardTitleComponent` | component | `ngx-decaf-card-title` | `lib/components/card/card.component.ts` | none | create | component `DecafCardTitleComponent` | R07 |
| `DcfCardDescriptionComponent` | component | `ngx-decaf-card-description` | `lib/components/card/card.component.ts` | none | create | component `DecafCardDescriptionComponent` | R07 |
| `DcfCardComponent` | component | `ngx-decaf-card` | `lib/components/card/card.component.ts` | `RgxCard` (`lib/components/card/RgxCard.tsx`) | rewrite | component `DecafCardComponent` | R07 |
| `DcfContainerComponent` | component | `ngx-decaf-container` | `lib/components/container/container.component.ts` | `RgxContainer` (`lib/components/container/RgxContainer.tsx`) | rewrite | component `DecafContainerComponent` | R07 |
| `DcfCrudFieldComponent` | component | `ngx-decaf-crud-field` | `lib/components/crud-field/crud-field.component.ts` | `RgxCrudField` (`lib/components/crud-field/RgxCrudField.tsx`) | rewrite | component `DecafCrudFieldComponent` | R13 |
| `DcfCrudFormComponent` | component | `ngx-decaf-crud-form` | `lib/components/crud-form/crud-form.component.ts` | `RgxCrudForm` (`lib/components/crud-form/RgxCrudForm.tsx`) | rewrite | component `DecafCrudFormComponent` | R13 |
| `DcfCrudWizardComponent` | component | `ngx-decaf-crud-wizard` | `lib/components/crud-wizard/crud-wizard.component.ts` | `RgxSteppedForm` (`lib/components/stepped-form/RgxSteppedForm.tsx`) | rewrite | component `DecafCrudWizardComponent` | R13 |
| `DcfDropdownComponent` | component | `ngx-decaf-dropdown` | `lib/components/dropdown/dropdown.component.ts` | none | create | component `DecafDropdownComponent` | R08 |
| `DcfDropdownItemComponent` | component | `ngx-decaf-dropdown-item` | `lib/components/dropdown/item/dropdown-item.component.ts` | none | create | component `DecafDropdownItemComponent` | R08 |
| `DcfEditableTableComponent` | component | `ngx-decaf-editable-table` | `lib/components/editable-table/editable-table.component.ts` | none | create | component `DecafEditableTableComponent` | R14 |
| `DcfEmptyStateComponent` | component | `ngx-decaf-empty-state` | `lib/components/empty-state/empty-state.component.ts` | `RgxEmptyState` (`lib/components/empty-state/RgxEmptyState.tsx`) | rewrite | component `DecafEmptyStateComponent` | R07 |
| `DcfFieldsetComponent` | component | `ngx-decaf-fieldset` | `lib/components/fieldset/fieldset.component.ts` | `RgxFieldset` (`lib/components/fieldset/RgxFieldset.tsx`) | rewrite | component `DecafFieldsetComponent` | R13 |
| `DcfFileUploadComponent` | component | `ngx-decaf-file-upload` | `lib/components/file-upload/file-upload.component.ts` | `RgxFileUpload` (`lib/components/file-upload/RgxFileUpload.tsx`) | rewrite | component `DecafFileUploadComponent` | R13 |
| `DcfFilterComponent` | component | `ngx-decaf-filter` | `lib/components/filter/filter.component.ts` | `RgxFilter` (`lib/components/filter/RgxFilter.tsx`) | rewrite | component `DecafFilterComponent` | R14 |
| `DcfCheckboxComponent` | component | `ngx-decaf-checkbox` | `lib/components/form-elements/checkbox/checkbox.component.ts` | none | create | component `DecafCheckboxComponent` | R10 |
| `DcfDatePickerComponent` | component | `ngx-decaf-date-picker` | `lib/components/form-elements/date-picker/date-picker.component.ts` | none | create | component `DecafDatePickerComponent` | R11 |
| `DcfFieldErrorComponent` | component | `ngx-decaf-field-error` | `lib/components/form-elements/error-message/error.component.ts` | none | create | component `DecafFieldErrorComponent` | R10 |
| `DcfFileInputComponent` | component | `ngx-decaf-file-input` | `lib/components/form-elements/file-input/file-input.component.ts` | none | create | component `DecafFileInputComponent` | R11 |
| `DcfFolderInputComponent` | component | `ngx-decaf-folder-input` | `lib/components/form-elements/folder-input/folder-input.component.ts` | none | create | component `DecafFolderInputComponent` | R11 |
| `DcfInputFieldComponent` | component | `ngx-decaf-input` | `lib/components/form-elements/input-field/input-field.component.ts` | none | create | component `DecafInputFieldComponent` | R10 |
| `DcfLabelComponent` | component | `ngx-decaf-label` | `lib/components/form-elements/label/label.component.ts` | none | create | component `DecafLabelComponent` | R10 |
| `DcfMultiInputComponent` | component | `ngx-decaf-multi-input` | `lib/components/form-elements/multi-input/multi-input.component.ts` | none | create | component `DecafMultiInputComponent` | R11 |
| `DcfMultiSelectComponent` | component | `ngx-decaf-multi-select` | `lib/components/form-elements/multi-select/multi-select.component.ts` | none | create | component `DecafMultiSelectComponent` | R11 |
| `DcfPasswordFieldComponent` | component | `ngx-decaf-password-field` | `lib/components/form-elements/password-field/password-field.component.ts` | none | create | component `DecafPasswordFieldComponent` | R10 |
| `DcfPinComponent` | component | `ngx-decaf-pin` | `lib/components/form-elements/pin/pin.component.ts` | none | create | component `DecafPinComponent` | R10 |
| `DcfRadioComponent` | component | `ngx-decaf-radio` | `lib/components/form-elements/radio/radio.component.ts` | none | create | component `DecafRadioComponent` | R10 |
| `DcfRangeComponent` | component | `ngx-decaf-range` | `lib/components/form-elements/range/range.component.ts` | none | create | component `DecafRangeComponent` | R10 |
| `DcfSelectComponent` | component | `ngx-decaf-select` | `lib/components/form-elements/select/select.component.ts` | none | create | component `DecafSelectComponent` | R11 |
| `DcfTextAreaComponent` | component | `ngx-decaf-text-area` | `lib/components/form-elements/text-area/text-area.component.ts` | none | create | component `DecafTextAreaComponent` | R10 |
| `DcfTimePickerComponent` | component | `ngx-decaf-time-picker` | `lib/components/form-elements/time-picker/time-picker.component.ts` | none | create | component `DecafTimePickerComponent` | R11 |
| `DcfIconComponent` | component | `ngx-decaf-icon` | `lib/components/icon/icon.component.ts` | `RgxIcon` (`lib/components/icon/RgxIcon.tsx`) | rewrite | component `DecafIconComponent` | R06 |
| `DcfImageComponent` | component | `ngx-decaf-image` | `lib/components/image/image.component.ts` | none | create | component `DecafImageComponent` | R07 |
| `DcfImageGridComponent` | component | `ngx-decaf-image-grid` | `lib/components/image/image.component.ts` | none | create | component `DecafImageGridComponent` | R07 |
| `DcfResponsiveImageComponent` | component | `ngx-decaf-responsive-image` | `lib/components/image/responsive-image/responsive-image.component.ts` | none | create | component `DecafResponsiveImageComponent` | R07 |
| `DcfThreeColumnImageGridComponent` | component | `ngx-decaf-three-column-image-grid` | `lib/components/image/three-column-image-grid/three-column-image-grid.component.ts` | none | create | component `DecafThreeColumnImageGridComponent` | R07 |
| `DcfTwoColumnImageGridComponent` | component | `ngx-decaf-two-column-image-grid` | `lib/components/image/two-column-image-grid/two-column-image-grid.component.ts` | none | create | component `DecafTwoColumnImageGridComponent` | R07 |
| `DcfIMenuComponent` | component | `ngx-decaf-imenu` | `lib/components/imenu/imenu.component.ts` | none | create | component `DecafIMenuComponent` | R15 |
| `DcfColComponent` | component | `ngx-decaf-col` | `lib/components/layout/col/col.component.ts` | none | create | component `DecafColComponent` | R08 |
| `DcfFlexComponent` | component | `ngx-decaf-flex` | `lib/components/layout/flex/flex.component.ts` | none | create | component `DecafFlexComponent` | R08 |
| `DcfGridComponent` | component | `ngx-decaf-grid` | `lib/components/layout/grid/grid.component.ts` | none | create | component `DecafGridComponent` | R08 |
| `DcfLayoutComponent` | component | `ngx-decaf-layout` | `lib/components/layout/layout.component.ts` | `RgxLayout` (`lib/components/layout/RgxLayout.tsx`) | rewrite | component `DecafLayoutComponent` | R08 |
| `DcfListItemComponent` | component | `ngx-decaf-list-item` | `lib/components/list/list-item/list-item.component.ts` | `RgxListItem` (`lib/components/list-item/RgxListItem.tsx`) | rewrite | component `DecafListItemComponent` | R14 |
| `DcfListComponent` | component | `ngx-decaf-list` | `lib/components/list/list.component.ts` | `RgxList` (`lib/components/list/RgxList.tsx`) | rewrite | component `DecafListComponent` | R14 |
| `DcfLoadingComponent` | component | `ngx-decaf-loading` | `lib/components/loading/loading.component.ts` | `markup inside RgxSpinner` (`lib/utils/RgxSpinner.ts`) | rewrite | component `DecafLoadingComponent` | R06 |
| `DcfMenuListComponent` | component | `ngx-decaf-menu-list` | `lib/components/menu/menu-list.component.ts` | none | create | component `DecafMenuListComponent` | R15 |
| `DcfMenuComponent` | component | `ngx-decaf-menu` | `lib/components/menu/menu.component.ts` | none | create | component `DecafMenuComponent` | R15 |
| `DcfModalConfirmComponent` | component | `ngx-decaf-modal-confirm` | `lib/components/modal/modal-confirm.component.ts` | `RgxModalConfirm` (`lib/components/modal/RgxModal.tsx`) | rewrite | component `DecafModalConfirmComponent` | R09 |
| `DcfModalComponent` | component | `ngx-decaf-modal` | `lib/components/modal/modal.component.ts` | `RgxModal` (`lib/components/modal/RgxModal.tsx`) | rewrite | component `DecafModalComponent` | R09 |
| `DcfOffcanvasComponent` | component | `ngx-decaf-offcanvas` | `lib/components/offcanvas/offcanvas.component.ts` | none | create | component `DecafOffcanvasComponent` | R09 |
| `DcfPageComponent` | component | `ngx-decaf-page` | `lib/components/page/page.component.ts` | none | create | component `DecafPageComponent` | R15 |
| `DcfPaginationComponent` | component | `ngx-decaf-pagination` | `lib/components/pagination/pagination.component.ts` | `RgxPagination` (`lib/components/pagination/RgxPagination.tsx`) | rewrite | component `DecafPaginationComponent` | R14 |
| `DcfProgressComponent` | component | `ngx-decaf-progress` | `lib/components/progress/progress.component.ts` | none | create | component `DecafProgressComponent` | R06 |
| `DcfRendererComponent` | component | `ngx-decaf-renderer` | `lib/components/renderer/renderer.component.ts` | `RgxComponentRenderer + RgxModelRenderer` (`lib/components/component-renderer/RgxComponentRenderer.tsx`) | rewrite | component `DecafRendererComponent` | R12 |
| `DcfSearchbarComponent` | component | `ngx-decaf-searchbar` | `lib/components/searchbar/searchbar.component.ts` | `RgxSearchbar` (`lib/components/searchbar/RgxSearchbar.tsx`) | rewrite | component `DecafSearchbarComponent` | R14 |
| `DcfSectionComponent` | component | `ngx-decaf-section` | `lib/components/section/section.component.ts` | none | create | component `DecafSectionComponent` | R13 |
| `DcfSpinnerComponent` | component | `ngx-decaf-spinner` | `lib/components/spinner/spinner.component.ts` | none | create | component `DecafSpinnerComponent` | R06 |
| `DcfHeaderComponent` | component | `ngx-decaf-header` | `lib/components/structure/header/header.component.ts` | none | create | component `DecafHeaderComponent` | R15 |
| `DcfShellComponent` | component | `ngx-decaf-shell` | `lib/components/structure/shell/shell.component.ts` | none | create | component `DecafShellComponent` | R15 |
| `DcfTabComponent` | component | `ngx-decaf-tab` | `lib/components/tab/tab.component.ts` | none | create | component `DecafTabComponent` | R08 |
| `DcfTableComponent` | component | `ngx-decaf-table` | `lib/components/table/table.component.ts` | `RgxTable` (`lib/components/table/RgxTable.tsx`) | rewrite | component `DecafTableComponent` | R14 |
| `DcfToastComponent` | component | `ngx-decaf-toast` | `lib/components/toast/toast.component.ts` | `markup inside RgxToast` (`lib/utils/RgxToast.ts`) | rewrite | component `DecafToastComponent` | R09 |
| `DcfLangToggleButtonComponent` | component | `ngx-decaf-lang-toggle-button` | `lib/components/utils/lang-toggle/lang-toggle-button.component.ts` | none | create | component `DecafLangToggleButtonComponent` | R15 |
| `DcfLogoComponent` | component | `ngx-decaf-logo` | `lib/components/utils/logo/logo.component.ts` | none | create | component `DecafLogoComponent` | R06 |
| `DcfNotFoundComponent` | component | `ngx-decaf-not-found` | `lib/components/utils/not-found/not-found.component.ts` | none | create | component `DecafNotFoundComponent` | R15 |
| `DcfThemeToggleButtonComponent` | component | `ngx-decaf-theme-toggle-button` | `lib/components/utils/theme-toggle/theme-toggle-button.component.ts` | none | create | component `DecafThemeToggleButtonComponent` | R15 |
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
| `DcfLinkComponent` | component | `ngx-decaf-link` | `lib/link/link.component.ts` | none | create | component `DecafLinkComponent` | R06 |
| `DcfSafeHtmlPipe` | pipe | `safeHtml` | `lib/pipes/safe-html/safe-html.pipe.ts` | `safeHtml, DecafSafeHtml` (`lib/pipes/safe-html.tsx`) | rewrite | component `DecafSafeHtml` (sanitizing, POLICY S1) | R02 |
| `DcfTranslatePipe` | pipe | `translate` | `lib/pipes/translate/translate.pipe.ts` | `translate, useTranslated` (`lib/pipes/translate.ts`) | rewrite | function `translate`, hook `useTranslate` | R02 |
| `DcfTruncatePipe` | pipe | `truncate` | `lib/pipes/truncate/truncate.pipe.ts` | `truncate` (`lib/pipes/truncate.ts`) | rewrite | function `truncate` | R02 |
| `NgxMediaService` | service | - | `lib/services/media/media.service.ts` | `RgxMediaService` (`lib/services/RgxMediaService.ts`) | rewrite | class `RgxMediaService` | R02 |
| `NgxMenuService` | service | - | `lib/services/menu/menu.service.ts` | none | create | class `RgxMenuService` | R02 |
| `NgxRouterService` | service | - | `lib/services/router/router.service.ts` | `RgxRouterService` (`lib/services/RgxRouterService.ts`) | rewrite | class `RgxRouterService` | R02 |
| `NgxTranslateService` | service | - | `lib/services/translate/translate.service.ts` | `RgxTranslateService` (`lib/services/RgxTranslateService.ts`) | rewrite | class `RgxTranslateService` | R02 |
| `DcfTextComponent` | component | `ngx-decaf-text` | `lib/text/text.component.ts` | none | create | component `DecafTextComponent` | R06 |

### builders

| for-angular class | Kind | Selector | File | for-react today | Action | Target | Row |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `DcfBuilderDashboardComponent` | component | `ngx-decaf-builder-dashboard` | `builders/dashboard/builder-dashboard.component.ts` | `RgxDashboard` (`lib/components/dashboard/RgxDashboard.tsx`) | rewrite | component `DecafBuilderDashboardComponent` | R18 |
| `DcfDashboardCatalogService` | service | - | `builders/dashboard/dashboard-catalog.service.ts` | none | create | class `RgxDashboardCatalogService` | R18 |
| `DcfModelBuilderComponent` | component | `ngx-decaf-model-builder` | `builders/model/model-builder.component.ts` | `RgxModelBuilder` (`lib/components/model-builder/RgxModelBuilder.tsx`) | rewrite | component `DecafModelBuilderComponent` | R18 |

### barcode

| for-angular class | Kind | Selector | File | for-react today | Action | Target | Row |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `DcfBarcodeComponent` | component | `ngx-decaf-barcode` | `barcode/components/barcode/barcode.component.ts` | `Barcode` (`barcode/components/Barcode.tsx`) | rewrite | component `DecafBarcodeComponent` | R19 |

### math

| for-angular class | Kind | Selector | File | for-react today | Action | Target | Row |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `DcfMathInputComponent` | component | `ngx-decaf-math-input` | `math/components/math-input/math-input.component.ts` | `MathInput` (`math/components/math-input/MathInput.tsx`) | rewrite | component `DecafMathInputComponent` | R20 |

### code-editor

| for-angular class | Kind | Selector | File | for-react today | Action | Target | Row |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `DcfCodeEditorComponent` | component | `ngx-decaf-code-editor` | `code-editor/components/code-editor/code-editor.component.ts` | `CodeEditor` (`code-editor/components/code-editor/CodeEditor.tsx`) | rewrite | component `DecafCodeEditorComponent` | R21 |

### charts

| for-angular class | Kind | Selector | File | for-react today | Action | Target | Row |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `DcfApexChartComponent` | component | `ngx-decaf-apex-chart` | `charts/components/apex/apex-chart/apex-chart.component.ts` | none | create | component `DecafApexChartComponent` | R23 |
| `DcfApexBarChartComponent` | component | `ngx-decaf-apex-bar-chart` | `charts/components/apex/bar/apex-bar-chart.component.ts` | none | create | component `DecafApexBarChartComponent` | R23 |
| `DcfApexFunnelChartComponent` | component | `ngx-decaf-apex-funnel-chart` | `charts/components/apex/funnel/apex-funnel-chart.component.ts` | none | create | component `DecafApexFunnelChartComponent` | R23 |
| `DcfApexHeatmapChartComponent` | component | `ngx-decaf-apex-heatmap-chart` | `charts/components/apex/heatmap/apex-heatmap-chart.component.ts` | none | create | component `DecafApexHeatmapChartComponent` | R23 |
| `DcfApexLineChartComponent` | component | `ngx-decaf-apex-line-chart` | `charts/components/apex/line/apex-line-chart.component.ts` | none | create | component `DecafApexLineChartComponent` | R23 |
| `DcfApexPieChartComponent` | component | `ngx-decaf-apex-pie-chart` | `charts/components/apex/pie/apex-pie-chart.component.ts` | none | create | component `DecafApexPieChartComponent` | R23 |
| `DcfApexRadarChartComponent` | component | `ngx-decaf-apex-radar-chart` | `charts/components/apex/radar/apex-radar-chart.component.ts` | none | create | component `DecafApexRadarChartComponent` | R23 |
| `DcfApexRadialChartComponent` | component | `ngx-decaf-apex-radial-chart` | `charts/components/apex/radial/apex-radial-chart.component.ts` | none | create | component `DecafApexRadialChartComponent` | R23 |
| `DcfApexScatterChartComponent` | component | `ngx-decaf-apex-scatter-chart` | `charts/components/apex/scatter/apex-scatter-chart.component.ts` | none | create | component `DecafApexScatterChartComponent` | R23 |
| `DcfApexTreemapChartComponent` | component | `ngx-decaf-apex-treemap-chart` | `charts/components/apex/treemap/apex-treemap-chart.component.ts` | none | create | component `DecafApexTreemapChartComponent` | R23 |
| `DcfBarChartComponent` | component | `ngx-decaf-bar-chart` | `charts/components/echarts/bar/bar-chart.component.ts` | `BarChart` (`charts/components/BaseChart.tsx`) | rewrite | component `DecafBarChartComponent` | R22 |
| `DcfChartComponent` | component | `ngx-decaf-chart` | `charts/components/echarts/chart/chart.component.ts` | `BaseChart` (`charts/components/BaseChart.tsx`) | rewrite | component `DecafChartComponent` | R22 |
| `DcfCurveEditorComponent` | component | `ngx-decaf-curve-editor` | `charts/components/echarts/curve-editor/curve-editor.component.ts` | `CurveEditor` (`charts/components/CurveEditor.tsx`) | rewrite | component `DecafCurveEditorComponent` | R22 |
| `DcfLineChartComponent` | component | `ngx-decaf-line-chart` | `charts/components/echarts/line/line-chart.component.ts` | `LineChart` (`charts/components/BaseChart.tsx`) | rewrite | component `DecafLineChartComponent` | R22 |
| `DcfPieChartComponent` | component | `ngx-decaf-pie-chart` | `charts/components/echarts/pie/pie-chart.component.ts` | `PieChart` (`charts/components/BaseChart.tsx`) | rewrite | component `DecafPieChartComponent` | R22 |
| `DcfScatterChartComponent` | component | `ngx-decaf-scatter-chart` | `charts/components/echarts/scatter/scatter-chart.component.ts` | `ScatterChart` (`charts/components/BaseChart.tsx`) | rewrite | component `DecafScatterChartComponent` | R22 |

### calendar

| for-angular class | Kind | Selector | File | for-react today | Action | Target | Row |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `DcfCalendarComponent` | component | `ngx-decaf-calendar` | `calendar/components/calendar/calendar.component.ts` | `Calendar` (`calendar/Calendar.tsx`) | rewrite | component `DecafCalendarComponent` | R24 |

### cron

| for-angular class | Kind | Selector | File | for-react today | Action | Target | Row |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `DcfCronBuilderComponent` | component | `ngx-decaf-cron-builder` | `cron/components/cron-builder/cron-builder.component.ts` | `CronBuilder` (`cron/CronBuilder.tsx`) | rewrite | component `DecafCronBuilderComponent` | R25 |
| `DcfCronSelectorFieldComponent` | component | `ngx-decaf-cron-selector-field` | `cron/components/cron-selector-field/cron-selector-field.component.ts` | `CronSelectorField` (`cron/CronSelectorField.tsx`) | rewrite | component `DecafCronSelectorFieldComponent` | R25 |

### kanban

| for-angular class | Kind | Selector | File | for-react today | Action | Target | Row |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `DcfKanbanBoardComponent` | component | `ngx-decaf-kanban-board` | `kanban/components/kanban-board/kanban-board.component.ts` | `KanbanBoard` (`kanban/KanbanBoard.tsx`) | rewrite | component `DecafKanbanBoardComponent` | R26 |
| `DcfKanbanCardComponent` | component | `ngx-decaf-kanban-card` | `kanban/components/kanban-card/kanban-card.component.ts` | `KanbanCard` (`kanban/KanbanCard.tsx`) | rewrite | component `DecafKanbanCardComponent` | R26 |
| `DcfKanbanColumnComponent` | component | `ngx-decaf-kanban-column` | `kanban/components/kanban-column/kanban-column.component.ts` | `KanbanColumn` (`kanban/KanbanColumn.tsx`) | rewrite | component `DecafKanbanColumnComponent` | R26 |
| `DcfKanbanCardDirective` | directive | `[ngx-decaf-kanban-card]` | `kanban/directives/kanban-template.directives.ts` | none | create | render prop `renderCard` | R26 |
| `DcfKanbanColumnHeaderDirective` | directive | `[ngx-decaf-kanban-column-header]` | `kanban/directives/kanban-template.directives.ts` | none | create | render prop `renderColumnHeader` | R26 |
| `DcfKanbanEmptyDirective` | directive | `[ngx-decaf-kanban-empty]` | `kanban/directives/kanban-template.directives.ts` | none | create | render prop `renderEmpty` | R26 |

### scrum

| for-angular class | Kind | Selector | File | for-react today | Action | Target | Row |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `DcfScrumBacklogComponent` | component | `ngx-decaf-scrum-backlog` | `scrum/components/scrum-backlog/scrum-backlog.component.ts` | `Backlog` (`scrum/Backlog.tsx`) | rewrite | component `DecafScrumBacklogComponent` | R27 |
| `DcfScrumSprintBoardComponent` | component | `ngx-decaf-scrum-sprint-board` | `scrum/components/scrum-sprint-board/scrum-sprint-board.component.ts` | `SprintBoard` (`scrum/SprintBoard.tsx`) | rewrite | component `DecafScrumSprintBoardComponent` | R27 |
| `DcfSprintSelectorComponent` | component | `ngx-decaf-sprint-selector` | `scrum/components/sprint-selector/sprint-selector.component.ts` | `SprintSelector` (`scrum/SprintSelector.tsx`) | rewrite | component `DecafSprintSelectorComponent` | R27 |

### gantt

| for-angular class | Kind | Selector | File | for-react today | Action | Target | Row |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `DcfGanttComponent` | component | `ngx-decaf-gantt` | `gantt/components/gantt/gantt.component.ts` | `Gantt` (`gantt/components/gantt/Gantt.tsx`) | rewrite | component `DecafGanttComponent` | R28 |
| `DcfGanttBarDirective` | directive | `[ngx-decaf-gantt-bar]` | `gantt/directives/gantt-template.directives.ts` | none | create | render prop `renderBar` | R28 |
| `DcfGanttTaskDetailDirective` | directive | `[ngx-decaf-gantt-task-detail]` | `gantt/directives/gantt-template.directives.ts` | none | create | render prop `renderTaskDetail` | R28 |
| `DcfGanttEmptyDirective` | directive | `[ngx-decaf-gantt-empty]` | `gantt/directives/gantt-template.directives.ts` | none | create | render prop `renderEmpty` | R28 |

### storyboard

| for-angular class | Kind | Selector | File | for-react today | Action | Target | Row |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `DcfStoryboardTutorialComponent` | component | `ngx-decaf-storyboard-tutorial` | `storyboard/components/storyboard-tutorial/storyboard-tutorial.component.ts` | `StoryboardTutorial` (`storyboard/StoryboardTutorial.tsx`) | rewrite | component `DecafStoryboardTutorialComponent` | R29 |
| `StoryboardTutorialService` | service | - | `storyboard/components/storyboard-tutorial/storyboard-tutorial.service.ts` | `StoryboardTutorialStore` (`storyboard/storyboard.store.ts`) | rewrite | class `StoryboardTutorialService` | R29 |

### camera

| for-angular class | Kind | Selector | File | for-react today | Action | Target | Row |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `DcfCameraComponent` | component | `ngx-decaf-camera` | `camera/camera/camera.component.ts` | none | create | component `DecafCameraComponent` | R30 |

### scanner

| for-angular class | Kind | Selector | File | for-react today | Action | Target | Row |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `DcfScannerComponent` | component | `ngx-decaf-scanner` | `scanner/scanner/scanner.component.ts` | none | create | component `DecafScannerComponent` | R31 |

### terminal

| for-angular class | Kind | Selector | File | for-react today | Action | Target | Row |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `TerminalApprovalComponent` | component | `ngx-decaf-terminal-approval` | `terminal/components/terminal-approval/terminal-approval.component.ts` | none | create | component `DecafTerminalApprovalComponent` | R32 |
| `TerminalEmulatorComponent` | component | `ngx-decaf-terminal-emulator` | `terminal/components/terminal-emulator/terminal-emulator.component.ts` | none | create | component `DecafTerminalEmulatorComponent` | R32 |
| `TerminalQuestionComponent` | component | `ngx-decaf-terminal-question` | `terminal/components/terminal-question/terminal-question.component.ts` | none | create | component `DecafTerminalQuestionComponent` | R32 |
| `TerminalSurfaceComponent` | component | `ngx-decaf-terminal-surface` | `terminal/components/terminal-surface/terminal-surface.component.ts` | none | create | component `DecafTerminalSurfaceComponent` | R32 |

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
| `diagrams/structured-output.ts` | `lib/utils/structured-output.ts` | rewrite | R18 |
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

`do not port`: `ForAngularCommonModule` exists only for Angular modules and dependency injection.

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
| `*Component` and unprefixed aliases in the entries (`KanbanBoardComponent`, `RgxKanban`, ...) | one name per component (AD-005) | each entry row |

### 3.3 Other files

| for-react file | Action | Note | Row |
| --- | --- | --- | --- |
| `calendar/calendar.locales.ts` | rewrite | locale loading for `react-day-picker`; stays | R24 |
| `calendar/calendar.types.ts` | merge | into the calendar `theme.ts` | R24 |
| `charts/chart.types.ts` | merge | into each chart `theme.ts` and the entry types | R22 |
| `charts/hooks/useECharts.ts` | rewrite | React-only lifecycle hook; stays | R22 |
| `cron/CronSelector.tsx` | delete | for-angular has only `ngx-decaf-cron-builder` and `ngx-decaf-cron-selector-field`; `CronSelectorField` and `CronBuilder` import from it today, so R25 cuts those imports first | R25 |
| `cron/cron-utils.ts` | merge | into the cron builder folder | R25 |
| `gantt/components/gantt/gantt.types.ts` | merge | into the gantt `theme.ts` and entry types | R28 |
| `global.d.ts` | keep | ambient types | R16 |
| `index.ts` | keep | package entry | R16 |
| `lib/components/register-defaults.ts` | rewrite | React-only: replaces `@Dynamic()` self-registration; stays | R16 |
| `lib/engine/DynamicModule.ts` | delete | placeholder with no behaviour; no NgModule in React | R16 |
| `lib/engine/RgxEventHandler.ts` | delete | `RgxEventEmitter`: outputs become callback props plus `node.emit`; the name is freed for the event handler base | R16 |
| `lib/engine/overrides.ts` | delete | `DecafAxiosHttpAdapter`: no counterpart in for-angular `src/` (AD-012) | R04 |
| `lib/i18n/data/en.ts` | rewrite | from `src/lib/i18n/data/en.json` of for-angular (whole catalog, 3085 lines) | R02 |
| `lib/i18n/data/pt.ts` | rewrite | from `src/lib/i18n/data/pt.json` of for-angular (whole catalog, 3085 lines) | R02 |
| `lib/index.ts` | keep | barrel | R16 |
| `lib/model-builder/index.ts` | keep | re-exports `ModelBuilder`/`AttributeBuilder` of `@decaf-ts/decorator-validation`; for-angular has no such export (AD-012) | R16 |
| `lib/services/RgxContext.tsx` | rewrite | React-only: providers and hooks that replace Angular DI; stays | R02 |
| `lib/utils/window.ts` | merge | into `src/lib/shared/helpers.ts`, as in for-angular | R02 |
