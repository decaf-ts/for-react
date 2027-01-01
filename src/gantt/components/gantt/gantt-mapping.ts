/**
 * @module gantt/components/gantt/gantt-mapping
 * @description Internal dhtmlx projection of the host task model.
 * @summary Validates and projects host tasks into the flat row and link shape the dhtmlx-gantt
 * renderer consumes, preserving the reference parent/milestone/dependency/editability/issue,
 * group, ungrouped fallback, flat-group and padded-timeline semantics. The module is internal to
 * the `./gantt` entry and exports no public entry name.
 */
import { GANTT_VIEW_SCALES, type GanttConfig, type GanttDependencyType, type GanttGroup, type GanttModelIssue, type GanttViewScale } from './theme.js';
import {
  addGanttDays,
  ganttDependencyType,
  normalizeGanttDate,
  startOfGanttDay,
} from './gantt.utils.js';

/**
 * @description Origin record attached to every projected renderer task.
 * @summary Lets event handlers and imperative calls resolve the host task without re-projecting
 * the model, while knowing the configured id and whether the task renders as a milestone.
 * @interface GanttTaskOrigin
 * @template T - Host task type rendered on the timeline.
 * @memberOf module:gantt/components/gantt/gantt-mapping
 */
export interface GanttTaskOrigin<T> {
  readonly task: T;
  readonly taskId: string;
  readonly milestone: boolean;
}

/**
 * @description Flat task record consumed by the dhtmlx-gantt renderer.
 * @summary The renderer only understands plain objects with its field names; the projection
 * turns host tasks into this shape. Missing dates set `hide_bar` so invalid tasks stay in the
 * table without a bar. Declared groups add `group_id`; the tree mode uses `parent`.
 * @interface GanttDataTask
 * @memberOf module:gantt/components/gantt/gantt-mapping
 */
export interface GanttDataTask {
  readonly id: string;
  readonly text: string;
  readonly start_date?: Date;
  readonly end_date?: Date;
  readonly duration?: number;
  progress?: number;
  readonly parent?: string;
  readonly group_id?: string;
  type: 'task' | 'project' | 'milestone';
  readonly open: boolean;
  readonly color?: string;
  readonly editable: boolean;
  readonly readonly: boolean;
  readonly hide_bar?: boolean;
  children?: GanttDataTask[];
  links?: readonly { readonly type: string; readonly link: string }[];
}

/**
 * @description Dependency link consumed by the dhtmlx-gantt renderer.
 * @interface GanttDataLink
 * @memberOf module:gantt/components/gantt/gantt-mapping
 */
export interface GanttDataLink {
  readonly id: string;
  readonly source: string;
  readonly target: string;
  readonly type: GanttDependencyType;
}

/**
 * @description A host task projected onto the timeline.
 * @interface GanttMappedTask
 * @template T - Host task type rendered on the timeline.
 * @memberOf module:gantt/components/gantt/gantt-mapping
 */
export interface GanttMappedTask<T> {
  readonly data: GanttDataTask;
  readonly task: T;
  readonly taskId: string;
  readonly title: string;
  readonly milestone: boolean;
  readonly start: Date | null;
  readonly end: Date | null;
  readonly progress: number | null;
  readonly editable: boolean;
  readonly tooltip: string | null;
  readonly parentId: string | null;
  readonly hasChildren: boolean;
  readonly groupId: string | null;
}

/**
 * @description Outcome of projecting the host model onto the timeline.
 * @interface GanttMappingResult
 * @template T - Host task type rendered on the timeline.
 * @memberOf module:gantt/components/gantt/gantt-mapping
 */
export interface GanttMappingResult<T> {
  readonly items: readonly GanttDataTask[];
  readonly tasks: readonly GanttDataTask[];
  readonly links: readonly GanttDataLink[];
  readonly byId: ReadonlyMap<string, GanttMappedTask<T>>;
  readonly groups: readonly GanttGroup[];
  readonly groupCounts: ReadonlyMap<string, number>;
  readonly dependencies: ReadonlyMap<string, readonly { id: string; type: GanttDependencyType }[]>;
  readonly issues: readonly GanttModelIssue[];
  readonly taskCount: number;
  readonly hasValidTasks: boolean;
  readonly timelineStart: Date | null;
  readonly timelineEnd: Date | null;
}

/**
 * @description Options controlling how the host model is projected.
 * @interface GanttMappingOptions
 * @memberOf module:gantt/components/gantt/gantt-mapping
 */
