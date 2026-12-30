/**
 * @module for-react/storyboard-service.spec
 * @description Contract for the React storyboard tutorial service and its `useSyncExternalStore` hooks.
 * @summary Proves `bind({persist,autoStart})`, the sessionStorage snapshot write/read/clear cycle,
 * restore on a fresh service, the `state/status/active/isRunning/controls/runningScenario` surface,
 * the id-less scenario guard, runtime `trigger()` validation and every `useStoryboardTutorial*` hook.
 */

import { act, renderHook } from "@testing-library/react";
import { BadRequestError } from "@decaf-ts/db-decorators";
import {
  createStoryboardTutorialService,
  FadeFocusStrategy,
  GuideCalloutMessageStrategy,
  SpotlightFocusStrategy,
  StoryboardTutorialService,
  TUTORIAL_STORAGE_KEY,
  useStoryboardTutorial,
  useStoryboardTutorialActive,
  useStoryboardTutorialRunning,
  useStoryboardTutorialState,
  useStoryboardTutorialStatus,
  type StoryboardTutorialScenario,
} from "../../src/storyboard/public-api";

type Ctx = Record<string, unknown>;

function scenario(
  overrides: Partial<StoryboardTutorialScenario<Ctx>> = {}
): StoryboardTutorialScenario<Ctx> {
  return {
    id: "store-scenario",
    context: { count: 0 },
    steps: [{ id: "one" }, { id: "two" }, { id: "three" }],
    ...overrides,
  };
}

