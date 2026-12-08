// AI-assisted tools generated or optimized code for scheduling Active Discovery on every device in a group; human developers reviewed, tested, and validated it for security and reproducibility.

/**
 * schedule_group_discovery: collect the devices of a group (and, optionally, its subgroups), then ask
 * LogicMonitor to run Active Discovery on each. A failure on one device does not stop the rest; failures are
 * grouped by reason. A run that would take longer than the time budget stops cleanly and says where to resume,
 * so one MCP call never outlives its client's timeout.
 */

export const DEFAULT_MAX_DEVICES = 500;
export const HARD_MAX_DEVICES = 2000;
export const DEFAULT_CONCURRENCY = 5;
export const DEFAULT_TIME_BUDGET_MS = 45_000;
/** Subgroup walk safety cap. */
const MAX_GROUPS = 2000;
/** Device ids listed per failure reason. */
const MAX_IDS_PER_REASON = 50;

export interface GroupDiscoveryClient {
  getDeviceGroup(groupId: number, params?: { fields?: string }): Promise<any>;
  listDeviceGroupSubgroups(groupId: number, params?: Record<string, any>): Promise<any>;
  listDeviceGroupDevices(groupId: number, params?: Record<string, any>): Promise<any>;
  scheduleDeviceDiscovery(deviceId: number): Promise<any>;
}

export interface GroupDiscoveryOptions {
  groupId: number;
  includeSubgroups: boolean;
  dryRun: boolean;
  maxDevices: number;
  startAfterId?: number;
  concurrency?: number;
  timeBudgetMs?: number;
  now?: () => number;
}

export interface FailureGroup {
  reason: string;
  count: number;
  deviceIds: number[];
}

const message = (error: unknown) => (error instanceof Error ? error.message : String(error));

/** Every device id under the group (de-duplicated, ascending) and the number of groups walked. */
export async function collectGroupDevices(
  client: GroupDiscoveryClient,
  groupId: number,
  includeSubgroups: boolean,
): Promise<{ deviceIds: number[]; groupsWalked: number }> {
  const seenGroups = new Set<number>([groupId]);
  const queue = [groupId];
  const ids = new Set<number>();
  for (let i = 0; i < queue.length; i++) {
    const current = queue[i];
    const devices = await client.listDeviceGroupDevices(current, { fields: 'id', autoPaginate: true });
    for (const d of devices?.items ?? []) if (typeof d?.id === 'number') ids.add(d.id);
    if (!includeSubgroups) continue;
    const subs = await client.listDeviceGroupSubgroups(current, { fields: 'id', autoPaginate: true });
    for (const g of subs?.items ?? []) {
      if (typeof g?.id !== 'number' || seenGroups.has(g.id)) continue;
      if (seenGroups.size >= MAX_GROUPS) throw new Error(`The subgroup walk passed ${MAX_GROUPS} groups; use a smaller starting group.`);
      seenGroups.add(g.id);
      queue.push(g.id);
    }
  }
  return { deviceIds: [...ids].sort((a, b) => a - b), groupsWalked: seenGroups.size };
}

export async function scheduleGroupDiscovery(client: GroupDiscoveryClient, opts: GroupDiscoveryOptions): Promise<Record<string, any>> {
  const now = opts.now ?? Date.now;
  const started = now();
  const budget = opts.timeBudgetMs ?? DEFAULT_TIME_BUDGET_MS;
  const concurrency = Math.max(1, opts.concurrency ?? DEFAULT_CONCURRENCY);

  const group = await client.getDeviceGroup(opts.groupId, { fields: 'id,name,fullPath' });
  const { deviceIds, groupsWalked } = await collectGroupDevices(client, opts.groupId, opts.includeSubgroups);
  const total = deviceIds.length;
  const base = {
    groupId: opts.groupId,
    groupName: group?.fullPath || group?.name,
    includeSubgroups: opts.includeSubgroups,
    groupsWalked,
    totalDevices: total,
  };

  if (total > opts.maxDevices) {
    throw new Error(
      `Group ${opts.groupId}${base.groupName ? ` (${base.groupName})` : ''} has ${total} devices${opts.includeSubgroups ? ' including subgroups' : ''}, more than maxDevices (${opts.maxDevices}); nothing was scheduled. ` +
      `Pick a smaller group, or raise maxDevices (at most ${HARD_MAX_DEVICES}) once you are sure.`,
    );
  }

  const todo = opts.startAfterId === undefined ? deviceIds : deviceIds.filter(id => id > (opts.startAfterId as number));
  if (opts.dryRun) {
    return { ...base, dryRun: true, wouldSchedule: todo.length, deviceIds: todo };
  }

  const scheduled: number[] = [];
  const failures = new Map<string, FailureGroup>();
  let next = 0;
  let stopped = false;
  let lastDone = opts.startAfterId;
  const done = new Set<number>();

  const worker = async () => {
    while (!stopped) {
      if (now() - started >= budget) { stopped = true; return; }
      const index = next++;
      if (index >= todo.length) return;
      const id = todo[index];
      try {
        await client.scheduleDeviceDiscovery(id);
        scheduled.push(id);
      } catch (error) {
        const reason = message(error);
        const entry = failures.get(reason) ?? { reason, count: 0, deviceIds: [] };
        entry.count++;
        if (entry.deviceIds.length < MAX_IDS_PER_REASON) entry.deviceIds.push(id);
        failures.set(reason, entry);
      }
      done.add(index);
    }
  };
  await Promise.all(Array.from({ length: Math.min(concurrency, todo.length) }, worker));

  // everything before the first device not attempted was attempted (workers claim indexes in order)
  let attempted = 0;
  while (done.has(attempted)) attempted++;
  if (attempted > 0) lastDone = todo[attempted - 1];
  const complete = attempted >= todo.length;
  const failed = [...failures.values()].reduce((n, f) => n + f.count, 0);

  return {
    ...base,
    dryRun: false,
    scheduled: scheduled.length,
    failed,
    notAttempted: todo.length - attempted,
    complete,
    ...(complete ? {} : {
      nextStartAfterId: lastDone,
      resume: `The ${Math.round(budget / 1000)} s time budget ran out. Call again with startAfterId: ${lastDone} to schedule the rest.`,
    }),
    scheduledDeviceIds: scheduled.sort((a, b) => a - b),
    failures: [...failures.values()],
    hint: 'Discovery runs asynchronously on the collectors and nothing reports when it finishes. Check a device with list_resource_instances, or read lm://knowledge/active-discovery-status.',
  };
}
