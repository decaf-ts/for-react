/**
 * @module app/handlers/StoryboardHandler
 * @description State handler for the storyboard model route.
 * @summary Ported from `../for-angular/src/app/handlers/StoryboardHandler.ts`. The React engine
 * calls handler members bound to the node handle (AD-004): the render hook captures the tutorial,
 * the name input, the tutorial buttons and the status panel by field name; the tutorial events
 * update the captured panel through `setInput`; and the tutorial run itself is driven through the
 * module `storyboardTutorialService` singleton.
 */
import { RgxEventHandler, translateKey } from "../../src/lib";
import {
  TutorialBlurExclusion,
  storyboardTutorialService,
  type StoryboardTutorialScenario,
  type StoryboardTutorialState,
  type TutorialFocusContext,
  type TutorialFocusStrategy,
  type TutorialStatus,
} from "../../src/storyboard";

/** @description Node handle surface the handler uses. */
interface IRgxNodeHandle {
  readonly name?: string;
  readonly props: Record<string, unknown>;
  setInput(key: string, value: unknown): void;
}

/** @description Tutorial button field names captured by the render hook. */
const BUTTON_NAMES = ["start", "next", "previous", "abort", "end"] as const;

type TutorialButtonName = (typeof BUTTON_NAMES)[number];

/** @description Translates a catalog key with optional parameters. */
function t(key: string, params?: Record<string, unknown>): string {
  return translateKey(key, params);
}

/** @description Soft spotlight focus: dims the page while keeping targets and message crisp. */
class SoftSpotlightFocusStrategy implements TutorialFocusStrategy {
  readonly name = "soft-spotlight";
  private readonly blur = new TutorialBlurExclusion("blur(4px)");
  apply(context: TutorialFocusContext): void {
    context.overlay.classList.add("dcf-storyboard__overlay--soft");
    this.blur.apply(context);
    context.targets.forEach((target) =>
      target.classList.add("dcf-storyboard__focus-target")
    );
  }
  clear(context: TutorialFocusContext): void {
    this.blur.clear(context);
    context.overlay.classList.remove("dcf-storyboard__overlay--soft");
    context.targets.forEach((target) =>
      target.classList.remove("dcf-storyboard__focus-target")
    );
  }
}

/**
 * @description Drives storyboard controls, the name field and the status panel for the model
 * route.
 * @class StoryboardHandler
 * @extends {RgxEventHandler}
 * @memberOf module:app/handlers/StoryboardHandler
 */
export class StoryboardHandler extends RgxEventHandler {
  /** @description Status panel node captured by the render hook. */
  static demo?: IRgxNodeHandle;
  /** @description Name input node captured by the render hook. */
  static nameInput?: IRgxNodeHandle;
  /** @description Tutorial button nodes captured by the render hook. */
  static buttons = new Map<TutorialButtonName, IRgxNodeHandle>();
  /** @description Current text of the name input; restored into a newly captured input and confirmed into the status panel. */
  static personName = "";
  /** @description Localized scenario currently bound to the tutorial node. */
  static scenario?: StoryboardTutorialScenario;
  /** @description Key-based reference scenario mirrored from the reference handler. */
  static readonly tutorialScenario: StoryboardTutorialScenario = {
    id: "for-react-feature-page-tour",
    name: "storyboardPage.scenario_name",
    persist: false,
    focus: new SoftSpotlightFocusStrategy(),
    labels: {
      previous: "storyboardPage.previous",
      next: "storyboardPage.next",
      finish: "storyboardPage.end",
      abort: "storyboardPage.abort",
      close: "storyboardPage.close",
      progress: "{current} / {total}",
    },
    steps: [
      {
        id: "welcome",
        title: "storyboardPage.welcome_title",
        content: "storyboardPage.welcome_content",
        target: '[data-tutorial="playground"]',
        placement: "bottom",
        whitelist: [".dcf-storyboard-model-controls"],
      },
      {
        id: "name",
        title: "storyboardPage.name_title",
        content: "storyboardPage.name_content",
        target: "#tutorial-name",
        placement: "bottom",
        whitelist: ["#tutorial-name", ".dcf-storyboard-model-controls"],
      },
      {
        id: "confirm",
        title: "storyboardPage.confirm_title",
        content: "storyboardPage.confirm_content",
        target: ".dcf-storyboard-model-confirm",
        placement: "top",
        whitelist: [
          ".dcf-storyboard-model-confirm",
          ".dcf-storyboard-model-controls",
        ],
      },
      {
        id: "finish",
        title: "storyboardPage.finish_title",
        content: "storyboardPage.finish_content",
        placement: "center",
        final: true,
        whitelist: [".dcf-storyboard-model-controls"],
      },
    ],
  };

  /**
   * @description Builds the translated scenario bound to the mounted tutorial.
   * @return {StoryboardTutorialScenario} The localized scenario.
   */
  static localizedScenario(): StoryboardTutorialScenario {
    return {
      ...StoryboardHandler.tutorialScenario,
      name: t("storyboardPage.scenario_name"),
      labels: Object.fromEntries(
        Object.entries(StoryboardHandler.tutorialScenario.labels ?? {}).map(
          ([key, value]) => [
            key,
            key === "progress" ? value : t(String(value)),
          ]
        )
      ),
      steps: StoryboardHandler.tutorialScenario.steps.map((step) => ({
        ...step,
        title: t(String(step.title)),
        content: t(String(step.content)),
      })),
    };
  }