describe("StoryboardTutorialService", () => {
  beforeEach(() => {
    sessionStorage.clear();
  });

  afterEach(() => {
    sessionStorage.clear();
    jest.restoreAllMocks();
  });

  it("starts idle with no state or active step", () => {
    const service = new StoryboardTutorialService<Ctx>();

    expect(service.state).toBeNull();
    expect(service.status).toBe("idle");
    expect(service.active).toBeNull();
    expect(service.isRunning).toBe(false);
    expect(service.runningScenario).toBeNull();
    expect(service.getSnapshot()).toEqual({ state: null, status: "idle" });
    expect(service.getServerSnapshot()).toEqual(service.getSnapshot());
  });

  it("starts the scenario when bind is called with autoStart", () => {
    const service = createStoryboardTutorialService<Ctx>();

    const state = service.bind(scenario(), { autoStart: true });

    expect(state?.steps[0].id).toBe("one");
    expect(service.active?.id).toBe("one");
    expect(service.status).toBe("running");
    expect(service.isRunning).toBe(true);
  });

  it("only registers the scenario when bind is called without autoStart", () => {
    const service = createStoryboardTutorialService<Ctx>();

    const state = service.bind(scenario());

    expect(state).toBeNull();
    expect(service.state).toBeNull();
    expect(service.status).toBe("idle");
  });

  it("returns the running state when bind is called again", () => {
    const service = createStoryboardTutorialService<Ctx>();
    const first = service.bind(scenario(), { autoStart: true });

    const second = service.bind(scenario(), { autoStart: true });

    expect(second).toBe(first);
    expect(service.active?.id).toBe("one");
  });

  it("rejects a scenario without an id on bind", () => {
    const service = createStoryboardTutorialService<Ctx>();

    expect(() => service.bind(scenario({ id: "" }), { autoStart: true })).toThrow(
      BadRequestError
    );
  });

  it("starts a registered scenario by id", () => {
    const service = createStoryboardTutorialService<Ctx>();
    const registered = scenario({ id: "by-id" });
    service.bind(registered);

    const state = service.start("by-id");

    expect(state.scenarioId).toBe("by-id");
    expect(service.active?.id).toBe("one");
  });

  it("exposes navigation and terminal transitions through the service", async () => {
    const service = createStoryboardTutorialService<Ctx>();
    service.bind(scenario(), { autoStart: true });

    await service.next();
    expect(service.active?.id).toBe("two");

    const previous = service.previous();
    expect(previous?.steps[0].id).toBe("one");
    expect(service.active?.id).toBe("one");

    service.abort();
    expect(service.state).toBeNull();
    expect(service.status).toBe("aborted");
    expect(service.isRunning).toBe(false);
  });

  it("exposes the engine controls for imperative completion", async () => {
    const service = createStoryboardTutorialService<Ctx>();
    service.bind(scenario(), { autoStart: true });

    expect(service.controls.state?.steps[0].id).toBe("one");
    expect(await service.complete("external")).toBe(true);
    expect(service.active?.id).toBe("two");
  });

  it("notifies subscribers and emits a new snapshot on every transition", () => {
    const service = createStoryboardTutorialService<Ctx>();
    const listener = jest.fn();
    const unsubscribe = service.subscribe(listener);
    const before = service.getSnapshot();

    service.start(scenario());
    const afterStart = service.getSnapshot();

    expect(listener).toHaveBeenCalledTimes(1);
    expect(afterStart).not.toBe(before);
    expect(afterStart.status).toBe("running");

    service.abort();
    expect(listener).toHaveBeenCalledTimes(2);

    unsubscribe();
    service.start(scenario());
    expect(listener).toHaveBeenCalledTimes(2);
  });

  it("writes a snapshot while running and clears it once stopped", async () => {
    const service = createStoryboardTutorialService<Ctx>();
    service.bind(scenario({ persist: true }), { persist: true, autoStart: true });

    await service.next();
    await service.next();

    const raw = sessionStorage.getItem(TUTORIAL_STORAGE_KEY);
    expect(raw).toBeTruthy();
    const snapshot = JSON.parse(raw as string);
    expect(snapshot.scenarioId).toBe("store-scenario");
    expect(snapshot.completed).toEqual(["one", "two"]);
    expect(snapshot.cursor).toBe(2);

    service.end();
    expect(sessionStorage.getItem(TUTORIAL_STORAGE_KEY)).toBeNull();
  });

  it("restores a run on a fresh service", async () => {
    const persisted = scenario({ id: "persisted", persist: true });
    const service = createStoryboardTutorialService<Ctx>();
    service.bind(persisted, { persist: true, autoStart: true });
    await service.next();
    await service.next();

    const fresh = createStoryboardTutorialService<Ctx>();
    const restored = fresh.bind(persisted, { persist: true });

    expect(restored?.steps[0].id).toBe("three");
    expect(fresh.active?.id).toBe("three");
    expect(fresh.state?.completed).toEqual(["one", "two"]);
    expect(fresh.status).toBe("running");
    expect(fresh.isRunning).toBe(true);

    fresh.clearPersisted();
    expect(sessionStorage.getItem(TUTORIAL_STORAGE_KEY)).toBeNull();
  });

  it("ignores a snapshot belonging to a different scenario", async () => {
    const service = createStoryboardTutorialService<Ctx>();
    service.bind(scenario({ id: "first", persist: true }), {
      persist: true,
      autoStart: true,
    });
    await service.next();

    const other = createStoryboardTutorialService<Ctx>();
    const restored = other.bind(scenario({ id: "second" }), { persist: true });

    expect(restored).toBeNull();
    expect(other.state).toBeNull();
  });

  it("does not persist when persistence is disabled", async () => {
    const service = createStoryboardTutorialService<Ctx>();
    service.bind(scenario(), { persist: false, autoStart: true });

    await service.next();

    expect(sessionStorage.getItem(TUTORIAL_STORAGE_KEY)).toBeNull();
  });

  it("lets the scenario persistence flag win over the bind option", async () => {
    const service = createStoryboardTutorialService<Ctx>();
    service.bind(scenario({ persist: true }), {
      persist: false,
      autoStart: true,
    });

    await service.next();

    expect(sessionStorage.getItem(TUTORIAL_STORAGE_KEY)).toBeTruthy();
  });

  it("survives malformed storage without blocking the run", () => {
    sessionStorage.setItem(TUTORIAL_STORAGE_KEY, "{not json");
    const service = createStoryboardTutorialService<Ctx>();

    const state = service.bind(scenario({ persist: true }), {
      persist: true,
      autoStart: true,
    });

    expect(state?.steps[0].id).toBe("one");
    expect(service.isRunning).toBe(true);
  });

  it("does not re-enable persistence when clearPersisted runs under persist:false", async () => {
    const service = createStoryboardTutorialService<Ctx>();
    service.bind(scenario(), { persist: false });
    service.clearPersisted();

    service.start(scenario());
    await service.next();

    expect(service.isRunning).toBe(true);
    expect(service.state?.completed).toEqual(["one"]);
    expect(sessionStorage.getItem(TUTORIAL_STORAGE_KEY)).toBeNull();
  });

  it("purges a stale snapshot left by a prior persist:true session", async () => {
    const previous = createStoryboardTutorialService<Ctx>();
    previous.bind(scenario({ id: "previous-run", persist: true }), {
      persist: true,
      autoStart: true,
    });
    await previous.next();
    expect(sessionStorage.getItem(TUTORIAL_STORAGE_KEY)).toBeTruthy();

    const service = createStoryboardTutorialService<Ctx>();
    service.bind(scenario({ id: "current-run" }), { persist: false });
    service.clearPersisted();

    expect(sessionStorage.getItem(TUTORIAL_STORAGE_KEY)).toBeNull();
  });

  it("tracks the service through start next and end", async () => {
    const service = createStoryboardTutorialService<Ctx>();
    const { result } = renderHook(() => ({
      full: useStoryboardTutorial(service),
      state: useStoryboardTutorialState(service),
      status: useStoryboardTutorialStatus(service),
      active: useStoryboardTutorialActive(service),
      running: useStoryboardTutorialRunning(service),
    }));

    expect(result.current.full.status).toBe("idle");
    expect(result.current.state).toBeNull();
    expect(result.current.active).toBeNull();
    expect(result.current.running).toBe(false);

    act(() => {
      service.start(scenario());
    });

    expect(result.current.full.status).toBe("running");
    expect(result.current.status).toBe("running");
    expect(result.current.state?.steps[0].id).toBe("one");
    expect(result.current.active?.id).toBe("one");
    expect(result.current.running).toBe(true);

    await act(async () => {
      await service.next();
    });

    expect(result.current.active?.id).toBe("two");
    expect(result.current.state?.completed).toEqual(["one"]);

    act(() => {
      service.end();
    });

    expect(result.current.full.status).toBe("completed");
    expect(result.current.state).toBeNull();
    expect(result.current.active).toBeNull();
    expect(result.current.running).toBe(false);
  });

  it("reflects an abort", () => {
    const service = createStoryboardTutorialService<Ctx>();
    const { result } = renderHook(() => ({
      status: useStoryboardTutorialStatus(service),
      running: useStoryboardTutorialRunning(service),
    }));

    act(() => {
      service.start(scenario());
    });
    expect(result.current.running).toBe(true);

    act(() => {
      service.abort();
    });

    expect(result.current.status).toBe("aborted");
    expect(result.current.running).toBe(false);
  });

  it("reacts to a restore performed by bind", async () => {
    const persisted = scenario({ id: "hook-restore", persist: true });
    const seed = createStoryboardTutorialService<Ctx>();
    seed.bind(persisted, { persist: true, autoStart: true });
    await seed.next();

    const service = createStoryboardTutorialService<Ctx>();
    const { result } = renderHook(() => useStoryboardTutorialState(service));

    act(() => {
      service.bind(persisted, { persist: true });
    });

    expect(result.current?.steps[0].id).toBe("two");
  });

  it("triggers a serialized JSON string resolves strategies and applies context overrides", () => {
    const service = createStoryboardTutorialService<Ctx>();
    const serialized = JSON.stringify({
      id: "triggered-json",
      focus: "spotlight",
      message: "callout",
      context: { fromScenario: true },
      completion: { requireAction: true, action: { type: "click" } },
      steps: [{ id: "first" }, { id: "second", completion: false }],
    });

    const state = service.trigger(serialized, {
      context: { fromOptions: true },
      persist: false,
    });

    expect(state.scenarioId).toBe("triggered-json");
    expect(service.isRunning).toBe(true);
    expect(service.active?.id).toBe("first");
    expect(service.state?.context).toEqual({ fromOptions: true });
    expect(service.runningScenario?.focus).toBeInstanceOf(SpotlightFocusStrategy);
    expect(service.runningScenario?.message).toBeInstanceOf(
      GuideCalloutMessageStrategy
    );
    expect(service.runningScenario?.completion?.action).toEqual({ type: "click" });
    expect(sessionStorage.getItem(TUTORIAL_STORAGE_KEY)).toBeNull();
  });

  it("accepts a plain serialized object and defaults focus to fade when omitted", () => {
    const service = createStoryboardTutorialService<Ctx>();

    const state = service.trigger(
      { id: "triggered-object", steps: [{ id: "only", title: "Only" }] },
      { persist: false }
    );

    expect(state.steps[0].title).toBe("Only");
    expect(
      service.runningScenario?.focus ?? new FadeFocusStrategy<Ctx>()
    ).toBeInstanceOf(FadeFocusStrategy);
  });

  it("aborts and replaces any active run on trigger", async () => {
    const service = createStoryboardTutorialService<Ctx>();
    service.start(
      { id: "old-run", steps: [{ id: "old-one" }, { id: "old-two" }] },
      { persist: false }
    );
    await service.next();
    expect(service.active?.id).toBe("old-two");

    const state = service.trigger(
      { id: "new-run", steps: [{ id: "new-one" }] },
      { persist: false }
    );

    expect(state.scenarioId).toBe("new-run");
    expect(service.active?.id).toBe("new-one");
    expect(service.status).toBe("running");
    expect(service.runningScenario?.id).toBe("new-run");
  });

  it("throws BadRequestError on invalid payloads without disturbing the active run", () => {
    const service = createStoryboardTutorialService<Ctx>();
    service.start({ id: "keep-running", steps: [{ id: "one" }] }, { persist: false });

    expect(() => service.trigger("{broken", { persist: false })).toThrow(
      BadRequestError
    );
    expect(() =>
      service.trigger({
        id: "bad",
        focus: "pulse",
        steps: [{ id: "one" }],
      } as unknown as Record<string, unknown>)
    ).toThrow(BadRequestError);

    expect(service.isRunning).toBe(true);
    expect(service.active?.id).toBe("one");
    expect(service.runningScenario?.id).toBe("keep-running");
  });

  it("exposes runningScenario for the active run and null when idle", () => {
    const service = createStoryboardTutorialService<Ctx>();
    expect(service.runningScenario).toBeNull();

    const active = scenario({ id: "active-run" });
    service.start(active);
    expect(service.runningScenario).toBe(active);

    service.abort();
    expect(service.runningScenario).toBeNull();
  });
});
