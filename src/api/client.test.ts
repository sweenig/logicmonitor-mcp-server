/**
 * Tests for LogicMonitor API Client
 */

import { describe, it, expect, jest, afterEach, beforeEach } from '@jest/globals';
import { escapeFilterValue, LogicMonitorClient } from './client.js';
import { rateLimiter } from '../utils/core/rate-limiter.js';

describe('LogicMonitor Client Utils', () => {
  describe('escapeFilterValue', () => {
    it('should escape parentheses', () => {
      expect(escapeFilterValue('test (value)')).toBe('test \\(value\\)');
      expect(escapeFilterValue('(test)')).toBe('\\(test\\)');
    });

    it('should escape colons', () => {
      expect(escapeFilterValue('test:value')).toBe('test\\:value');
    });

    it('should escape commas', () => {
      expect(escapeFilterValue('test,value')).toBe('test\\,value');
    });

    it('should escape tildes', () => {
      expect(escapeFilterValue('test~value')).toBe('test\\~value');
    });

    it('should escape quotes', () => {
      expect(escapeFilterValue('test"value')).toBe('test\\"value');
    });

    it('should escape backslashes', () => {
      expect(escapeFilterValue('test\\value')).toBe('test\\\\value');
    });

    it('should NOT escape asterisks (wildcards)', () => {
      expect(escapeFilterValue('*test*')).toBe('*test*');
      expect(escapeFilterValue('test*value')).toBe('test*value');
    });

    it('should handle multiple special characters', () => {
      expect(escapeFilterValue('test:value,name~"data"')).toBe('test\\:value\\,name\\~\\"data\\"');
    });

    it('should handle empty string', () => {
      expect(escapeFilterValue('')).toBe('');
    });

    it('should handle strings with no special characters', () => {
      expect(escapeFilterValue('testvalue')).toBe('testvalue');
    });
  });

  describe('unset ID guard', () => {
    const originalFetch = global.fetch;
    afterEach(() => { global.fetch = originalFetch; });

    it('throws without sending a request when a path ID is undefined', async () => {
      global.fetch = jest.fn() as unknown as typeof fetch;
      const client = new LogicMonitorClient({ company: 'test', bearerToken: 'token' });

      await expect(client.updateDataSource(undefined as unknown as number, {})).rejects.toThrow(/unset ID/);
      await expect(client.getDataSource(NaN)).rejects.toThrow(/unset ID/);
      expect(global.fetch).not.toHaveBeenCalled();
    });
  });

  describe('collector download token', () => {
    const originalFetch = global.fetch;
    afterEach(() => { global.fetch = originalFetch; });

    it('asks for the token with a cache-busting unix timestamp in _', async () => {
      const fetchMock = jest.fn(async (..._args: any[]) => new Response(JSON.stringify({ token: 'FAKE0TOKEN' }), { status: 200, headers: { 'Content-Type': 'application/json' } }));
      global.fetch = fetchMock as unknown as typeof fetch;
      const client = new LogicMonitorClient({ company: 'test', bearerToken: 'token' });
      const before = Math.floor(Date.now() / 1000);

      const result = await client.getCollectorDownloadToken(129);

      const url = new URL(String(fetchMock.mock.calls[0][0]));
      expect(url.pathname).toBe('/santaba/rest/setting/collector/collectors/129/downloadToken');
      expect(Number(url.searchParams.get('_'))).toBeGreaterThanOrEqual(before);
      expect(Number(url.searchParams.get('_'))).toBeLessThanOrEqual(Math.floor(Date.now() / 1000));
      expect((fetchMock.mock.calls[0][1] as any).method).toBe('GET');
      expect(result.token).toBe('FAKE0TOKEN');
      expect(client.getRestBaseUrl()).toBe('https://test.logicmonitor.com/santaba/rest');
    });
  });

  describe('a response body that is not valid JSON', () => {
    const originalFetch = global.fetch;
    afterEach(() => { global.fetch = originalFetch; });

    const cutOff = '{\n  "id": 5,\n  "content": "AAAAAAAA';
    const setup = (logger?: any) => {
      global.fetch = jest.fn(async (..._args: any[]) => new Response(cutOff, { status: 200, headers: { 'Content-Type': 'application/json' } })) as unknown as typeof fetch;
      return new LogicMonitorClient({ company: 'test', bearerToken: 'token', logger });
    };

    it('tells the caller a write was probably saved and to read it back', async () => {
      const client = setup();
      await expect(client.updateWidget(5, { content: 'x' })).rejects.toThrow(/PATCH \/dashboard\/widgets\/5 \(HTTP 200\).*not valid JSON.*probably saved.*read the object back/s);
    });

    it('does not claim a read was saved, and logs what arrived', async () => {
      const logger = jest.fn();
      const client = setup(logger);
      const err: Error = await client.getWidget(5).catch((e: Error) => e);
      expect(err.message).toMatch(/not valid JSON/);
      expect(err.message).not.toMatch(/probably saved/);
      const entry = logger.mock.calls.find((c: any[]) => c[1] === 'LM API response is not valid JSON') as any[];
      expect(entry[2]).toMatchObject({ bodyChars: cutOff.length, bodyEnd: cutOff, status: 200 });
    });
  });

  describe('datasource useWildValueAsUUID', () => {
    const originalFetch = global.fetch;
    afterEach(() => { global.fetch = originalFetch; });

    const setup = () => {
      const fetchMock = jest.fn(async (..._args: any[]) => new Response(JSON.stringify({ id: 5 }), { status: 200, headers: { 'Content-Type': 'application/json' } }));
      global.fetch = fetchMock as unknown as typeof fetch;
      return { fetchMock, client: new LogicMonitorClient({ company: 'test', bearerToken: 'token' }) };
    };

    it('creates with forceUniqueIdentifier=true when useWildValueAsUUID is true', async () => {
      const { fetchMock, client } = setup();
      await client.createDataSource({ name: 'x', useWildValueAsUUID: true });
      expect(String(fetchMock.mock.calls[0][0])).toContain('/setting/datasources?forceUniqueIdentifier=true');
    });

    it('turns useWildValueAsUUID on with a PUT of the current definition, since PATCH ignores the parameter', async () => {
      const { fetchMock, client } = setup();
      await client.updateDataSource(5, { useWildValueAsUUID: true, description: 'd' });
      expect((fetchMock.mock.calls[0][1] as any).method).toBe('GET');
      const [url, init] = fetchMock.mock.calls[1] as [string, any];
      expect(String(url)).toContain('/setting/datasources/5?forceUniqueIdentifier=true');
      expect(init.method).toBe('PUT');
      expect(JSON.parse(init.body)).toEqual({ id: 5, useWildValueAsUUID: true, description: 'd' });
    });

    it('sends the confirmation key as a query parameter, not in the body', async () => {
      const { fetchMock, client } = setup();
      await client.updateDataSource(5, { useWildValueAsUUID: false, forceRestrictedChangeKey: 'abc123' });
      const url = String(fetchMock.mock.calls[0][0]);
      expect(url).toContain('forceUniqueIdentifier=true');
      expect(url).toContain('forceRestrictedChangeKey=abc123');
      expect(JSON.parse((fetchMock.mock.calls[0][1] as any).body)).toEqual({ useWildValueAsUUID: false });
    });

    it('sends no query parameter otherwise', async () => {
      const { fetchMock, client } = setup();
      await client.updateDataSource(5, { useWildValueAsUUID: false });
      await client.updateDataSource(5, { description: 'd' });
      expect(String(fetchMock.mock.calls[0][0])).not.toContain('forceUniqueIdentifier');
      expect(String(fetchMock.mock.calls[1][0])).not.toContain('forceUniqueIdentifier');
    });
  });

  describe('datasource graph paths', () => {
    const originalFetch = global.fetch;
    afterEach(() => { global.fetch = originalFetch; });

    it('requests ographs and graphs under the datasource', async () => {
      const fetchMock = jest.fn(async () => new Response(JSON.stringify({ data: { total: 0, items: [] } }), { status: 200 }));
      global.fetch = fetchMock as unknown as typeof fetch;
      const client = new LogicMonitorClient({ company: 'test', bearerToken: 'token' });

      await client.listDataSourceOverviewGraphs(5);
      await client.getDataSourceOverviewGraph(5, 6);
      await client.listDataSourceGraphs(5);
      await client.getDataSourceGraph(5, 7);

      const urls = (fetchMock.mock.calls as unknown as [string][]).map(c => new URL(String(c[0])).pathname);
      expect(urls).toEqual([
        '/santaba/rest/setting/datasources/5/ographs',
        '/santaba/rest/setting/datasources/5/ographs/6',
        '/santaba/rest/setting/datasources/5/graphs',
        '/santaba/rest/setting/datasources/5/graphs/7',
      ]);
    });
  });

  describe('datasource graph write paths', () => {
    const originalFetch = global.fetch;
    afterEach(() => { global.fetch = originalFetch; });

    it('uses POST, PATCH and DELETE on graphs and ographs', async () => {
      const fetchMock = jest.fn(async () => new Response(JSON.stringify({}), { status: 200 }));
      global.fetch = fetchMock as unknown as typeof fetch;
      const client = new LogicMonitorClient({ company: 'test', bearerToken: 'token' });

      await client.createDataSourceGraph(5, { name: 'g' });
      await client.updateDataSourceGraph(5, 7, { title: 't' });
      await client.deleteDataSourceGraph(5, 7);
      await client.createDataSourceOverviewGraph(5, { name: 'o' });
      await client.updateDataSourceOverviewGraph(5, 6, { title: 't' });
      await client.deleteDataSourceOverviewGraph(5, 6);

      const calls = (fetchMock.mock.calls as unknown as [string, { method: string }][])
        .map(([url, init]) => `${init.method} ${new URL(String(url)).pathname.replace('/santaba/rest', '')}`);
      expect(calls).toEqual([
        'POST /setting/datasources/5/graphs',
        'PATCH /setting/datasources/5/graphs/7',
        'DELETE /setting/datasources/5/graphs/7',
        'POST /setting/datasources/5/ographs',
        'PATCH /setting/datasources/5/ographs/6',
        'DELETE /setting/datasources/5/ographs/6',
      ]);
    });
  });

  describe('rate limit retry', () => {
    const originalFetch = global.fetch;

    beforeEach(() => {
      rateLimiter.clear();
    });

    afterEach(() => {
      global.fetch = originalFetch;
      jest.restoreAllMocks();
    });

    it('retries a 429 using the window from the rate limit headers and succeeds', async () => {
      let callCount = 0;
      global.fetch = jest.fn(async () => {
        callCount++;
        if (callCount === 1) {
          return {
            ok: false,
            status: 429,
            headers: new Headers({
              'x-rate-limit-limit': '100',
              'x-rate-limit-remaining': '0',
              'x-rate-limit-window': '1',
            }),
            text: async function (this: any) { return JSON.stringify(await this.json()); }, json: async () => ({ errorMessage: 'Too many requests from this IP, please try again later.' }),
          } as unknown as Response;
        }
        return {
          ok: true,
          status: 200,
          headers: new Headers(),
          text: async function (this: any) { return JSON.stringify(await this.json()); }, json: async () => ({ id: 1, description: 'test-collector' }),
        } as unknown as Response;
      }) as unknown as typeof fetch;

      const client = new LogicMonitorClient({ company: 'test', bearerToken: 'token' });
      const result = await client.getCollector(1);

      expect(callCount).toBe(2);
      expect(result).toEqual({ id: 1, description: 'test-collector' });
    }, 10000);

    it('returns CSV bodies wrapped in an object instead of failing JSON parsing', async () => {
      global.fetch = jest.fn(async () => ({
        ok: true,
        status: 200,
        headers: new Headers({ 'content-type': 'application/octet-stream' }),
        json: async () => { throw new Error('not json'); },
        text: async () => 'Timestamp,uptime\n1791763179,100\n',
      } as unknown as Response)) as unknown as typeof fetch;

      const client = new LogicMonitorClient({ company: 'test', bearerToken: 'token' });
      const result = await client.getDeviceDataSourceInstanceData(1, 2, 3, { format: 'csv' });

      expect(result).toEqual({ format: 'csv', data: 'Timestamp,uptime\n1791763179,100\n' });
    });

    it('follows nextPageParams when autoPaginate is set and respects maxPages', async () => {
      const urls: string[] = [];
      global.fetch = jest.fn(async (url: any) => {
        urls.push(String(url));
        const u = new URL(String(url));
        const end = Number(u.searchParams.get('end') ?? 300);
        const page = end >= 300 ? 1 : end >= 100 ? 2 : 3;
        const body = page === 1
          ? { dataPoints: ['a'], values: [[3]], time: [3000], nextPageParams: 'start=0&end=199' }
          : page === 2
            ? { dataPoints: ['a'], values: [[2]], time: [2000], nextPageParams: 'start=0&end=99' }
            : { dataPoints: ['a'], values: [[1]], time: [1000], nextPageParams: '' };
        return { ok: true, status: 200, headers: new Headers(), text: async function (this: any) { return JSON.stringify(await this.json()); }, json: async () => body } as unknown as Response;
      }) as unknown as typeof fetch;

      const client = new LogicMonitorClient({ company: 'test', bearerToken: 'token' });

      const all: any = await client.getDeviceDataSourceInstanceData(1, 2, 3, { start: 0, end: 300, autoPaginate: true });
      expect(all.values).toEqual([[3], [2], [1]]);
      expect(all.truncated).toBeUndefined();

      urls.length = 0;
      const capped: any = await client.getDeviceDataSourceInstanceData(1, 2, 3, { start: 0, end: 300, autoPaginate: true, maxPages: 2 });
      expect(capped.values).toEqual([[3], [2]]);
      expect(capped.truncated).toBe(true);
      expect(urls).toHaveLength(2);
    });

    it('marks single-page instance data as truncated when more exists', async () => {
      global.fetch = jest.fn(async () => ({
        ok: true,
        status: 200,
        headers: new Headers(),
        text: async function (this: any) { return JSON.stringify(await this.json()); }, json: async () => ({ dataPoints: ['a'], values: [[1]], time: [1000], nextPageParams: 'start=0&end=50' }),
      } as unknown as Response)) as unknown as typeof fetch;

      const client = new LogicMonitorClient({ company: 'test', bearerToken: 'token' });
      const result: any = await client.getDeviceDataSourceInstanceData(1, 2, 3, {});
      expect(result.truncated).toBe(true);
      expect(result.truncationNote).toContain('end=50');
    });

    // LogicMonitor ignores an `end` without a `start` and caps a `start` without an `end` at start+1h,
    // so the client completes the pair before sending.
    async function instanceDataQuery(params: { start?: number; end?: number }) {
      let requested = '';
      global.fetch = jest.fn(async (url: any) => {
        requested = String(url);
        return {
          ok: true,
          status: 200,
          headers: new Headers(),
          text: async function (this: any) { return JSON.stringify(await this.json()); }, json: async () => ({ dataPoints: ['a'], values: [[1]], time: [1000], nextPageParams: '' }),
        } as unknown as Response;
      }) as unknown as typeof fetch;
      const client = new LogicMonitorClient({ company: 'test', bearerToken: 'token' });
      await client.getDeviceDataSourceInstanceData(1, 2, 3, params);
      return new URL(requested).searchParams;
    }

    describe('instance data time range', () => {
      const NOW_MS = 1_800_000_000_000;

      beforeEach(() => {
        jest.spyOn(Date, 'now').mockReturnValue(NOW_MS);
      });

      afterEach(() => {
        jest.restoreAllMocks();
      });

      it('defaults end to now when only start is given', async () => {
        const query = await instanceDataQuery({ start: 1_799_990_000 });
        expect(query.get('start')).toBe('1799990000');
        expect(query.get('end')).toBe('1800000000');
      });

      it('defaults start to one hour before end when only end is given', async () => {
        const query = await instanceDataQuery({ end: 1_799_990_000 });
        expect(query.get('start')).toBe('1799986400');
        expect(query.get('end')).toBe('1799990000');
      });

      it('leaves a complete start and end untouched', async () => {
        const query = await instanceDataQuery({ start: 1_799_900_000, end: 1_799_990_000 });
        expect(query.get('start')).toBe('1799900000');
        expect(query.get('end')).toBe('1799990000');
      });

      it('sends no range when neither start nor end is given', async () => {
        const query = await instanceDataQuery({});
        expect(query.has('start')).toBe(false);
        expect(query.has('end')).toBe(false);
      });
    });

    describe('widget data time range', () => {
      const NOW_MS = 1_800_000_000_000;

      async function widgetDataQuery(params: { start?: number; end?: number }) {
        let requested = '';
        global.fetch = jest.fn(async (url: any) => {
          requested = String(url);
          return { ok: true, status: 200, headers: new Headers(), text: async function (this: any) { return JSON.stringify(await this.json()); }, json: async () => ({ dataPoints: [] }) } as unknown as Response;
        }) as unknown as typeof fetch;
        const client = new LogicMonitorClient({ company: 'test', bearerToken: 'token' });
        await client.getWidgetData(7, params);
        return new URL(requested).searchParams;
      }

      beforeEach(() => {
        jest.spyOn(Date, 'now').mockReturnValue(NOW_MS);
      });

      afterEach(() => {
        jest.restoreAllMocks();
      });

      it('defaults end to now when only start is given', async () => {
        const query = await widgetDataQuery({ start: 1_799_990_000 });
        expect(query.get('start')).toBe('1799990000');
        expect(query.get('end')).toBe('1800000000');
      });

      it('rejects an end without a start instead of sending it', async () => {
        const fetchSpy = jest.fn();
        global.fetch = fetchSpy as unknown as typeof fetch;
        const client = new LogicMonitorClient({ company: 'test', bearerToken: 'token' });
        await expect(client.getWidgetData(7, { end: 1_799_990_000 })).rejects.toThrow(/end needs a start/);
        expect(fetchSpy).not.toHaveBeenCalled();
      });

      it('leaves a complete start and end untouched', async () => {
        const query = await widgetDataQuery({ start: 1_799_900_000, end: 1_799_990_000 });
        expect(query.get('start')).toBe('1799900000');
        expect(query.get('end')).toBe('1799990000');
      });

      it('sends no range when neither is given and keeps format', async () => {
        const query = await widgetDataQuery({ format: 'csv' } as any);
        expect(query.has('start')).toBe(false);
        expect(query.has('end')).toBe(false);
        expect(query.get('format')).toBe('csv');
      });
    });

    it('returns a summary when summarize is set', async () => {
      global.fetch = jest.fn(async () => ({
        ok: true,
        status: 200,
        headers: new Headers(),
        text: async function (this: any) { return JSON.stringify(await this.json()); }, json: async () => ({ dataPoints: ['a'], values: [[2], [1]], time: [2000, 1000], nextPageParams: '' }),
      } as unknown as Response)) as unknown as typeof fetch;

      const client = new LogicMonitorClient({ company: 'test', bearerToken: 'token' });
      const result: any = await client.getDeviceDataSourceInstanceData(1, 2, 3, { summarize: true });
      expect(result.datapoints.a).toMatchObject({ min: 1, max: 2, first: 1, last: 2 });
      expect(result.values).toBeUndefined();
    });

    it('does not retry non-rate-limit errors', async () => {
      let callCount = 0;
      global.fetch = jest.fn(async () => {
        callCount++;
        return {
          ok: false,
          status: 404,
          headers: new Headers(),
          text: async function (this: any) { return JSON.stringify(await this.json()); }, json: async () => ({ errorMessage: 'Collector not found' }),
        } as unknown as Response;
      }) as unknown as typeof fetch;

      const client = new LogicMonitorClient({ company: 'test', bearerToken: 'token' });

      await expect(client.getCollector(1)).rejects.toThrow();
      expect(callCount).toBe(1);
    });
  });
});

