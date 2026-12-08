// AI-assisted tools generated or optimized code for testing group-wide Active Discovery scheduling; human developers reviewed, tested, and validated it for security and reproducibility.

import { scheduleGroupDiscovery, collectGroupDevices, GroupDiscoveryClient } from './group-discovery.js';

function makeClient(devices: Record<number, number[]>, subgroups: Record<number, number[]> = {}, failing: Record<number, string> = {}) {
  const calls: number[] = [];
  const client: GroupDiscoveryClient = {
    getDeviceGroup: async (id) => ({ id, name: `g${id}`, fullPath: `All/g${id}` }),
    listDeviceGroupDevices: async (id) => ({ items: (devices[id] ?? []).map(d => ({ id: d })) }),
    listDeviceGroupSubgroups: async (id) => ({ items: (subgroups[id] ?? []).map(g => ({ id: g })) }),
    scheduleDeviceDiscovery: async (id) => {
      calls.push(id);
      if (failing[id]) throw new Error(failing[id]);
      return {};
    },
  };
  return { client, calls };
}

const opts = { groupId: 1, includeSubgroups: false, dryRun: false, maxDevices: 500 };

describe('collectGroupDevices', () => {
  it('de-duplicates devices that sit in several groups and walks nested subgroups once', async () => {
    const { client } = makeClient({ 1: [5, 3], 2: [3, 4], 3: [9] }, { 1: [2, 3], 2: [3, 1], 3: [] });
    expect(await collectGroupDevices(client, 1, true)).toEqual({ deviceIds: [3, 4, 5, 9], groupsWalked: 3 });
  });

  it('ignores subgroups unless asked', async () => {
    const { client } = makeClient({ 1: [5], 2: [6] }, { 1: [2] });
    expect(await collectGroupDevices(client, 1, false)).toEqual({ deviceIds: [5], groupsWalked: 1 });
  });
});

describe('scheduleGroupDiscovery', () => {
  it('schedules every device', async () => {
    const { client, calls } = makeClient({ 1: [3, 1, 2] });
    const result = await scheduleGroupDiscovery(client, opts);
    expect(result).toMatchObject({ scheduled: 3, failed: 0, notAttempted: 0, complete: true, scheduledDeviceIds: [1, 2, 3], groupName: 'All/g1' });
    expect(calls.sort()).toEqual([1, 2, 3]);
  });

  it('keeps going after a failure and groups failures by reason', async () => {
    const { client } = makeClient({ 1: [1, 2, 3, 4] }, {}, { 2: 'collector down', 3: 'collector down', 4: 'not found' });
    const result: any = await scheduleGroupDiscovery(client, opts);
    expect(result.scheduled).toBe(1);
    expect(result.failed).toBe(3);
    expect(result.complete).toBe(true);
    expect(result.failures).toEqual(expect.arrayContaining([
      { reason: 'collector down', count: 2, deviceIds: [2, 3] },
      { reason: 'not found', count: 1, deviceIds: [4] },
    ]));
  });

  it('dryRun lists the devices and schedules nothing', async () => {
    const { client, calls } = makeClient({ 1: [1, 2] });
    expect(await scheduleGroupDiscovery(client, { ...opts, dryRun: true })).toMatchObject({ dryRun: true, wouldSchedule: 2, deviceIds: [1, 2] });
    expect(calls).toEqual([]);
  });

  it('refuses a group over maxDevices with the count, scheduling nothing', async () => {
    const { client, calls } = makeClient({ 1: [1, 2, 3] });
    await expect(scheduleGroupDiscovery(client, { ...opts, maxDevices: 2 })).rejects.toThrow(/has 3 devices.*maxDevices \(2\).*nothing was scheduled/);
    expect(calls).toEqual([]);
  });

  it('stops at the time budget and resumes after the last device done', async () => {
    const { client, calls } = makeClient({ 1: [1, 2, 3, 4, 5, 6] });
    let t = 0;
    const slow: GroupDiscoveryClient = { ...client, scheduleDeviceDiscovery: async (id) => { t += 10; return client.scheduleDeviceDiscovery(id); } };
    const first: any = await scheduleGroupDiscovery(slow, { ...opts, concurrency: 1, timeBudgetMs: 30, now: () => t });
    expect(first).toMatchObject({ scheduled: 3, notAttempted: 3, complete: false, nextStartAfterId: 3 });
    expect(first.resume).toContain('startAfterId: 3');
    const second: any = await scheduleGroupDiscovery(client, { ...opts, startAfterId: first.nextStartAfterId });
    expect(second).toMatchObject({ scheduled: 3, complete: true, scheduledDeviceIds: [4, 5, 6] });
  });

  it('handles an empty group', async () => {
    const { client } = makeClient({ 1: [] });
    expect(await scheduleGroupDiscovery(client, opts)).toMatchObject({ scheduled: 0, totalDevices: 0, complete: true });
  });
});
