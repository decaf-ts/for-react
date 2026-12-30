/**
 * @module module:storyboard/components/storyboard-tutorial/storyboard-tutorial.service
 * @description Storyboard tutorial service for React hosts.
 * @summary Owns the {@link StoryboardTutorialEngine} and exposes it as an immutable
 * snapshot for `useSyncExternalStore` plus the start/next/previous/abort/end controls.
 * The module singleton survives route navigation in memory, so a tutorial can span
 * multiple routes; an optional sessionStorage snapshot additionally lets the host
 * resume the run after a hard reload once it re-supplies the scenario.
 */

import { BadRequestError } from "@decaf-ts/db-decorators";
import { useSyncExternalStore } from "react";
import { StoryboardTutorialEngine, type StoryboardTutorialClock } from "./storyboard-tutorial.engine.js";
import { deserializeStoryboardTutorial } from "./storyboard-tutorial.serialization.js";
import { TUTORIAL_STORAGE_KEY } from "./storyboard-tutorial.types.js";
import type {
  StoryboardTutorialControls,
  StoryboardTutorialScenario,
  StoryboardTutorialSerializedScenario,
  StoryboardTutorialState,
  StoryboardTutorialStep,
  StoryboardTutorialTriggerOptions,
  TutorialCompletionReason,
  TutorialContext,
  TutorialStatus,
} from "./storyboard-tutorial.types.js";

export type { StoryboardTutorialTriggerOptions } from "./storyboard-tutorial.types.js";

/**
 * @description Serializable snapshot of a running tutorial.
 * @summary Steps carry functions and are not persisted; only the fields needed
 * to rebuild the remaining steps from a registered scenario are stored.
 * @interface PersistedStoryboardTutorialState
 * @template C the tutorial context type
 * @memberOf module:storyboard/components/storyboard-tutorial/storyboard-tutorial.service
 */
export interface PersistedStoryboardTutorialState<C extends TutorialContext = TutorialContext> {
  /** Identifier of the scenario the snapshot belongs to. */
  scenarioId: string;
  /** Accumulated context at the time of persistence. */
  context: C;
  /** Zero-based cursor of the active step within the original scenario. */
  cursor: number;
  /** Ids of the steps already consumed, in execution order. */
  completed: string[];
}

/**
 * @description Immutable projection React subscribers read from.
 * @summary Identity changes on every engine transition, so `useSyncExternalStore`
 * re-renders exactly when the state or status changes and never on unrelated
 * service activity.
 * @interface StoryboardTutorialSnapshot
 * @template C the tutorial context type
 * @memberOf module:storyboard/components/storyboard-tutorial/storyboard-tutorial.service
 */
export interface StoryboardTutorialSnapshot<C extends TutorialContext = TutorialContext> {
  /** The current whole storyboard state, or null when no tutorial is running. */
  readonly state: StoryboardTutorialState<C> | null;
  /** The current lifecycle status. */
  readonly status: TutorialStatus;
}

/**
 * @description Callback invoked by the service whenever a snapshot changes.
 * @typedef {Function} StoryboardTutorialListener
 * @memberOf module:storyboard/components/storyboard-tutorial/storyboard-tutorial.service
 */
export type StoryboardTutorialListener = () => void;

/**
 * @description Reactive facade over the storyboard tutorial engine.
 * @summary Holds the running scenario in memory for the lifetime of the
 * application, mirrors the state/status into an immutable snapshot for React
 * subscribers, and persists a serializable snapshot so a reload can resume the run.
 * @class StoryboardTutorialService
 * @template C the tutorial context type
 * @memberOf module:storyboard/components/storyboard-tutorial/storyboard-tutorial.service
 */
export class StoryboardTutorialService<C extends TutorialContext = TutorialContext> {
  /** The current whole storyboard state, or null when no tutorial is running. */
  private currentState: StoryboardTutorialState<C> | null = null;

  /** The current lifecycle status. */
  private currentStatus: TutorialStatus = "idle";