export interface GanttMappingOptions {
  readonly draggable: boolean;
  readonly revision?: number;
}

/**
 * @description Fallback group id for tasks whose `group` accessor returns no id while other
 * tasks declare one, so they never disappear from the timeline.
 * @constant
 * @memberOf module:gantt/components/gantt/gantt-mapping
 */
export const GANTT_UNGROUPED_GROUP_ID = 'dcf-gantt-ungrouped';

/** Structural header row accepted by the dhtmlx scale configuration. */
export interface GanttScaleDefinition {
  readonly unit: string;
  readonly step?: number;
  readonly format?: string | ((date: Date) => string);
  readonly date?: string | ((date: Date) => string);
  readonly column_width?: number;
}

const LINK_TYPES: Record<GanttDependencyType, string> = {
  fs: '0',
  ff: '2',
  ss: '1',
  sf: '3',
};

/**
 * @description Maps a facade dependency type onto the dhtmlx link code.
 * @param {GanttDependencyType} type - Dependency semantics.
 * @return {string} The renderer link code (`fs` 0, `ss` 1, `ff` 2, `sf` 3).
 * @function ganttLinkCode
 * @memberOf module:gantt/components/gantt/gantt-mapping
 */
export function ganttLinkCode(type: GanttDependencyType): string {
  return LINK_TYPES[type];
}

/**
 * @description Maps a facade timeline scale onto the dhtmlx scale configuration.
 * @param {GanttViewScale} scale - Timeline scale selected by the toolbar.
 * @return {readonly GanttScaleDefinition[]} Renderer scale rows, coarsest first.
 * @function ganttScales
 * @memberOf module:gantt/components/gantt/gantt-mapping
 */
function ganttYearQuarterLabel(date: Date): string {
  return `${date.getFullYear()} Q${Math.floor(date.getMonth() / 3) + 1}`;
}

