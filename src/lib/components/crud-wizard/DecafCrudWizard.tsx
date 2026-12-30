/**
 * @module lib/components/crud-wizard
 * @description Metadata-driven multi-step CRUD wizard component module.
 * @summary Exposes {@link DecafCrudWizard}, which resolves its pages, validates one page group at
 * a time, emits `pageEvent` per completed or shown page, runs the optional `pageChange` handler
 * gate (with the busy guard) and emits the base `submitEvent` on the final page.
 */
import React, {
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  OperationKeys,
  ValidationError,
  type CrudOperations,
} from "@decaf-ts/db-decorators";
import type { Model } from "@decaf-ts/decorator-validation";
import type {
  UIFunctionLike,
  UIModelMetadata,
} from "@decaf-ts/ui-decorators";
import { getLogger } from "../../for-react-common.js";
import {
  RgxFormArray,
  RgxFormGroup,
  type RgxFormParent,
} from "../../engine/form-controls.js";
import { RgxFormService } from "../../engine/RgxFormService.js";
import { ComponentEventNames } from "../../engine/constants.js";
import type {
  ICrudFormEvent,
  IRgxNode,
} from "../../engine/interfaces.js";
import type { KeyValue } from "../../engine/types.js";
import { RgxNodeView } from "../../engine/RgxNodeView.js";
import { useRgxForm } from "../../hooks/useRgxForm.js";
import { useTranslate } from "../../services/RgxContext.js";
import { FORM_LAYOUT_GRID_GAPS } from "../../utils/constants.js";
import {
  mergeTheme,
  resolveDefinitionVisibility,
  resolveFormLayoutGap,
  type FormLayoutGap,
  type ThemeOverride,
} from "../../utils/helpers.js";
import { DecafButton } from "../button/DecafButton.js";
import { resolveModelProps } from "../crud-form/model-props.js";
import { DecafLayout } from "../layout/DecafLayout.js";
import { DecafSpinner } from "../spinner/DecafSpinner.js";
import type { IFormFieldBaseProps } from "../form-elements/form-field-props.js";
import { crudWizardTheme, type ICrudWizardTheme } from "./theme.js";

/**
 * @description Title and optional field metadata displayed for one wizard section.
 * @summary Supplies the descriptive labels and model fields used when the wizard renders a
 * non-paginated section list or derives titles from paginated field metadata.
 * @interface ICrudWizardSection
 * @memberOf module:for-react
 */
export interface ICrudWizardSection {
  /** @description Section heading shown to the user. */
  title: string;
  /** @description Supporting description shown beneath the section heading. */
  description: string;
  /** @description Optional model properties rendered within this section. */
  items?: UIModelMetadata[];
}

type CrudWizardSection = ICrudWizardSection;

/**
 * @description Handler registry key of the optional page gate callback.
 * @summary Put a {@link CrudWizardPageChangeHandler} under this key in the component `handlers`
 * registry to answer whether a completed page may change.
 * @const CRUD_WIZARD_PAGE_CHANGE_HANDLER
 * @type {string}
 * @memberOf module:for-react
 */
export const CRUD_WIZARD_PAGE_CHANGE_HANDLER = "pageChange";

/**
 * @description Payload of the wizard `pageEvent` output.
 * @summary Describes a valid page completed by Next (`completed: true`, the page being left) or a
 * page shown after a move (`completed: false`, the page now active). `data` carries only that
 * page's fields, read through `RgxFormService.getFormData`.
 * @interface ICrudWizardPageEvent
 * @memberOf module:for-react
 */
export interface ICrudWizardPageEvent {
  /** @description One-based page number this event describes. */
  page: number;
  /** @description Total number of configured pages. */
  total: number;
  /** @description Data of the described page only, read through `RgxFormService.getFormData`. */
  data: KeyValue;
  /** @description Whether a valid page was completed by Next (`true`) or shown after a move (`false`). */
  completed: boolean;
  /** @description Move that produced the event. */
  direction: "next" | "back";
}

