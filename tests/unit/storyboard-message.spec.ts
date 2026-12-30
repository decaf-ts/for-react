/**
 * @module for-react/storyboard-message.spec
 * @description Unit spec for the storyboard tutorial message strategies.
 * @summary Covers the numbered action header prepended to the bubble, the
 * interaction hint mapping, the step-provided hint override, delegation to the
 * bubble strategy, teardown/no-duplicate guarantees and the requireAction controls.
 */

import {
  BubbleMessageStrategy,
  GuideCalloutMessageStrategy,
  TUTORIAL_BUBBLE_CLASS,
  TUTORIAL_CALLOUT_BADGE_CLASS,
  TUTORIAL_CALLOUT_HEAD_CLASS,
  TUTORIAL_CALLOUT_HINT_CLASS,
} from "../../src/storyboard/components/storyboard-tutorial/storyboard-tutorial.message";
import type {
  StoryboardTutorialControls,
  StoryboardTutorialState,
  StoryboardTutorialStep,
  TutorialCompletionConfig,
  TutorialMessageContext,
} from "../../src/storyboard/components/storyboard-tutorial/storyboard-tutorial.types";

type Ctx = Record<string, unknown>;

const hook = (alias: string): string => alias.split(/\s+/)[0];

function makeContainer(): HTMLElement {
  const container = document.createElement("div");
  document.body.appendChild(container);
  return container;
}

function makeState(
  cursor: number,
  steps: StoryboardTutorialStep<Ctx>[],
  completed: string[] = []
): StoryboardTutorialState<Ctx> {
  return {
    scenarioId: "spec",
    context: {},
    steps,
    cursor,
    completed,
    status: "running",
  };
}

function makeContext(
  step: StoryboardTutorialStep<Ctx>,
  options: {
    cursor?: number;
    container?: HTMLElement;
    anchor?: HTMLElement | null;
    completion?: TutorialCompletionConfig;
  } = {}
): TutorialMessageContext<Ctx> & { container: HTMLElement } {
  const cursor = options.cursor ?? 0;
  const container = options.container ?? makeContainer();
  const controls = {
    complete: jest.fn().mockResolvedValue(true),
    abort: jest.fn(),
    previous: jest.fn(),
    next: jest.fn(),
    goTo: jest.fn(),
    end: jest.fn(),
  } as unknown as StoryboardTutorialControls<Ctx>;
  return {
    step,
    state: makeState(cursor, [step]),
    targets: [],
    anchor: options.anchor ?? null,
    container,
    controls,
    labels: {},
    completion: options.completion,
  };
}

function bubbleOf(container: HTMLElement): HTMLElement | null {
  return container.querySelector<HTMLElement>(`.${hook(TUTORIAL_BUBBLE_CLASS)}`);
}