  /**
   * @description Mirrors the tutorial status into the buttons and the status panel.
   * @return {void}
   */
  static sync(): void {
    const status = storyboardTutorialService.status;
    const running = status === "running";
    StoryboardHandler.buttons
      .get("start")
      ?.setInput("disabled", running);
    for (const name of ["next", "previous", "abort", "end"] as const) {
      StoryboardHandler.buttons.get(name)?.setInput("disabled", !running);
    }
    const active = storyboardTutorialService.active;
    StoryboardHandler.demo?.setInput(
      "statusKey",
      `storyboardPage.status_${status}`
    );
    StoryboardHandler.demo?.setInput(
      "activeStep",
      active ? { title: active.title } : undefined
    );
  }

  /**
   * @description Captures a rendered control by its field name.
   * @summary Called bound to the node handle as `(node, name, value)`. The tutorial node gets the
   * localized scenario; the input restores the captured name into a newly rendered field.
   * @param {unknown} component - Rendered node handle.
   * @param {unknown} name - Field property name.
   * @return {Promise<void>} Resolves after the capture.
   */
  override async render(component: unknown, name?: unknown): Promise<void> {
    const node = component as IRgxNodeHandle;
    switch (name) {
      case "tutorial": {
        const scenario = StoryboardHandler.localizedScenario();
        StoryboardHandler.scenario = scenario;
        storyboardTutorialService.clearPersisted();
        node.setInput("scenario", scenario);
        break;
      }
      case "personName":
        StoryboardHandler.nameInput = node;
        node.setInput("value", StoryboardHandler.personName);
        break;
      case "demo":
        StoryboardHandler.demo = node;
        break;
      case "start":
      case "next":
      case "previous":
      case "abort":
      case "end":
        StoryboardHandler.buttons.set(name, node);
        break;
      default:
        break;
    }
    StoryboardHandler.sync();
  }

  /**
   * @description Handles `inputEvent` on the name input.
   * @param {unknown} component - Emitting input node handle.
   * @param {{ value?: unknown }} [detail] - Input event detail.
   * @return {void}
   */
  inputEvent(component: unknown, detail?: { value?: unknown }): void {
    const value = typeof detail?.value === "string" ? detail.value : "";
    StoryboardHandler.personName = value;
    (component as IRgxNodeHandle).setInput("value", value);
  }

  /**
   * @description Handles `startedEvent` on the tutorial.
   * @param {unknown} _component - Emitting tutorial node handle.
   * @param {StoryboardTutorialState} [state] - Started run state.
   * @return {void}
   */
  startedEvent(
    _component: unknown,
    state?: StoryboardTutorialState
  ): void {
    void _component;
    StoryboardHandler.demo?.setInput(
      "lastEvent",
      t("storyboardPage.event_started", { id: state?.scenarioId ?? "" })
    );
    StoryboardHandler.sync();
  }

  /**
   * @description Handles `steppedEvent` on the tutorial.
   * @param {unknown} _component - Emitting tutorial node handle.
   * @param {StoryboardTutorialState} [state] - Stepped run state.
   * @return {void}
   */
  steppedEvent(
    _component: unknown,
    state?: StoryboardTutorialState
  ): void {
    void _component;
    const step = state?.steps?.[0];
    StoryboardHandler.demo?.setInput(
      "lastEvent",
      t("storyboardPage.event_stepped", {
        step: step?.title ?? String(state?.cursor ?? ""),
      })
    );
    StoryboardHandler.sync();
  }

  /**
   * @description Handles `finishedEvent` on the tutorial.
   * @param {unknown} _component - Emitting tutorial node handle.
   * @param {TutorialStatus} [status] - Terminal status.
   * @return {void}
   */
  finishedEvent(_component: unknown, status?: TutorialStatus): void {
    void _component;
    StoryboardHandler.demo?.setInput(
      "lastEvent",
      t("storyboardPage.event_finished", {
        status: t(`storyboardPage.status_${status ?? "idle"}`),
      })
    );
    StoryboardHandler.sync();
  }

  /**
   * @description Runs the tutorial actions and confirms the captured name into the status panel.
   * @param {unknown} _component - Component that emitted the click.
   * @param {unknown} _event - Original click event.
   * @param {unknown} prop - Property that owns the click.
   * @return {Promise<void>} Resolves after the action.
   */
  override async handleClick(
    _component: unknown,
    _event: unknown,
    prop: unknown
  ): Promise<void> {
    switch (prop) {
      case "start":
        storyboardTutorialService.start(
          StoryboardHandler.scenario ?? StoryboardHandler.tutorialScenario
        );
        break;
      case "next":
        await storyboardTutorialService.next();
        break;
      case "previous":
        storyboardTutorialService.previous();
        break;
      case "abort":
        storyboardTutorialService.abort();
        break;
      case "end":
        storyboardTutorialService.end();
        break;
      case "confirm":
        StoryboardHandler.demo?.setInput(
          "confirmedValue",
          StoryboardHandler.personName
        );
        break;
      default:
        break;
    }
    StoryboardHandler.sync();
  }
}