/**
 * @description Optional page gate callback accepted through the `handlers` registry.
 * @summary Called bound to the wizard with the completed page event. Return `false` or reject to
 * keep the page and its typed data; return `true`, nothing, or a promise settling that way to move
 * on (or emit the submit event on the last page).
 * @typedef CrudWizardPageChangeHandler
 * @memberOf module:for-react
 */
export type CrudWizardPageChangeHandler = (
  event: ICrudWizardPageEvent
) => boolean | void | Promise<boolean | void>;

/**
 * @description Imperative handle exposed by {@link DecafCrudWizard} through its React 19 `ref`.
 * @summary Lets a model handler drive the page navigation without re-materializing the tree.
 * @interface DecafCrudWizardHandle
 * @memberOf module:for-react
 */
export interface DecafCrudWizardHandle {
  /** @description Validates the active page and advances, submits or asks the page gate. */
  handleNext(lastPage?: boolean): void;
  /** @description Moves to the previous page; in sectioned mode delegates the form reset. */
  handleBack(): void;
}

/**
 * @description Public props accepted by {@link DecafCrudWizard}.
 * @summary Keeps the for-angular wizard input names, defaults and unions while replacing the
 * Angular outputs with callbacks plus `node.emit`, and exposes the imperative handle on the
 * React 19 `ref` prop.
 * @interface DecafCrudWizardProps
 * @memberOf module:for-react
 */
export interface DecafCrudWizardProps extends IFormFieldBaseProps {
  /** @description Consumer theme override merged one level deep over {@link crudWizardTheme}. */
  theme?: ThemeOverride<ICrudWizardTheme>;
  /** @description Whether wizard fields are shown one page at a time; default `true`. */
  paginated?: boolean;
  /** @description Emits the validation event on invalid modal child submits; default `false`. */
  notifyOnInvalidSubmit?: boolean;
  /** @description Number of pages or section metadata describing the pages; default `1`. */
  pages?: number | ICrudWizardSection[];
  /** @description Title and description of each page when `pages` is a number; default `[]`. */
  pageTitles?: ICrudWizardSection[];
  /** @description One-based page selected when the wizard initializes; default `1`. */
  startPage?: number;
  /** @description Spacing preset of the wizard's own layout grids. */
  gap?: FormLayoutGap;
  /** @description Flex row mode of the wizard layouts. */
  flexMode?: boolean;
  /** @description CRUD operation context; default `create`. */
  operation?: string;
  /** @description Translation namespace of the wizard labels; default `component.crud_wizard`. */
  locale?: string;
  /** @description Event-name to handler map; `pageChange` gates each completed page. */
  handlers?: Record<string, UIFunctionLike>;
  /** @description Submit action identifier overriding the submit event name. */
  action?: string;
  /** @description Parent form tree the wizard resolves its own group from. */
  parentForm?: RgxFormParent;
  /** @description Dotted path of the FormArray the nested wizard owns. */
  childOf?: string;
  /** @description Primary key of the bound record forwarded in non-CREATE submit events. */
  modelId?: string | number;
  /** @description Declared layout rows. */
  rows?: number | Array<string | KeyValue>;
  /** @description Declared layout columns. */
  cols?: boolean | number | string[];
  /** @description Layout breakpoint; default `medium`. */
  breakpoint?: string;
  /** @description Renders hidden children visually hidden instead of omitting them. */
  includeHidden?: boolean;
  /** @description Whether the wizard renders as a child inside a modal dialog. */
  isModalChild?: boolean;
  /** @description Resolved visibility decision of the node; only `visibility.hidden` hides it. */
  visibility?: { hidden?: boolean };
  /** @description React 19 ref exposing {@link DecafCrudWizardHandle}. */
  ref?: React.Ref<DecafCrudWizardHandle>;
  /** @description Receives each completed or shown page event. */
  onPage?: (event: ICrudWizardPageEvent) => void;
  /** @description Receives the submitted CRUD form event. */
  onSubmit?: (event: ICrudFormEvent) => void;
  /** @description Receives listen events; accepted for the component contract. */
  onListen?: (event: unknown) => void;
}