  /** Immutable snapshot exposed to `useSyncExternalStore`. */
  private snapshot: StoryboardTutorialSnapshot<C> = { state: null, status: "idle" };

  /** Registered snapshot listeners. */
  private readonly listeners = new Set<StoryboardTutorialListener>();

  /** Whether snapshots are written to sessionStorage; overridable at bind time. */
  private persistEnabled: boolean = true;

  /** The wrapped engine owning the actual run state. */
  private readonly engine: StoryboardTutorialEngine<C>;

  /**
   * @description Creates a service wrapping a fresh engine.
   * @param clock optional injectable time source forwarded to the engine.
   * @memberOf module:storyboard/components/storyboard-tutorial/storyboard-tutorial.service
   */
  constructor(clock?: StoryboardTutorialClock) {
    this.engine = new StoryboardTutorialEngine<C>((state, status) => this.handleChange(state, status), clock);
  }

  /**
   * @description The current whole storyboard state, or null when idle.
   * @memberOf module:storyboard/components/storyboard-tutorial/storyboard-tutorial.service
   */
  get state(): StoryboardTutorialState<C> | null {
    return this.currentState;
  }

  /**
   * @description The current lifecycle status.
   * @memberOf module:storyboard/components/storyboard-tutorial/storyboard-tutorial.service
   */
  get status(): TutorialStatus {
    return this.currentStatus;
  }

  /**
   * @description The currently active step, or null when idle.
   * @memberOf module:storyboard/components/storyboard-tutorial/storyboard-tutorial.service
   */
  get active(): StoryboardTutorialStep<C> | null {
    return this.currentState?.steps[0] ?? null;
  }

  /**
   * @description Whether a step is active and the run is running.
   * @memberOf module:storyboard/components/storyboard-tutorial/storyboard-tutorial.service
   */
  get isRunning(): boolean {
    return this.currentStatus === "running" && !!this.active;
  }

  /**
   * @description Controls surface handed to steps, strategies and the host.
   * @returns the engine as a controls implementation.
   * @memberOf module:storyboard/components/storyboard-tutorial/storyboard-tutorial.service
   */
  get controls(): StoryboardTutorialControls<C> {
    return this.engine;
  }

  /**
   * @description The scenario backing the active run, or null when idle.
   * @summary Lets the mounted host apply scenario-level focus/message/labels/completion
   * defaults for runs started by {@link trigger} or by a bound scenario.
   * @memberOf module:storyboard/components/storyboard-tutorial/storyboard-tutorial.service
   */
  get runningScenario(): StoryboardTutorialScenario<C> | null {
    return this.engine.currentScenario;
  }

  /**
   * @description Subscribes a listener to snapshot changes.
   * @param listener the callback to invoke on every transition.
   * @returns an unsubscribe function.
   * @memberOf module:storyboard/components/storyboard-tutorial/storyboard-tutorial.service
   */
  subscribe = (listener: StoryboardTutorialListener): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  /**
   * @description Returns the current snapshot for `useSyncExternalStore`.
   * @returns the current immutable snapshot.
   * @memberOf module:storyboard/components/storyboard-tutorial/storyboard-tutorial.service
   */
  getSnapshot = (): StoryboardTutorialSnapshot<C> => this.snapshot;

  /**
   * @description Returns the server snapshot, identical to {@link getSnapshot}
   * because the service holds no server-specific state.
   * @returns the current immutable snapshot.
   * @memberOf module:storyboard/components/storyboard-tutorial/storyboard-tutorial.service
   */
  getServerSnapshot = (): StoryboardTutorialSnapshot<C> => this.snapshot;