describe("GuideCalloutMessageStrategy", () => {
  afterEach(() => {
    document.querySelectorAll("body > *").forEach((element) => element.remove());
  });

  it("exposes the callout strategy name", () => {
    expect(new GuideCalloutMessageStrategy<Ctx>().name).toBe("callout");
  });

  it("extends the bubble strategy", () => {
    expect(new GuideCalloutMessageStrategy<Ctx>()).toBeInstanceOf(
      BubbleMessageStrategy
    );
  });

  it("renders the bubble with the step title and content", () => {
    const step: StoryboardTutorialStep<Ctx> = {
      id: "s1",
      title: "Focus the composer",
      content: "Click the composer to start a prompt.",
    };
    const context = makeContext(step);
    const strategy = new GuideCalloutMessageStrategy<Ctx>();

    strategy.render(context);

    const bubble = bubbleOf(context.container);
    expect(bubble).not.toBeNull();
    expect(bubble!.textContent).toContain("Focus the composer");
    expect(bubble!.textContent).toContain("Click the composer to start a prompt.");
  });

  it("prepends a numbered action header to the bubble", () => {
    const context = makeContext(
      { id: "s1", action: { type: "click" } },
      { cursor: 2 }
    );
    const strategy = new GuideCalloutMessageStrategy<Ctx>();

    strategy.render(context);

    const bubble = bubbleOf(context.container)!;
    const head = bubble.firstElementChild as HTMLElement;
    expect(head.classList.contains(hook(TUTORIAL_CALLOUT_HEAD_CLASS))).toBe(true);
    expect(
      head.querySelector(`.${hook(TUTORIAL_CALLOUT_BADGE_CLASS)}`)!.textContent
    ).toBe("3");
    expect(
      head.querySelector(`.${hook(TUTORIAL_CALLOUT_HINT_CLASS)}`)!.textContent
    ).toBe("Click here");
  });

  it("reads the interaction hint from a step-level completion action", () => {
    const context = makeContext({
      id: "s1",
      completion: { action: { type: "input" } },
    });
    const strategy = new GuideCalloutMessageStrategy<Ctx>();

    strategy.render(context);

    const hint = bubbleOf(context.container)!.querySelector<HTMLElement>(
      `.${hook(TUTORIAL_CALLOUT_HINT_CLASS)}`
    )!;
    expect(hint.textContent).toBe("Type here");

    const dragContext = makeContext({ id: "s2", action: { type: "drag" } });
    strategy.render(dragContext);
    expect(
      bubbleOf(dragContext.container)!.querySelector<HTMLElement>(
        `.${hook(TUTORIAL_CALLOUT_HINT_CLASS)}`
      )!.textContent
    ).toBe("Drag here");

    const keysContext = makeContext({
      id: "s3",
      action: { type: "keys", keys: ["Ctrl", "S"] },
    });
    strategy.render(keysContext);
    expect(
      bubbleOf(keysContext.container)!.querySelector<HTMLElement>(
        `.${hook(TUTORIAL_CALLOUT_HINT_CLASS)}`
      )!.textContent
    ).toBe("Press Ctrl + S");
  });

  it("prefers a step-provided hint label", () => {
    const context = makeContext({
      id: "s1",
      action: { type: "click" },
      data: { hint: "Choose the workspace" },
    });
    const strategy = new GuideCalloutMessageStrategy<Ctx>();

    strategy.render(context);

    const hint = bubbleOf(context.container)!.querySelector<HTMLElement>(
      `.${hook(TUTORIAL_CALLOUT_HINT_CLASS)}`
    )!;
    expect(hint.textContent).toBe("Choose the workspace");
  });

  it("keeps the header before the title so the action reads first", () => {
    const context = makeContext({
      id: "s1",
      title: "Title",
      content: "Body",
      action: { type: "click" },
    });
    const strategy = new GuideCalloutMessageStrategy<Ctx>();

    strategy.render(context);

    const bubble = bubbleOf(context.container)!;
    expect(
      bubble.children[0].classList.contains(hook(TUTORIAL_CALLOUT_HEAD_CLASS))
    ).toBe(true);
    expect(bubble.children[1].textContent).toBe("Title");
  });

  it("clear removes the bubble and its callout header", () => {
    const context = makeContext({ id: "s1", action: { type: "click" } });
    const strategy = new GuideCalloutMessageStrategy<Ctx>();

    strategy.render(context);
    strategy.clear(context);

    expect(bubbleOf(context.container)).toBeNull();
    expect(
      context.container.querySelector(`.${hook(TUTORIAL_CALLOUT_HEAD_CLASS)}`)
    ).toBeNull();
  });

  it("re-rendering replaces the previous bubble instead of stacking them", () => {
    const context = makeContext({ id: "s1", action: { type: "click" } });
    const strategy = new GuideCalloutMessageStrategy<Ctx>();

    strategy.render(context);
    strategy.render(context);

    expect(
      context.container.querySelectorAll(`.${hook(TUTORIAL_BUBBLE_CLASS)}`)
    ).toHaveLength(1);
    expect(
      context.container.querySelectorAll(`.${hook(TUTORIAL_CALLOUT_HEAD_CLASS)}`)
    ).toHaveLength(1);
  });
});

describe("BubbleMessageStrategy requireAction controls", () => {
  afterEach(() => {
    document.querySelectorAll("body > *").forEach((element) => element.remove());
  });

  it("disables the bypassing Next Finish and close controls while an action is required", () => {
    const context = makeContext(
      { id: "s1", title: "Click", content: "Click the button" },
      { completion: { requireAction: true, action: { type: "click" } } }
    );
    const strategy = new BubbleMessageStrategy<Ctx>();

    strategy.render(context);

    const bubble = bubbleOf(context.container)!;
    const primary = bubble.querySelector<HTMLButtonElement>(
      ".dcf-storyboard-tutorial__bubble-primary"
    )!;
    const close = bubble.querySelector<HTMLButtonElement>(
      ".dcf-storyboard-tutorial__bubble-close"
    )!;
    const abort = bubble.querySelector<HTMLButtonElement>(
      ".dcf-storyboard-tutorial__bubble-abort"
    )!;
    expect(primary.disabled).toBe(true);
    expect(close.disabled).toBe(true);
    expect(close.getAttribute("aria-label")).toBe("Close");
    expect(abort.disabled).toBe(false);
  });

  it("keeps the Next Finish and close controls enabled by default", () => {
    const context = makeContext(
      { id: "s1", title: "Click", content: "Click the button" },
      { completion: { action: { type: "click" } } }
    );
    const strategy = new BubbleMessageStrategy<Ctx>();

    strategy.render(context);

    const bubble = bubbleOf(context.container)!;
    expect(
      bubble.querySelector<HTMLButtonElement>(
        ".dcf-storyboard-tutorial__bubble-primary"
      )!.disabled
    ).toBe(false);
    expect(
      bubble.querySelector<HTMLButtonElement>(
        ".dcf-storyboard-tutorial__bubble-close"
      )!.disabled
    ).toBe(false);
  });
});