describe('property upsert', () => {
  const originalFetch = global.fetch;
  afterEach(() => { global.fetch = originalFetch; });

  const reply = (status: number, body: any) => ({
    ok: status < 400,
    status,
    headers: new Headers(),
    text: async function (this: any) { return JSON.stringify(await this.json()); }, json: async () => body,
  } as unknown as Response);

  const mockFetch = (...responses: Response[]) => {
    const calls: { method: string; url: string; body: any }[] = [];
    let i = 0;
    global.fetch = jest.fn(async (url: any, init: any) => {
      calls.push({ method: init.method, url: String(url), body: init.body ? JSON.parse(init.body) : undefined });
      return responses[i++];
    }) as unknown as typeof fetch;
    return calls;
  };

  const notFound = reply(404, { errorMessage: 'Property(name=my.prop) is not found in device<6>', errorCode: 1404 });
  const newClient = () => new LogicMonitorClient({ company: 'test', bearerToken: 'token' });

  it.each([
    ['device', 'updateDeviceProperty', '/device/devices/6/properties'],
    ['group', 'updateDeviceGroupProperty', '/device/groups/6/properties'],
  ] as const)('updates an existing %s property with a single PATCH', async (_kind, method, path) => {
    const calls = mockFetch(reply(200, { name: 'my.prop', value: 'v' }));
    const result = await newClient()[method](6, 'my.prop', 'v');

    expect(calls).toHaveLength(1);
    expect(calls[0].method).toBe('PATCH');
    expect(calls[0].url).toContain(`${path}/my.prop`);
    expect(result).toMatchObject({ name: 'my.prop', action: 'updated' });
  });

  it.each([
    ['device', 'updateDeviceProperty', '/device/devices/6/properties'],
    ['group', 'updateDeviceGroupProperty', '/device/groups/6/properties'],
  ] as const)('creates a missing %s property via POST after a property-not-found 404', async (_kind, method, path) => {
    const calls = mockFetch(notFound, reply(200, { name: 'my.prop', value: 'v' }));
    const result = await newClient()[method](6, 'my.prop', 'v');

    expect(calls.map(c => c.method)).toEqual(['PATCH', 'POST']);
    expect(calls[1].url).toContain(path);
    expect(calls[1].url).not.toContain('my.prop');
    expect(calls[1].body).toEqual({ name: 'my.prop', value: 'v' });
    expect(result).toMatchObject({ name: 'my.prop', action: 'created' });
  });

  it.each([
    ['device', 'updateDeviceProperty'],
    ['group', 'updateDeviceGroupProperty'],
  ] as const)('does not create on a 404 that is not property-not-found (%s)', async (_kind, method) => {
    const calls = mockFetch(reply(404, { errorMessage: 'Device is not found' }));
    await expect(newClient()[method](6, 'my.prop', 'v')).rejects.toMatchObject({ status: 404 });
    expect(calls).toHaveLength(1);
  });

  it.each([
    ['device', 'updateDeviceProperty'],
    ['group', 'updateDeviceGroupProperty'],
  ] as const)('does not create on a non-404 error (%s)', async (_kind, method) => {
    const calls = mockFetch(reply(403, { errorMessage: 'Forbidden' }));
    await expect(newClient()[method](6, 'my.prop', 'v')).rejects.toMatchObject({ status: 403 });
    expect(calls).toHaveLength(1);
  });

  it.each([
    ['device', 'deleteDeviceProperty', '/device/devices/6/properties/my.prop'],
    ['group', 'deleteDeviceGroupProperty', '/device/groups/6/properties/my.prop'],
  ] as const)('deletes a %s property with DELETE on the named path', async (_kind, method, path) => {
    const calls = mockFetch(reply(200, {}));
    await newClient()[method](6, 'my.prop');

    expect(calls).toHaveLength(1);
    expect(calls[0].method).toBe('DELETE');
    expect(calls[0].url).toContain(path);
  });
});

describe('fields="*" handling', () => {
  it('does not send fields=* to the API, which some endpoints take literally', async () => {
    const mockFetch = jest.fn<any>().mockResolvedValue({
      ok: true,
      status: 200,
      headers: new Headers({ 'content-type': 'application/json' }),
      text: async function (this: any) { return JSON.stringify(await this.json()); }, json: async () => ({ id: 1 }),
    });
    (global as any).fetch = mockFetch;
    const client = new LogicMonitorClient({ company: 'acme', bearerToken: 'token' });

    await client.getWebsite(1, { fields: '*' });
    expect(String(mockFetch.mock.calls[0][0])).not.toContain('fields=');

    await client.getWebsite(1, { fields: 'id,name' });
    expect(String(mockFetch.mock.calls[1][0])).toContain('fields=id%2Cname');
  });
});