function ganttWeekLabel(date: Date): string {
  const value = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const day = value.getUTCDay() || 7;
  value.setUTCDate(value.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(value.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((value.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7);
  const suffix =
    week % 100 >= 11 && week % 100 <= 13
      ? 'th'
      : week % 10 === 1
        ? 'st'
        : week % 10 === 2
          ? 'nd'
          : week % 10 === 3
            ? 'rd'
            : 'th';
  return `${week}${suffix}`;
}

export function ganttScales(scale: GanttViewScale): readonly GanttScaleDefinition[] {
  switch (scale) {
    case 'day':
      return [
        { unit: 'week', format: '%M %Y' },
        { unit: 'day', step: 1, format: '%j', column_width: 35 },
      ];
    case 'week':
      return [
        { unit: 'week', format: '%Y' },
        { unit: 'week', step: 1, format: ganttWeekLabel, column_width: 280 },
      ];
    case 'quarter':
      return [
        { unit: 'year', format: '%Y' },
        { unit: 'quarter', format: ganttYearQuarterLabel, column_width: 500 },
      ];
    case 'year':
      return [{ unit: 'year', format: '%Y', column_width: 480 }];
    case 'hour':
      return [
        { unit: 'day', format: '%M %j' },
        { unit: 'hour', step: 1, format: '%H:%i', column_width: 80 },
      ];
    case 'month':
    default:
      return [
        { unit: 'quarter', format: ganttYearQuarterLabel },
        { unit: 'month', format: '%M', column_width: 280 },
      ];
  }
}

/**
 * @description Maps a dhtmlx scale configuration back onto the facade timeline scale.
 * @param {readonly GanttScaleDefinition[]} scales - Scale rows to compare.
 * @return {GanttViewScale | null} The matching scale, or `null` when the rows match none.
 * @function ganttScaleFromConfig
 * @memberOf module:gantt/components/gantt/gantt-mapping
 */
export function ganttScaleFromConfig(scales: readonly GanttScaleDefinition[]): GanttViewScale | null {
  const units = scales.map((scale) => `${scale.unit}:${scale.step ?? ''}`).join('|');
  for (const scale of GANTT_VIEW_SCALES) {
    const candidate = ganttScales(scale)
      .map((entry) => `${entry.unit}:${entry.step ?? ''}`)
      .join('|');
    if (candidate === units) return scale;
  }
  return null;
}

function isProgress(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 1;
}

/**
 * @description Validates the host model and projects it into dhtmlx tasks, links and groups.
 * @param {readonly T[]} tasks - Host tasks to project.
 * @param {GanttConfig<T>} config - Configuration projecting the tasks.
 * @param {GanttMappingOptions} options - Projection options.
 * @return {GanttMappingResult<T>} Projected tree/flat tasks, links, lookup, groups, issues and bounds.
 * @function buildGanttMapping
 * @template T - Host task type rendered on the timeline.
 * @memberOf module:gantt/components/gantt/gantt-mapping
 */
export function buildGanttMapping<T>(
  tasks: readonly T[],
  config: GanttConfig<T>,
  options: GanttMappingOptions
): GanttMappingResult<T> {
  const taskById = new Map<string, T>();
  const order: string[] = [];

  for (const task of tasks) {
    const id = String(config.id(task) ?? '').trim();
    if (!id || taskById.has(id)) continue;
    taskById.set(id, task);
    order.push(id);
  }

  const parentOf = new Map<string, string>();
  const effectiveParent = (id: string): string | undefined => {
    const task = taskById.get(id) as T;
    const raw = config.parent?.(task);
    if (raw === null || raw === undefined) return undefined;
    const parentId = String(raw).trim();
    if (!parentId || parentId === id || !taskById.has(parentId)) {
      return undefined;
    }

    const seen = new Set<string>([id]);
    let cursor: string | undefined = parentId;
    while (cursor) {
      if (seen.has(cursor)) return undefined;
      seen.add(cursor);
      const parentTask = taskById.get(cursor);
      if (!parentTask) return undefined;
      const next = config.parent?.(parentTask);
      cursor = next === null || next === undefined ? undefined : String(next).trim() || undefined;
    }
    return parentId;
  };

  for (const id of order) {
    const parentId = effectiveParent(id);
    if (parentId) parentOf.set(id, parentId);
  }

  const dependencies = new Map<string, { id: string; type: GanttDependencyType }[]>();
  for (const id of order) {
    const task = taskById.get(id) as T;
    const normalized: { id: string; type: GanttDependencyType }[] = [];
    for (const entry of config.dependencies?.(task) ?? []) {
      const dependency = ganttDependencyType(entry);
      if (!dependency) continue;
      if (dependency.id === id || !taskById.has(dependency.id)) continue;
      if (typeof entry === 'object' && entry !== null && entry.type) {
        if (!(entry.type in LINK_TYPES)) continue;
      }
      normalized.push(dependency);
    }
    dependencies.set(id, normalized);
  }

  const visiting = new Set<string>();
  const visited = new Set<string>();
  const allowedDependencies = new Map<string, { id: string; type: GanttDependencyType }[]>();

  const collectDependencies = (id: string): void => {
    if (visited.has(id)) return;
    visiting.add(id);
    const allowed: { id: string; type: GanttDependencyType }[] = [];
    for (const dependency of dependencies.get(id) ?? []) {
      if (visiting.has(dependency.id)) continue;
      if (!visited.has(dependency.id)) collectDependencies(dependency.id);
      allowed.push(dependency);
    }
    visiting.delete(id);
    visited.add(id);
    allowedDependencies.set(id, allowed);
  };

  for (const id of order) {
    if (!visited.has(id)) collectDependencies(id);
  }

  const groupKeys: string[] = [];
  const groupCounts = new Map<string, number>();
  const groupOf = new Map<string, string>();
  for (const id of order) {
    const raw = config.group?.(taskById.get(id) as T);
    const key = raw === null || raw === undefined ? '' : String(raw).trim();
    if (!key) continue;
    if (!groupCounts.has(key)) groupKeys.push(key);
    groupCounts.set(key, (groupCounts.get(key) ?? 0) + 1);
    groupOf.set(id, key);
  }
  let groups: GanttGroup[] = [];
  if (groupKeys.length > 0) {
    const ungrouped = order.filter((id) => !groupOf.has(id));
    if (ungrouped.length > 0) {
      groupKeys.push(GANTT_UNGROUPED_GROUP_ID);
      groupCounts.set(GANTT_UNGROUPED_GROUP_ID, ungrouped.length);
      for (const id of ungrouped) groupOf.set(id, GANTT_UNGROUPED_GROUP_ID);
    }
    groups = groupKeys.map((id) => ({
      id,
      title: id === GANTT_UNGROUPED_GROUP_ID ? '' : id,
      expanded: true,
    }));
  }

  const childCount = new Map<string, number>();
  for (const parentId of parentOf.values()) {
    childCount.set(parentId, (childCount.get(parentId) ?? 0) + 1);
  }

  const mappedById = new Map<string, GanttMappedTask<T>>();
  const dataById = new Map<string, GanttDataTask>();
  const issues: GanttModelIssue[] = [];
  let minStart: Date | null = null;
  let maxEnd: Date | null = null;

  for (const id of order) {
    const task = taskById.get(id) as T;
    const title = String(config.title(task) ?? id);
    const milestone = Boolean(config.milestone?.(task));
    let start = normalizeGanttDate(config.start(task));
    let end = normalizeGanttDate(config.end(task));

    if (!start || !end) {
      issues.push({
        code: 'invalid-date',
        taskId: id,
        detail: `Task "${id}" has an unreadable start or end date.`,
      });
      start = null;
      end = null;
    } else if (end.getTime() < start.getTime()) {
      issues.push({
        code: 'invalid-date',
        taskId: id,
        detail: `Task "${id}" ends before it starts.`,
      });
      start = null;
      end = null;
    } else if (milestone) {
      end = start;
    }

    if (start && end) {
      if (!minStart || start.getTime() < minStart.getTime()) minStart = start;
      if (!maxEnd || end.getTime() > maxEnd.getTime()) maxEnd = end;
    }

    const rawProgress = config.progress?.(task);
    const progress = isProgress(rawProgress) ? rawProgress : null;
    if (rawProgress !== null && rawProgress !== undefined && progress === null) {
      issues.push({
        code: 'invalid-progress',
        taskId: id,
        detail: `Task "${id}" progress must be between 0 and 1.`,
      });
    }

    const color = config.color?.(task);
    const tooltip = config.tooltip?.(task);
    const editable = options.draggable && (config.editable?.(task) ?? true);
    const parentId = groups.length === 0 ? parentOf.get(id) ?? null : null;
    const hasChildren = (childCount.get(id) ?? 0) > 0;
    const groupId = groupOf.get(id) ?? null;
    const type = milestone ? 'milestone' : 'task';

    const data: GanttDataTask = {
      id,
      text: title,
      type,
      open: true,
      editable,
      readonly: !editable,
      ...(parentId ? { parent: parentId } : {}),
      ...(groupId ? { group_id: groupId } : {}),
      ...(progress !== null ? { progress } : {}),
      ...(color ? { color } : {}),
      ...(start && end
        ? milestone
          ? { start_date: start, end_date: start, duration: 0 }
          : { start_date: start, end_date: end }
        : { hide_bar: true }),
      children: [],
    };

    dataById.set(id, data);
    mappedById.set(id, {
      data,
      task,
      taskId: id,
      title,
      milestone,
      start,
      end,
      progress,
      editable,
      tooltip: tooltip === null || tooltip === undefined ? null : String(tooltip),
      parentId,
      hasChildren,
      groupId,
    });
  }

  const links: GanttDataLink[] = [];
  for (const id of order) {
    const successor = mappedById.get(id);
    if (!successor) continue;
    if (!successor.start || !successor.end) continue;
    let index = 0;
    for (const dependency of allowedDependencies.get(id) ?? []) {
      const predecessor = mappedById.get(dependency.id);
      if (!predecessor || !predecessor.start || !predecessor.end) continue;
      links.push({
        id: `${dependency.id}->${id}#${index}`,
        source: dependency.id,
        target: id,
        type: dependency.type,
      });
      index += 1;
    }
  }

  const items: GanttDataTask[] = [];
  if (groups.length > 0) {
    for (const id of order) {
      const data = dataById.get(id) as GanttDataTask;
      data.children = [];
      items.push(data);
    }
  } else {
    for (const id of order) {
      const data = dataById.get(id) as GanttDataTask;
      const parentId = parentOf.get(id);
      const parent = parentId ? dataById.get(parentId) : undefined;
      if (parent) {
        parent.children = [...(parent.children ?? []), data];
      } else {
        items.push(data);
      }
    }
    for (const data of dataById.values()) {
      data.children = data.children ?? [];
    }
  }

  const timelineStart = minStart ? addGanttDays(startOfGanttDay(minStart), -1) : null;
  const timelineEnd = maxEnd ? addGanttDays(startOfGanttDay(maxEnd), 1) : null;

  return {
    items,
    tasks: order.map((id) => dataById.get(id) as GanttDataTask),
    links,
    byId: mappedById,
    groups,
    groupCounts,
    dependencies: allowedDependencies,
    issues,
    taskCount: order.length,
    hasValidTasks: Boolean(minStart && maxEnd),
    timelineStart,
    timelineEnd,
  };
}