  /**
   * @description Registers a scenario and resumes or starts it.
   * @summary Called by the host component whenever a scenario is bound. It
   * registers the scenario so a persisted run can be rebuilt, restores the run when
   * a snapshot for the same scenario exists and no run is already in memory, and
   * otherwise starts the run when `autoStart` is requested.
   * @param scenario the scenario to bind.
   * @param options binding options (`persist` and `autoStart`).
   * @returns the current state, or null when no run is active.
   * @memberOf module:storyboard/components/storyboard-tutorial/storyboard-tutorial.service
   */
  bind(
    scenario: StoryboardTutorialScenario<C>,
    options: { persist?: boolean; autoStart?: boolean } = {}
  ): StoryboardTutorialState<C> | null {
    if (!scenario?.id) throw new BadRequestError("A storyboard tutorial scenario requires an id");
    this.engine.register(scenario);
    if (options.persist !== undefined) this.persistEnabled = options.persist;
    if (scenario.persist !== undefined) this.persistEnabled = scenario.persist;

    if (this.currentState) return this.currentState;
    const snapshot = this.readSnapshot(scenario.id);
    if (snapshot) return this.engine.restore(scenario, snapshot);
    if (options.autoStart) return this.start(scenario);
    return null;
  }

  /**
   * @description Starts a scenario.
   * @param scenarioOrId the scenario instance or a registered scenario id.
   * @param context optional initial context overriding the scenario's own.
   * @returns the initial storyboard state.
   * @memberOf module:storyboard/components/storyboard-tutorial/storyboard-tutorial.service
   */
  start(scenarioOrId: StoryboardTutorialScenario<C> | string, context?: C): StoryboardTutorialState<C> {
    return this.engine.start(scenarioOrId, context);
  }

  /**
   * @description Triggers a serialized storyboard at runtime.
   * @summary Validates and deserializes the JSON string or plain serialized object,
   * aborts/replaces any active run, registers the scenario and starts it with optional
   * initial context. Built-in focus/message names resolve to strategy instances and the
   * mounted `ngx-decaf-storyboard-tutorial` host renders the run using the active scenario's
   * defaults even when its `scenario` prop is unset. Invalid payloads throw
   * `BadRequestError` without disturbing an active run.
   * @param serialized serialized scenario as a JSON string or plain object.
   * @param options optional initial context and persistence override.
   * @returns the initial storyboard state of the triggered run.
   * @throws {BadRequestError} when the serialized payload is invalid.
   * @memberOf module:storyboard/components/storyboard-tutorial/storyboard-tutorial.service
   */
  trigger(
    serialized: string | StoryboardTutorialSerializedScenario | Record<string, unknown>,
    options: StoryboardTutorialTriggerOptions<C> = {}
  ): StoryboardTutorialState<C> {
    const scenario = deserializeStoryboardTutorial<C>(serialized);
    if (this.currentState) this.abort();
    if (options.persist !== undefined) this.persistEnabled = options.persist;
    if (scenario.persist !== undefined) this.persistEnabled = scenario.persist;
    this.engine.register(scenario);
    return this.engine.start(scenario, options.context);
  }

  /**
   * @description Advances to the next step.
   * @returns the resulting state, or null when the tutorial ended. When the active
   * step requires an action, returns the unchanged state until that action completes it.
   * @memberOf module:storyboard/components/storyboard-tutorial/storyboard-tutorial.service
   */
  next(): Promise<StoryboardTutorialState<C> | null> {
    return this.engine.next();
  }

  /**
   * @description Requests completion of the active step using its completion policy.
   * @summary Config-aware and idempotent counterpart to {@link next}: used by
   * timeouts, detected user actions, the message bubble's close control and
   * app-driven imperative triggers. It honours the step's `minTime` floor.
   * @param reason why the completion is being requested.
   * @returns true when the step advanced, false when deferred or ignored.
   * @memberOf module:storyboard/components/storyboard-tutorial/storyboard-tutorial.service
   */
  complete(reason?: TutorialCompletionReason): Promise<boolean> {
    return this.engine.complete(reason);
  }

  /**
   * @description Returns to the previous step.
   * @returns the restored state.
   * @memberOf module:storyboard/components/storyboard-tutorial/storyboard-tutorial.service
   */
  previous(): StoryboardTutorialState<C> | null {
    return this.engine.previous();
  }