const EMPTY_SECTIONS: CrudWizardSection[] = [];
const EMPTY_HANDLERS: Record<string, UIFunctionLike> = Object.freeze({});

function clampPage(value: unknown, total: number): number {
  const parsed = Number(value ?? 1);
  const page = Number.isFinite(parsed) ? parsed : 1;
  return Math.min(Math.max(1, page), total);
}

function isNodeViewElement(child: React.ReactNode): boolean {
  return React.isValidElement(child) && child.type === RgxNodeView;
}

/**
 * @description Metadata-driven multi-step CRUD wizard.
 * @summary Resolves the page titles (`pages` array, else `pageTitles`, else synthesized numeric
 * pages), clamps child page indexes, renders the step indicator, current-step heading and active
 * page layout (or every section when not paginated), validates the active group on Next, emits
 * `pageEvent` for completed and shown pages, runs the `pageChange` gate with a busy guard and
 * emits the merged final `submitEvent` (or the `ValidationError` event for invalid modal
 * children). Projected `children` render between Back and Next in paginated mode only.
 * @param {DecafCrudWizardProps} props - Form binding, pages, handlers, layout, theme and event props.
 * @returns {React.ReactElement} The rendered wizard.
 * @memberOf module:for-react
 * @example
 * ```tsx
 * <DecafCrudWizard
 *   node={node}
 *   pages={[{ title: "Account", description: "" }, { title: "Profile", description: "" }]}
 *   onPage={(event) => console.log(event.page)}
 *   onSubmit={(event) => save(event.data)}
 * />
 * ```
 */