  /**
   * @description Jumps to a step by id.
   * @param stepId the target step id.
   * @returns the resulting state.
   * @memberOf module:storyboard/components/storyboard-tutorial/storyboard-tutorial.service
   */
  goTo(stepId: string): StoryboardTutorialState<C> | null {
    return this.engine.goTo(stepId);
  }

  /**
   * @description Aborts the running tutorial.
   * @returns null, always.
   * @memberOf module:storyboard/components/storyboard-tutorial/storyboard-tutorial.service
   */
  abort(): StoryboardTutorialState<C> | null {
    return this.engine.abort();
  }

  /**
   * @description Ends the running tutorial successfully.
   * @returns null, always.
   * @memberOf module:storyboard/components/storyboard-tutorial/storyboard-tutorial.service
   */
  end(): StoryboardTutorialState<C> | null {
    return this.engine.end();
  }

  /**
   * @description Removes the persisted snapshot from `sessionStorage`.
   * @summary Always removes the storage key, even when persistence is disabled
   * for the active scenario, so a snapshot left behind by an earlier `persist:true`
   * session cannot leak tutorial context. The `persistEnabled` flag is
   * deliberately left untouched: re-enabling persistence here would contradict a
   * `persist:false` configuration and let the next transition write context back
   * to storage. Storage failures are swallowed.
   * @memberOf module:storyboard/components/storyboard-tutorial/storyboard-tutorial.service
   */
  clearPersisted(): void {
    const storage = this.storage();
    if (!storage) return;
    try {
      storage.removeItem(TUTORIAL_STORAGE_KEY);
    } catch {
      // Storage can be unavailable; clearing is best-effort, matching writeSnapshot.
    }
  }

  /**
   * @description Reacts to an engine transition.
   * @summary Mirrors the state and status into a fresh snapshot, notifies
   * listeners and persists or clears the serializable snapshot.
   * @memberOf module:storyboard/components/storyboard-tutorial/storyboard-tutorial.service
   */
  private handleChange(state: StoryboardTutorialState<C> | null, status: TutorialStatus): void {
    this.currentState = state;
    this.currentStatus = status;
    this.snapshot = { state, status };
    this.writeSnapshot(state);
    for (const listener of [...this.listeners]) listener();
  }

  /**
   * @description Reads a persisted snapshot for the given scenario.
   * @memberOf module:storyboard/components/storyboard-tutorial/storyboard-tutorial.service
   */
  private readSnapshot(scenarioId: string): PersistedStoryboardTutorialState<C> | null {
    const storage = this.storage();
    if (!storage) return null;
    try {
      const raw = storage.getItem(TUTORIAL_STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as PersistedStoryboardTutorialState<C>;
      if (parsed?.scenarioId !== scenarioId) return null;
      return parsed;
    } catch {
      return null;
    }
  }

  /**
   * @description Persists the serializable part of the current state.
   * @summary Steps carry functions and are not serializable; only the scenario id,
   * context, cursor and completed ids are persisted. On restore the remaining steps
   * are rebuilt from the scenario, so steps inserted dynamically before a hard
   * reload are not restored.
   * @memberOf module:storyboard/components/storyboard-tutorial/storyboard-tutorial.service
   */
  private writeSnapshot(state: StoryboardTutorialState<C> | null): void {
    if (!this.persistEnabled) return;
    const storage = this.storage();
    if (!storage) return;
    try {
      if (!state || state.status !== "running") {
        storage.removeItem(TUTORIAL_STORAGE_KEY);
        return;
      }
      const snapshot: PersistedStoryboardTutorialState<C> = {
        scenarioId: state.scenarioId,
        context: state.context,
        cursor: state.cursor,
        completed: state.completed,
      };
      storage.setItem(TUTORIAL_STORAGE_KEY, JSON.stringify(snapshot));
    } catch {
      // Storage can be unavailable or full (private mode, SSR); persistence is
      // best-effort and never blocks the in-memory run.
    }
  }

  /**
   * @description Resolves the sessionStorage, when available.
   * @memberOf module:storyboard/components/storyboard-tutorial/storyboard-tutorial.service
   */
  private storage(): Storage | null {
    try {
      return globalThis.sessionStorage ?? null;
    } catch {
      return null;
    }
  }
}

/**
 * @description Creates an isolated service for hosts that need more than one tutorial.
 * @template C the tutorial context type
 * @param clock optional injectable time source forwarded to the engine.
 * @returns a new service instance.
 * @memberOf module:storyboard/components/storyboard-tutorial/storyboard-tutorial.service
 */
export function createStoryboardTutorialService<C extends TutorialContext = TutorialContext>(
  clock?: StoryboardTutorialClock
): StoryboardTutorialService<C> {
  return new StoryboardTutorialService<C>(clock);
}

/**
 * @description Default module-singleton service shared by the React host and hooks.
 * @summary Use {@link createStoryboardTutorialService} when a host needs isolated
 * tutorial state.
 * @constant
 * @type {StoryboardTutorialService}
 * @memberOf module:storyboard/components/storyboard-tutorial/storyboard-tutorial.service
 */
export const storyboardTutorialService = new StoryboardTutorialService();

/**
 * @description Subscribes a component to the full tutorial snapshot.
 * @summary Uses `useSyncExternalStore` so the component re-renders only when the
 * service's snapshot identity changes. Defaults to the module singleton.
 * @template C the tutorial context type
 * @param service the service to subscribe to; defaults to {@link storyboardTutorialService}.
 * @returns the current state/status snapshot.
 * @memberOf module:storyboard/components/storyboard-tutorial/storyboard-tutorial.service
 */
export function useStoryboardTutorial<C extends TutorialContext = TutorialContext>(
  service: StoryboardTutorialService<C> = storyboardTutorialService as unknown as StoryboardTutorialService<C>
): StoryboardTutorialSnapshot<C> {
  return useSyncExternalStore(service.subscribe, service.getSnapshot, service.getServerSnapshot);
}

/**
 * @description Selects the current whole storyboard state.
 * @template C the tutorial context type
 * @param service the service to read; defaults to the module singleton.
 * @returns the current state, or null when idle.
 * @memberOf module:storyboard/components/storyboard-tutorial/storyboard-tutorial.service
 */
export function useStoryboardTutorialState<C extends TutorialContext = TutorialContext>(
  service?: StoryboardTutorialService<C>
): StoryboardTutorialState<C> | null {
  return useStoryboardTutorial(service).state;
}

/**
 * @description Selects the current lifecycle status.
 * @template C the tutorial context type
 * @param service the service to read; defaults to the module singleton.
 * @returns the current status.
 * @memberOf module:storyboard/components/storyboard-tutorial/storyboard-tutorial.service
 */
export function useStoryboardTutorialStatus<C extends TutorialContext = TutorialContext>(
  service?: StoryboardTutorialService<C>
): TutorialStatus {
  return useStoryboardTutorial(service).status;
}

/**
 * @description Selects the currently active step.
 * @template C the tutorial context type
 * @param service the service to read; defaults to the module singleton.
 * @returns the active step, or null when idle.
 * @memberOf module:storyboard/components/storyboard-tutorial/storyboard-tutorial.service
 */
export function useStoryboardTutorialActive<C extends TutorialContext = TutorialContext>(
  service?: StoryboardTutorialService<C>
): StoryboardTutorialStep<C> | null {
  return useStoryboardTutorial(service).state?.steps[0] ?? null;
}

/**
 * @description Selects whether a step is currently running.
 * @template C the tutorial context type
 * @param service the service to read; defaults to the module singleton.
 * @returns true when the run is running and has an active step.
 * @memberOf module:storyboard/components/storyboard-tutorial/storyboard-tutorial.service
 */
export function useStoryboardTutorialRunning<C extends TutorialContext = TutorialContext>(
  service?: StoryboardTutorialService<C>
): boolean {
  const snapshot = useStoryboardTutorial(service);
  return snapshot.status === "running" && !!snapshot.state?.steps[0];
}