export function DecafCrudWizard(
  props: DecafCrudWizardProps
): React.ReactElement {
  const {
    theme,
    className = "",
    node,
    formGroup,
    parentForm,
    childOf,
    model,
    modelId,
    operation = OperationKeys.CREATE,
    locale = "component.crud_wizard",
    handlers,
    action,
    paginated = true,
    notifyOnInvalidSubmit = false,
    pages = 1,
    pageTitles = EMPTY_SECTIONS,
    startPage = 1,
    gap,
    flexMode,
    rows,
    cols,
    includeHidden = false,
    isModalChild = false,
    children,
    ref,
    onPage,
    onSubmit,
  } = props;
  const translate = useTranslate();
  const resolvedTheme = mergeTheme<ICrudWizardTheme>(crudWizardTheme, theme);
  const formHandlers = handlers ?? EMPTY_HANDLERS;
  const logger = getLogger("DecafCrudWizardComponent");

  const titles = useMemo<CrudWizardSection[]>(() => {
    if (Array.isArray(pages)) return pages as CrudWizardSection[];
    if (pageTitles.length) return pageTitles;
    return Array.from(
      { length: Math.max(1, Number(pages) || 1) },
      () => ({ title: "", description: "" })
    );
  }, [pages, pageTitles]);
  const total = titles.length || 1;
  const start = clampPage((startPage ?? 1) || 1, total);

  const baseGroup = (formGroup ??
    parentForm ??
    node?.session?.formGroup) as RgxFormParent | undefined;
  const wizardGroup = useMemo<RgxFormParent | undefined>(() => {
    if (childOf) {
      if (baseGroup instanceof RgxFormArray) return baseGroup;
      if (baseGroup instanceof RgxFormGroup) {
        const control = baseGroup.get(childOf);
        return control instanceof RgxFormArray ? control : undefined;
      }
      return undefined;
    }
    return baseGroup;
  }, [baseGroup, childOf]);

  const [currentPage, setCurrentPage] = useState(start);
  const [busy, setBusy] = useState(false);
  const pageRef = useRef(start);
  const busyRef = useRef(false);
  const destroyedRef = useRef(false);
  const activePage = Math.min(Math.max(1, currentPage), total);
  pageRef.current = activePage;
  busyRef.current = busy;

  React.useEffect(() => {
    destroyedRef.current = false;
    return () => {
      destroyedRef.current = true;
    };
  }, []);

  const form = useRgxForm({
    node,
    formGroup: wizardGroup,
    model: model as Model | undefined,
    modelId,
    operation,
    multiple: paginated,
    handlers: formHandlers,
    componentName: "CrudWizardComponent",
    isModalChild,
  });

  const updatePage = (next: number): void => {
    pageRef.current = next;
    setCurrentPage(next);
  };
  const updateBusy = (next: boolean): void => {
    busyRef.current = next;
    setBusy(next);
  };

  const pageGroupFor = (pageNumber: number): RgxFormParent | undefined => {
    if (!wizardGroup) return undefined;
    if (!paginated) return wizardGroup;
    if (wizardGroup instanceof RgxFormArray) {
      return wizardGroup.at(pageNumber - 1) as RgxFormParent | undefined;
    }
    return wizardGroup;
  };

  const pageDataFor = (pageNumber: number): KeyValue => {
    const group = pageGroupFor(pageNumber);
    if (!group) return {};
    return (
      (RgxFormService.getFormData(
        group as unknown as RgxFormGroup,
        model as Model | undefined
      ) ?? {}) as KeyValue
    );
  };

  const pageEventEmit = (event: ICrudWizardPageEvent): void => {
    node?.emit("pageEvent", event);
    onPage?.(event);
  };

  const submitEventEmit = (
    data: unknown,
    componentNameArg?: string,
    eventName?: string,
    handlersArg?: Record<string, UIFunctionLike>
  ): void => {
    const name = eventName || action || ComponentEventNames.SUBMIT;
    const currentHandlers = handlersArg || formHandlers;
    const handler = currentHandlers[name] || undefined;
    const payload: ICrudFormEvent = {
      data,
      component: componentNameArg || "CrudWizardComponent",
      name,
      role: (operation || OperationKeys.CREATE) as CrudOperations,
      handler,
      handlers: currentHandlers,
      ...(operation !== OperationKeys.CREATE ? { modelId } : {}),
    };
    node?.emit("submitEvent", payload);
    onSubmit?.(payload);
  };

  const emitShownPage = (
    pageNumber: number,
    direction: "next" | "back"
  ): void => {
    pageEventEmit({
      page: pageNumber,
      total,
      data: pageDataFor(pageNumber),
      completed: false,
      direction,
    });
  };

  const commitPage = (lastPage: boolean): void => {
    if (!lastPage) {
      const next = pageRef.current + 1;
      updatePage(next);
      emitShownPage(next, "next");
      return;
    }
    const root = childOf
      ? wizardGroup instanceof RgxFormArray
        ? wizardGroup
        : wizardGroup?.parent || wizardGroup
      : wizardGroup?.root || wizardGroup;
    if (!root) {
      submitEventEmit(
        {},
        "CrudWizardComponent",
        action || ComponentEventNames.SUBMIT,
        formHandlers
      );
      return;
    }
    const raw = RgxFormService.getFormData(
      root as unknown as RgxFormGroup,
      model as Model | undefined
    );
    const data =
      root instanceof RgxFormArray
        ? Object.assign({}, ...Object.values(raw))
        : raw;
    submitEventEmit(
      data,
      "CrudWizardComponent",
      action || ComponentEventNames.SUBMIT,
      formHandlers
    );
  };

  const finishPageChange = (
    answer: boolean | void,
    lastPage: boolean
  ): void => {
    if (destroyedRef.current) return;
    updateBusy(false);
    if (answer === false) return;
    commitPage(lastPage);
  };

  const pageChangeHandler = (): UIFunctionLike | undefined => {
    const handler = formHandlers[CRUD_WIZARD_PAGE_CHANGE_HANDLER];
    return typeof handler === "function" ? handler : undefined;
  };

  const apiRef = useRef<DecafCrudWizardHandle>({
    handleNext: () => undefined,
    handleBack: () => undefined,
  });

  const handleNext = (lastPageArg?: boolean): void => {
    const lastPage = lastPageArg ?? pageRef.current >= total;
    if (busyRef.current) return;
    const group = pageGroupFor(pageRef.current);
    const valid = group
      ? RgxFormService.validateFields(group as never)
      : true;
    if (!valid) {
      if (lastPage && isModalChild && notifyOnInvalidSubmit) {
        submitEventEmit(
          new ValidationError(
            "Form is invalid. Please correct the errors and try again."
          ),
          "CrudWizardComponent",
          ComponentEventNames.VALIDATION_ERROR,
          formHandlers
        );
      }
      return;
    }
    const event: ICrudWizardPageEvent = {
      page: pageRef.current,
      total,
      data: pageDataFor(pageRef.current),
      completed: true,
      direction: "next",
    };
    pageEventEmit(event);
    const gate = pageChangeHandler();
    if (!gate) {
      commitPage(lastPage);
      return;
    }
    let answer: boolean | void | Promise<boolean | void>;
    try {
      answer = gate.call(apiRef.current, event) as
        | boolean
        | void
        | Promise<boolean | void>;
    } catch (error) {
      logger.error("Page change callback failed", error as Error);
      return;
    }
    if (answer && typeof (answer as { then?: unknown }).then === "function") {
      updateBusy(true);
      void Promise.resolve(answer).then(
        (resolved) => finishPageChange(resolved, lastPage),
        (error: unknown) => {
          if (destroyedRef.current) return;
          logger.error("Page change callback failed", error as Error);
          updateBusy(false);
        }
      );
      return;
    }
    finishPageChange(answer as boolean | void, lastPage);
  };

  const handleBack = (): void => {
    if (busyRef.current) return;
    if (!paginated) {
      form.handleReset();
      return;
    }
    if (pageRef.current <= 1) return;
    const previous = pageRef.current - 1;
    updatePage(previous);
    emitShownPage(previous, "back");
  };

  apiRef.current = { handleNext, handleBack };

  useImperativeHandle(ref, () => ({ handleNext, handleBack }));

  const visibleChildren = useMemo(() => {
    const list = node?.children ?? [];
    const nodeProps = (node?.props ?? {}) as KeyValue;
    const parentHidden =
      ((nodeProps["visibility"] as KeyValue | undefined)?.["hidden"] ??
        false) === true;
    const parentIncludeHidden =
      includeHidden ||
      nodeProps["includeHidden"] === true ||
      node?.session?.globals?.["includeHidden"] === true;
    return list.filter((child) => {
      const childProps = (child.props ?? {}) as KeyValue;
      return !resolveDefinitionVisibility(
        { props: childProps },
        { inheritedHidden: parentHidden, inheritedIncludeHidden: parentIncludeHidden }
      ).shouldSkip;
    });
  }, [node, includeHidden]);

  const childrenForPage = (pageNumber: number): IRgxNode[] =>
    visibleChildren.filter(
      (child) =>
        clampPage((child.props as KeyValue | undefined)?.["page"], total) ===
        pageNumber
    );

  const modelProps = resolveModelProps(props as unknown as KeyValue);
  const resolvedGap = resolveFormLayoutGap(gap ?? modelProps?.["gap"]);
  const layoutGridGap = FORM_LAYOUT_GRID_GAPS[resolvedGap];
  const layoutRowGap = resolvedTheme.layoutRowGap[resolvedGap];
  const layoutFlexMode = Boolean(
    flexMode ?? modelProps?.["flexMode"] ?? false
  );

  const pageTitle = (pageNumber: number): CrudWizardSection =>
    titles[pageNumber - 1] ?? { title: "", description: "" };

  const renderPageLayout = (
    pageNodes: IRgxNode[],
    key?: string
  ): React.ReactElement => {
    const layoutNode = node
      ? ({
          ...(node as unknown as Record<string, unknown>),
          children: pageNodes,
        } as unknown as IRgxNode)
      : undefined;
    return (
      <DecafLayout
        key={key}
        node={layoutNode}
        className={layoutRowGap}
        gap={layoutGridGap}
        flexMode={layoutFlexMode}
        match={false}
        rows={rows}
        cols={cols}
        includeHidden={includeHidden}
        operation={operation}
      />
    );
  };

  const projected = React.Children.toArray(children).filter(
    (child) => !isNodeViewElement(child)
  );
  const lastPage = activePage >= total;
  const current = pageTitle(activePage);

  const paginatedBody = (
    <>
      <nav
        className={resolvedTheme.steps}
        aria-label={translate("component.crud_wizard.steps")}
      >
        {titles.map((title, index) => {
          const pageNumber = index + 1;
          const stateClass =
            pageNumber === activePage
              ? resolvedTheme.stepActive
              : pageNumber < activePage
                ? resolvedTheme.stepPassed
                : resolvedTheme.stepUpcoming;
          return (
            <React.Fragment key={index}>
              <div className={resolvedTheme.step}>
                <div
                  className={`${resolvedTheme.stepBadge} ${stateClass}`}
                  aria-current={pageNumber === activePage ? "step" : undefined}
                >
                  {pageNumber}
                </div>
                <div className={resolvedTheme.stepInfo}>
                  <div className={resolvedTheme.stepTitle}>
                    {translate(title.title)}
                  </div>
                  <div className={resolvedTheme.stepDescription}>
                    {translate(title.description)}
                  </div>
                </div>
              </div>
              {index < titles.length - 1 ? (
                <div
                  className={
                    pageNumber < activePage
                      ? resolvedTheme.stepConnectorPassed
                      : resolvedTheme.stepConnector
                  }
                  aria-hidden="true"
                />
              ) : null}
            </React.Fragment>
          );
        })}
      </nav>
      {current.title || current.description ? (
        <div className={resolvedTheme.currentStep}>
          {current.title ? (
            <h2 className={resolvedTheme.currentStepTitle}>
              {translate(current.title)}
            </h2>
          ) : null}
          {current.description ? (
            <p className={resolvedTheme.currentStepDescription}>
              {translate(current.description)}
            </p>
          ) : null}
        </div>
      ) : null}
      <div className={resolvedTheme.fieldsContainer}>
        {renderPageLayout(childrenForPage(activePage))}
      </div>
      <div className={resolvedTheme.buttonsContainer}>
        <DecafButton
          fill="outline"
          type="button"
          color="primary"
          className={resolvedTheme.backButton}
          disabled={activePage <= 1 || busy}
          onClick={handleBack}
        >
          {translate(`${locale}.previous`)}
        </DecafButton>
        {projected}
        <DecafButton
          type="button"
          color="primary"
          className={resolvedTheme.nextButton}
          disabled={busy}
          onClick={() => handleNext(lastPage)}
        >
          {busy ? (
            <DecafSpinner
              size="small"
              label={translate(`${locale}.saving`)}
            />
          ) : null}
          <span>{translate(lastPage ? `${locale}.submit` : `${locale}.next`)}</span>
        </DecafButton>
      </div>
    </>
  );

  const sectionedBody = (
    <>
      {titles.map((section, index) => (
        <section key={index} className={resolvedTheme.section}>
          <h2 className={resolvedTheme.sectionTitle}>
            {translate(section.title)}
          </h2>
          <p className={resolvedTheme.sectionDescription}>
            {translate(section.description)}
          </p>
          {renderPageLayout(childrenForPage(index + 1))}
        </section>
      ))}
      <div className={resolvedTheme.buttonsContainer}>
        <DecafButton
          fill="outline"
          type="button"
          color="primary"
          disabled={busy}
          onClick={handleBack}
        >
          {translate(`${locale}.cancel`)}
        </DecafButton>
        <DecafButton
          type="button"
          color="primary"
          disabled={busy}
          onClick={() => handleNext(true)}
        >
          {busy ? (
            <DecafSpinner
              size="small"
              label={translate(`${locale}.saving`)}
            />
          ) : null}
          <span>{translate(`${locale}.submit`)}</span>
        </DecafButton>
      </div>
    </>
  );

  return (
    <section className={`${resolvedTheme.host} ${className}`.trim()}>
      <form
        className={resolvedTheme.form}
        aria-busy={busy ? "true" : undefined}
        noValidate
      >
        {paginated ? paginatedBody : sectionedBody}
      </form>
    </section>
  );
}
