/**
 * Tests for LogicMonitor API Handlers
 */

import fsp from 'fs/promises';
import os from 'os';
import path from 'path';
import { describe, it, expect, jest, beforeEach } from '@jest/globals';
import { LogicMonitorHandlers, looksLikePermissionDenial, looksLikeValidationMessage } from './handlers.js';
import { LogicMonitorClient } from './client.js';
import { LogicMonitorApiError, UnreadableResponseError } from '../utils/core/lm-error.js';
import { MCPError } from '../utils/core/error-handler.js';

// Mock the client
jest.mock('./client.js');
jest.mock('../utils/helpers/batch-processor.js');

describe('LogicMonitorHandlers', () => {
  let handlers: LogicMonitorHandlers;
  let mockClient: jest.Mocked<LogicMonitorClient>;

  beforeEach(() => {
    jest.resetAllMocks();

    // Create mock client
    mockClient = {
      listResources: jest.fn(),
      getDevice: jest.fn(),
      createDevice: jest.fn(),
      updateDevice: jest.fn(),
      deleteDevice: jest.fn(),
      listDeviceGroups: jest.fn(),
      getDeviceGroup: jest.fn(),
      createDeviceGroup: jest.fn(),
      updateDeviceGroup: jest.fn(),
      deleteDeviceGroup: jest.fn(),
      listAlerts: jest.fn(),
      getAlert: jest.fn(),
      acknowledgeAlert: jest.fn(),
      addAlertNote: jest.fn(),
      listCollectors: jest.fn(),
      getCollector: jest.fn(),
      updateCollector: jest.fn(),
      deleteCollector: jest.fn(),
      executeDebugCommand: jest.fn(),
      getDebugCommandResult: jest.fn(),
      listDataSources: jest.fn(),
      getDataSource: jest.fn(),
      listDataSourceOverviewGraphs: jest.fn(),
      getDataSourceOverviewGraph: jest.fn(),
      listDataSourceGraphs: jest.fn(),
      getDataSourceGraph: jest.fn(),
      createDataSourceOverviewGraph: jest.fn(),
      updateDataSourceOverviewGraph: jest.fn(),
      deleteDataSourceOverviewGraph: jest.fn(),
      createDataSourceGraph: jest.fn(),
      updateDataSourceGraph: jest.fn(),
      deleteDataSourceGraph: jest.fn(),
      createDataSource: jest.fn(),
      updateDataSource: jest.fn(),
      deleteDataSource: jest.fn(),
      listDeviceDataSourceInstances: jest.fn(),
      getDeviceDataSourceInstanceData: jest.fn(),
      listDeviceConfigSourceConfigs: jest.fn(),
      getDeviceConfigSourceConfig: jest.fn(),
      listDashboards: jest.fn(),
      getDashboard: jest.fn(),
      createDashboard: jest.fn(),
      updateDashboard: jest.fn(),
      deleteDashboard: jest.fn(),
      generateDashboardLink: jest.fn(),
      listWidgets: jest.fn(),
      getWidget: jest.fn(),
      createWidget: jest.fn(),
      updateWidget: jest.fn(),
      deleteWidget: jest.fn(),
      getWidgetData: jest.fn(),
      generateResourceLink: jest.fn(),
      generateAlertLink: jest.fn(),
      generateWebsiteLink: jest.fn(),
      listDashboardGroups: jest.fn(),
      getDashboardGroup: jest.fn(),
      listReports: jest.fn(),
      getReport: jest.fn(),
      listWebsites: jest.fn(),
      getWebsite: jest.fn(),
      createWebsite: jest.fn(),
      updateWebsite: jest.fn(),
      deleteWebsite: jest.fn(),
      listWebsiteGroups: jest.fn(),
      createWebsiteGroup: jest.fn(),
      updateWebsiteGroup: jest.fn(),
      deleteWebsiteGroup: jest.fn(),
      listWebsiteGroupWebsites: jest.fn(),
      listWebsiteGroupSdts: jest.fn(),
      listWebsiteAlerts: jest.fn(),
      listWebsiteProperties: jest.fn(),
      listWebsiteSdts: jest.fn(),
      listNetscanGroups: jest.fn(),
      createNetscanGroup: jest.fn(),
      updateNetscanGroup: jest.fn(),
      deleteNetscanGroup: jest.fn(),
      getWebsiteCheckpointData: jest.fn(),
      getWebsiteGroup: jest.fn(),
      listUsers: jest.fn(),
      createRole: jest.fn(),
      updateRole: jest.fn(),
      deleteRole: jest.fn(),
      createUser: jest.fn(),
      updateUser: jest.fn(),
      deleteUser: jest.fn(),
      getUser: jest.fn(),
      listRoles: jest.fn(),
      getRole: jest.fn(),
      listApiTokens: jest.fn(),
      createApiToken: jest.fn(),
      updateApiToken: jest.fn(),
      deleteApiToken: jest.fn(),
      listSDTs: jest.fn(),
      getSDT: jest.fn(),
      createDeviceSDT: jest.fn(),
      deleteSDT: jest.fn(),
      listConfigSources: jest.fn(),
      getConfigSource: jest.fn(),
      createConfigSource: jest.fn(),
      updateConfigSource: jest.fn(),
      deleteConfigSource: jest.fn(),
      listTopologySources: jest.fn(),
      getTopologySource: jest.fn(),
      createTopologySource: jest.fn(),
      updateTopologySource: jest.fn(),
      deleteTopologySource: jest.fn(),
      createPropertySource: jest.fn(),
      updatePropertySource: jest.fn(),
      deletePropertySource: jest.fn(),
      listPropertySources: jest.fn(),
      getPropertySource: jest.fn(),
      listDeviceProperties: jest.fn(),
      updateDeviceProperty: jest.fn(),
      deleteDeviceProperty: jest.fn(),
      scheduleDeviceDiscovery: jest.fn(),
      listDeviceGroupDevices: jest.fn(),
      listDeviceGroupSubgroups: jest.fn(),
      listAuditLogs: jest.fn(),
      getAuditLog: jest.fn(),
      listIntegrationLogs: jest.fn(),
      listAccessGroups: jest.fn(),
      getAccessGroup: jest.fn(),
      createAccessGroup: jest.fn(),
      updateAccessGroup: jest.fn(),
      deleteAccessGroup: jest.fn(),
      listDeviceDataSources: jest.fn(),
      listDataSourceDevices: jest.fn(),
      getDeviceDataSource: jest.fn(),
      updateDeviceDataSource: jest.fn(),
      listEventSources: jest.fn(),
      getEventSource: jest.fn(),
      listEscalationChains: jest.fn(),
      getEscalationChain: jest.fn(),
      createEscalationChain: jest.fn(),
      updateEscalationChain: jest.fn(),
      deleteEscalationChain: jest.fn(),
      listRecipients: jest.fn(),
      getRecipient: jest.fn(),
      createRecipient: jest.fn(),
      updateRecipient: jest.fn(),
      deleteRecipient: jest.fn(),
      listRecipientGroups: jest.fn(),
      getRecipientGroup: jest.fn(),
      createRecipientGroup: jest.fn(),
      updateRecipientGroup: jest.fn(),
      deleteRecipientGroup: jest.fn(),
      listAlertRules: jest.fn(),
      getAlertRule: jest.fn(),
      createAlertRule: jest.fn(),
      updateAlertRule: jest.fn(),
      deleteAlertRule: jest.fn(),
      listOpsNotes: jest.fn(),
      getOpsNote: jest.fn(),
      createOpsNote: jest.fn(),
      updateOpsNote: jest.fn(),
      deleteOpsNote: jest.fn(),
      listReportGroups: jest.fn(),
      getReportGroup: jest.fn(),
      createReportGroup: jest.fn(),
      updateReportGroup: jest.fn(),
      deleteReportGroup: jest.fn(),
      listCollectorGroups: jest.fn(),
      getCollectorGroup: jest.fn(),
      deleteCollectorGroup: jest.fn(),
      updateCollectorGroup: jest.fn(),
      listDeviceGroupProperties: jest.fn(),
      updateDeviceGroupProperty: jest.fn(),
      deleteDeviceGroupProperty: jest.fn(),
      listDeviceGroupDataSources: jest.fn(),
      getDeviceGroupDataSourceAlertSettings: jest.fn(),
      updateDeviceGroupDataSourceAlertSettings: jest.fn(),
      listNetscans: jest.fn(),
      getNetscan: jest.fn(),
      createNetscan: jest.fn(),
      updateNetscan: jest.fn(),
      deleteNetscan: jest.fn(),
      listIntegrations: jest.fn(),
      getIntegration: jest.fn(),
      createIntegration: jest.fn(),
      updateIntegration: jest.fn(),
      deleteIntegration: jest.fn(),
      listWebsiteCheckpoints: jest.fn(),
      listCollectorVersions: jest.fn(),
      getCollectorDownloadToken: jest.fn(),
      getRestBaseUrl: jest.fn(),
      listCollectorEvents: jest.fn(),
    } as unknown as jest.Mocked<LogicMonitorClient>;

    handlers = new LogicMonitorHandlers(mockClient);
  });

  describe('Device Management', () => {
    describe('list_resources', () => {
      it('should list devices with default curated fields', async () => {
        const mockResponse = {
          items: [
            {
              id: 1,
              displayName: 'test-device',
              name: 'test',
              hostStatus: 'normal',
              alertStatus: 'none',
              extraField: 'should-be-filtered',
            },
          ],
          total: 1,
        };

        mockClient.listResources.mockResolvedValue(mockResponse);

        const result = await handlers.handleToolCall('list_resources', {
          size: 10,
          offset: 0,
        });

        expect(mockClient.listResources).toHaveBeenCalledWith({
          size: 10,
          offset: 0,
          filter: undefined,
          fields: undefined,
          autoPaginate: undefined,
        });

        expect(result.items[0]).toHaveProperty('id');
        expect(result.items[0]).toHaveProperty('displayName');
        expect(result.items[0]).toHaveProperty('hostStatus');
        expect(result.items[0]).not.toHaveProperty('extraField');
      });

      it('should list devices with custom fields when specified', async () => {
        const mockResponse = {
          items: [
            {
              id: 1,
              customField: 'custom-value',
            },
          ],
          total: 1,
        };

        mockClient.listResources.mockResolvedValue(mockResponse);

        const result = await handlers.handleToolCall('list_resources', {
          fields: 'id,customField',
        });

        expect(result).toEqual(mockResponse);
      });

      it('should cut an oversized response to the items that fit and say so', async () => {
        const big = 'x'.repeat(1000);
        const items = Array.from({ length: 200 }, (_, i) => ({ id: i, displayName: `d${i}`, customProperties: [{ name: 'p', value: big }] }));
        mockClient.listResources.mockResolvedValue({ items, total: 200 });

        const result = await handlers.handleToolCall('list_resources', {});

        expect(result.truncated).toBe(true);
        expect(result.items.length).toBeGreaterThan(0);
        expect(result.items.length).toBeLessThan(200);
        expect(JSON.stringify(result, null, 2).length).toBeLessThanOrEqual(40000 + 400);
        expect(result.truncationNote).toContain(`first ${result.items.length} of 200`);
        expect(result.truncationNote).toContain('fields=');
      });

      it('should cut an oversized response from any list tool, e.g. collectors asked for all fields', async () => {
        const config = 'c'.repeat(5000);
        const items = Array.from({ length: 100 }, (_, i) => ({ id: i, description: `c${i}`, collectorConf: config }));
        mockClient.listCollectors.mockResolvedValue({ items, total: 100 });

        const result = await handlers.handleToolCall('list_collectors', { fields: '*' });

        expect(result.truncated).toBe(true);
        expect(result.items.length).toBeLessThan(100);
        expect(result.truncationNote).toContain('of 100');
      });

      it('should replace very long values when a single item is still over the limit', async () => {
        const huge = 'c'.repeat(60000);
        mockClient.listCollectors.mockResolvedValue({
          items: [{ id: 1, description: 'c1', collectorConf: huge }, { id: 2, description: 'c2', collectorConf: huge }],
          total: 2,
        });

        const result = await handlers.handleToolCall('list_collectors', { fields: '*' });

        expect(result.items).toHaveLength(1);
        expect(result.items[0].description).toBe('c1');
        expect(result.items[0].collectorConf).toBe('[60000 characters omitted from the list view]');
        expect(result.truncationNote).toContain('collectorConf');
        expect(JSON.stringify(result, null, 2).length).toBeLessThan(40000);
      });

      it('should remove excludeFields from each item and not pass them to the client', async () => {
        mockClient.listCollectors.mockResolvedValue({
          items: [{ id: 1, description: 'c1', collectorConf: 'big', wrapperConf: 'big' }],
          total: 1,
        });

        const result = await handlers.handleToolCall('list_collectors', { fields: '*', excludeFields: 'collectorConf, wrapperConf' });

        expect(result.items[0]).toEqual({ id: 1, description: 'c1' });
        expect(mockClient.listCollectors).toHaveBeenCalledWith(expect.not.objectContaining({ excludeFields: expect.anything() }));
      });

      it('should not mark a small response as truncated', async () => {
        mockClient.listResources.mockResolvedValue({ items: [{ id: 1, displayName: 'a' }], total: 1 });
        const result = await handlers.handleToolCall('list_resources', { fields: 'id,displayName' });
        expect(result.truncated).toBeUndefined();
      });

      it('should list devices with filter', async () => {
        const mockResponse = { items: [], total: 0 };
        mockClient.listResources.mockResolvedValue(mockResponse);

        await handlers.handleToolCall('list_resources', {
          filter: 'displayName~*server*',
        });

        expect(mockClient.listResources).toHaveBeenCalledWith({
          size: undefined,
          offset: undefined,
          filter: 'displayName~*server*',
          fields: undefined,
          autoPaginate: undefined,
        });
      });

      it('should throw when combining query and filter (LM API cannot mix OR-expanded query with AND filter)', async () => {
        await expect(
          handlers.handleToolCall('list_resources', {
            query: 'prod',
            filter: 'hostStatus:normal',
          }),
        ).rejects.toThrow(MCPError);

        try {
          await handlers.handleToolCall('list_resources', {
            query: 'prod',
            filter: 'hostStatus:normal',
          });
          throw new Error('expected handleToolCall to throw');
        } catch (error) {
          expect(error).toBeInstanceOf(MCPError);
          const mcpError = error as MCPError;
          expect(mcpError.suggestions?.join('\n')).toContain('displayName~"*prod*",hostStatus:normal');
          expect(mcpError.suggestions?.join('\n')).toContain('description~"*prod*",hostStatus:normal');
          expect(mcpError.suggestions?.join('\n')).toContain('name~"*prod*",hostStatus:normal');
        }

        expect(mockClient.listResources).not.toHaveBeenCalled();
      });
    });

    describe('expandGroups', () => {
      const groups: Record<number, any> = {
        5: { id: 5, name: 'TXDC', fullPath: 'Locations/TXDC', appliesTo: 'auto.location == "TXDC"' },
        7: { id: 7, name: 'Servers', fullPath: 'Servers' },
      };

      beforeEach(() => {
        mockClient.getDeviceGroup.mockImplementation(async (id: number) => {
          if (!groups[id]) throw new Error('not found');
          return groups[id];
        });
      });

      it('resolves hostGroupIds on list_resources, looking each group up once', async () => {
        mockClient.listResources.mockResolvedValue({
          items: [
            { id: 1, displayName: 'a', hostGroupIds: '5,7' },
            { id: 2, displayName: 'b', hostGroupIds: '7,99' },
          ],
          total: 2,
        });

        const result = await handlers.handleToolCall('list_resources', { expandGroups: 'true' });

        expect(result.items[0].groups).toEqual([
          { id: 5, name: 'TXDC', fullPath: 'Locations/TXDC', appliesTo: 'auto.location == "TXDC"' },
          { id: 7, name: 'Servers', fullPath: 'Servers' },
        ]);
        expect(result.items[1].groups[1]).toEqual({ id: 99, error: 'not found' });
        expect(mockClient.getDeviceGroup).toHaveBeenCalledTimes(3);
        expect(mockClient.listResources).toHaveBeenCalledWith(expect.not.objectContaining({ expandGroups: expect.anything() }));
      });

      it('adds hostGroupIds to a fields list that lacks it', async () => {
        mockClient.getDevice.mockResolvedValue({ id: 1, displayName: 'a', hostGroupIds: '7' });

        const result = await handlers.handleToolCall('get_resource', { deviceId: 1, fields: 'id,displayName', expandGroups: true });

        expect(mockClient.getDevice).toHaveBeenCalledWith(1, { fields: 'id,displayName,hostGroupIds' });
        expect(result.groups).toEqual([{ id: 7, name: 'Servers', fullPath: 'Servers' }]);
      });

      it('leaves resources alone when expandGroups is not set', async () => {
        mockClient.getDevice.mockResolvedValue({ id: 1, hostGroupIds: '7' });

        const result = await handlers.handleToolCall('get_resource', { deviceId: 1 });

        expect(result).toEqual({ id: 1, hostGroupIds: '7' });
        expect(mockClient.getDeviceGroup).not.toHaveBeenCalled();
      });
    });

    describe('group membership tools', () => {
      it('get_resource_group_membership flags dynamic groups and shows the properties the rule names', async () => {
        mockClient.getDevice.mockResolvedValue({
          id: 1,
          displayName: 'a',
          hostGroupIds: '5,7',
          autoProperties: [{ name: 'auto.location.snow.sysid', value: 'abc123' }, { name: 'auto.other', value: 'x' }],
          customProperties: [],
        });
        mockClient.getDeviceGroup.mockImplementation(async (id: number) => id === 5
          ? { id: 5, name: 'TXDC', fullPath: 'Locations/TXDC', appliesTo: 'auto.location.snow.sysid == "abc123"' }
          : { id: 7, name: 'Servers', fullPath: 'Servers' });

        const result = await handlers.handleToolCall('get_resource_group_membership', { resourceId: 1 });

        expect(mockClient.getDevice).toHaveBeenCalledWith(1, expect.objectContaining({ fields: expect.stringContaining('autoProperties') }));
        expect(result.groups).toEqual([
          { id: 5, name: 'TXDC', fullPath: 'Locations/TXDC', appliesTo: 'auto.location.snow.sysid == "abc123"', dynamic: true, referencedProperties: { 'auto.location.snow.sysid': 'abc123' } },
          { id: 7, name: 'Servers', fullPath: 'Servers', dynamic: false },
        ]);
      });

      it('find_resource_groups_by_applies_to keeps only groups whose rule contains the text', async () => {
        mockClient.listDeviceGroups.mockResolvedValue({
          items: [
            { id: 5, name: 'TXDC', fullPath: 'Locations/TXDC', appliesTo: 'auto.location.snow.sysid == "ABC123"' },
            { id: 6, name: 'VADC', fullPath: 'Locations/VADC', appliesTo: 'auto.location.snow.sysid == "zzz"' },
            { id: 7, name: 'Servers', fullPath: 'Servers', appliesTo: '' },
          ],
          total: 3,
        });

        const result = await handlers.handleToolCall('find_resource_groups_by_applies_to', { text: 'abc123' });

        expect(mockClient.listDeviceGroups).toHaveBeenCalledWith(expect.objectContaining({ autoPaginate: true }));
        expect(result.items.map((g: any) => g.id)).toEqual([5]);
        expect(result.total).toBe(1);
      });
    });

    describe('get_resource', () => {
      it('should get device by ID', async () => {
        const mockDevice = {
          id: 123,
          displayName: 'test-device',
          name: 'test',
        };

        mockClient.getDevice.mockResolvedValue(mockDevice);

        const result = await handlers.handleToolCall('get_resource', {
          deviceId: 123,
        });

        expect(result).toEqual(mockDevice);
        expect(mockClient.getDevice).toHaveBeenCalledWith(123, {
          fields: undefined,
        });
      });

      it('should get device with custom fields', async () => {
        const mockDevice = { id: 123, customField: 'value' };
        mockClient.getDevice.mockResolvedValue(mockDevice);

        await handlers.handleToolCall('get_resource', {
          deviceId: 123,
          fields: 'id,customField',
        });

        expect(mockClient.getDevice).toHaveBeenCalledWith(123, {
          fields: 'id,customField',
        });
      });
    });

    describe('resourceId alias', () => {
      it('accepts resourceId where the tool takes deviceId', async () => {
        mockClient.getDevice.mockResolvedValue({ id: 123 });
        await handlers.handleToolCall('get_resource', { resourceId: 123 });
        expect(mockClient.getDevice).toHaveBeenCalledWith(123, { fields: undefined });
      });

      it('accepts resourceIds for deviceIds and prefers deviceId when both are given', async () => {
        mockClient.deleteDevice.mockResolvedValue({});
        await handlers.handleToolCall('delete_resource', { resourceIds: [1, 2] });
        expect(mockClient.deleteDevice).toHaveBeenCalledTimes(2);

        mockClient.getDevice.mockResolvedValue({ id: 5 });
        await handlers.handleToolCall('get_resource', { deviceId: 5, resourceId: 9 });
        expect(mockClient.getDevice).toHaveBeenLastCalledWith(5, { fields: undefined });
      });
    });

    describe('create_resource', () => {
      it('should create a single device', async () => {
        const mockDevice = { id: 1, displayName: 'new-device' };
        mockClient.createDevice.mockResolvedValue(mockDevice);

        const result = await handlers.handleToolCall('create_resource', {
          displayName: 'new-device',
          name: 'new-device',
          preferredCollectorId: 1,
        });

        expect(result).toEqual(mockDevice);
        expect(mockClient.createDevice).toHaveBeenCalledWith({
          displayName: 'new-device',
          name: 'new-device',
          preferredCollectorId: 1,
        });
      });

      it('should create device with optional properties', async () => {
        const mockDevice = { id: 1, displayName: 'new-device' };
        mockClient.createDevice.mockResolvedValue(mockDevice);

        await handlers.handleToolCall('create_resource', {
          displayName: 'new-device',
          name: 'new-device',
          preferredCollectorId: 1,
          hostGroupIds: '1,2',
          description: 'Test device',
          disableAlerting: true,
          customProperties: [{ name: 'env', value: 'prod' }],
        });

        expect(mockClient.createDevice).toHaveBeenCalledWith({
          displayName: 'new-device',
          name: 'new-device',
          preferredCollectorId: 1,
          hostGroupIds: '1,2',
          description: 'Test device',
          disableAlerting: true,
          customProperties: [{ name: 'env', value: 'prod' }],
        });
      });
    });

    describe('update_resource', () => {
      it('returns the updated device with its displayName', async () => {
        mockClient.updateDevice.mockResolvedValue({ id: 1, displayName: 'web-01' });
        const result = await handlers.handleToolCall('update_resource', { deviceId: 1, description: 'x' });
        expect(result.displayName).toBe('web-01');
      });

      it('should update device with replace opType', async () => {
        const mockDevice = { id: 1, displayName: 'updated-device' };
        mockClient.updateDevice.mockResolvedValue(mockDevice);

        const result = await handlers.handleToolCall('update_resource', {
          deviceId: 1,
          displayName: 'updated-device',
        });

        expect(result).toEqual(mockDevice);
        expect(mockClient.updateDevice).toHaveBeenCalledWith(
          1,
          { displayName: 'updated-device' },
          { opType: 'replace' },
        );
      });

      it('should update device with custom opType', async () => {
        const mockDevice = { id: 1, displayName: 'updated-device' };
        mockClient.updateDevice.mockResolvedValue(mockDevice);

        await handlers.handleToolCall('update_resource', {
          deviceId: 1,
          displayName: 'updated-device',
          opType: 'add',
        });

        expect(mockClient.updateDevice).toHaveBeenCalledWith(
          1,
          { displayName: 'updated-device' },
          { opType: 'add' },
        );
      });
    });

    describe('delete_resource', () => {
      it('should delete device and show which resource was hit', async () => {
        mockClient.getDevice.mockResolvedValue({ id: 1, displayName: 'web-01' });
        mockClient.deleteDevice.mockResolvedValue({});

        const result = await handlers.handleToolCall('delete_resource', {
          deviceId: 1,
        });

        expect(result).toEqual({ target: { deviceId: 1, displayName: 'web-01' } });
        expect(mockClient.deleteDevice).toHaveBeenCalledWith(1, {
          deleteFromSystem: undefined,
        });
      });

      it('should delete device from system', async () => {
        mockClient.deleteDevice.mockResolvedValue({});

        await handlers.handleToolCall('delete_resource', {
          deviceId: 1,
          deleteFromSystem: true,
        });

        expect(mockClient.deleteDevice).toHaveBeenCalledWith(1, {
          deleteFromSystem: true,
        });
      });
    });
  });

  describe('Device Groups', () => {
    describe('list_resource_groups', () => {
      it('should list device groups with curated fields', async () => {
        const mockResponse = {
          items: [
            {
              id: 1,
              name: 'test-group',
              fullPath: '/test-group',
              extraField: 'filtered',
            },
          ],
          total: 1,
        };

        mockClient.listDeviceGroups.mockResolvedValue(mockResponse);

        const result = await handlers.handleToolCall('list_resource_groups', {});

        expect(result.items[0]).toHaveProperty('id');
        expect(result.items[0]).toHaveProperty('name');
        expect(result.items[0]).not.toHaveProperty('extraField');
      });
    });

    describe('get_resource_group', () => {
      it('should get device group by ID', async () => {
        const mockGroup = { id: 1, name: 'test-group' };
        mockClient.getDeviceGroup.mockResolvedValue(mockGroup);

        const result = await handlers.handleToolCall('get_resource_group', {
          groupId: 1,
        });

        expect(result).toEqual(mockGroup);
      });
    });

    describe('create_resource_group', () => {
      it('should create device group', async () => {
        const mockGroup = { id: 1, name: 'new-group' };
        mockClient.createDeviceGroup.mockResolvedValue(mockGroup);

        const result = await handlers.handleToolCall('create_resource_group', {
          name: 'new-group',
        });

        expect(result).toEqual(mockGroup);
        expect(mockClient.createDeviceGroup).toHaveBeenCalledWith({
          name: 'new-group',
        });
      });

      it('should create device group with optional properties', async () => {
        const mockGroup = { id: 1, name: 'new-group' };
        mockClient.createDeviceGroup.mockResolvedValue(mockGroup);

        await handlers.handleToolCall('create_resource_group', {
          name: 'new-group',
          parentId: 2,
          description: 'Test group',
          disableAlerting: true,
          customProperties: [{ name: 'env', value: 'prod' }],
        });

        expect(mockClient.createDeviceGroup).toHaveBeenCalledWith({
          name: 'new-group',
          parentId: 2,
          description: 'Test group',
          disableAlerting: true,
          customProperties: [{ name: 'env', value: 'prod' }],
        });
      });
    });

    describe('update_resource_group', () => {
      it('should update device group', async () => {
        const mockGroup = { id: 1, name: 'updated-group' };
        mockClient.updateDeviceGroup.mockResolvedValue(mockGroup);

        const result = await handlers.handleToolCall('update_resource_group', {
          groupId: 1,
          name: 'updated-group',
        });

        expect(result).toEqual(mockGroup);
        expect(mockClient.updateDeviceGroup).toHaveBeenCalledWith(
          1,
          { name: 'updated-group' },
          { opType: 'replace' },
        );
      });
    });

    describe('delete_resource_group', () => {
      it('should delete device group', async () => {
        mockClient.deleteDeviceGroup.mockResolvedValue({});

        const result = await handlers.handleToolCall('delete_resource_group', {
          groupId: 1,
        });

        expect(result).toEqual({});
        expect(mockClient.deleteDeviceGroup).toHaveBeenCalledWith(1, {
          deleteChildren: undefined,
        });
      });

      it('should delete device group with children', async () => {
        mockClient.deleteDeviceGroup.mockResolvedValue({});

        await handlers.handleToolCall('delete_resource_group', {
          groupId: 1,
          deleteChildren: true,
        });

        expect(mockClient.deleteDeviceGroup).toHaveBeenCalledWith(1, {
          deleteChildren: true,
        });
      });
    });
  });

  describe('Alerts', () => {
    describe('list_alerts', () => {
      it('should list alerts with curated fields', async () => {
        const mockResponse = {
          items: [
            {
              id: 'alert1',
              internalId: 'int1',
              type: 'datapoint',
              severity: 'error',
              extraField: 'filtered',
            },
          ],
          total: 1,
        };

        mockClient.listAlerts.mockResolvedValue(mockResponse);

        const result = await handlers.handleToolCall('list_alerts', {});

        expect(result.items[0]).toHaveProperty('id');
        expect(result.items[0]).toHaveProperty('severity');
        expect(result.items[0]).not.toHaveProperty('extraField');
      });

      it('should list alerts with needMessage parameter', async () => {
        const mockResponse = { items: [], total: 0 };
        mockClient.listAlerts.mockResolvedValue(mockResponse);

        await handlers.handleToolCall('list_alerts', {
          needMessage: true,
        });

        expect(mockClient.listAlerts).toHaveBeenCalledWith({
          size: undefined,
          offset: undefined,
          filter: undefined,
          fields: undefined,
          needMessage: true,
          autoPaginate: undefined,
        });
      });
    });

    describe('list_alerts filter checks', () => {
      const alert = { id: 'a1', severity: 4 };
      const sentFilter = () => mockClient.listAlerts.mock.calls[0]?.[0]?.filter;

      it('sends severity words as numbers', async () => {
        mockClient.listAlerts.mockResolvedValue({ items: [alert], total: 1 });
        await handlers.handleToolCall('list_alerts', { filter: 'severity:critical' });
        expect(sentFilter()).toBe('severity:4');
      });

      it('refuses another non-numeric severity without calling the API', async () => {
        await expect(handlers.handleToolCall('list_alerts', { filter: 'severity:high' }))
          .rejects.toThrow(/4 = critical/);
        expect(mockClient.listAlerts).not.toHaveBeenCalled();
      });

      it('refuses resourceId and monitorObjectId filters', async () => {
        await expect(handlers.handleToolCall('list_alerts', { filter: 'resourceId:"1"' }))
          .rejects.toThrow(/monitorObjectName/);
        await expect(handlers.handleToolCall('list_alerts', { query: 'monitorObjectId:12' }))
          .rejects.toThrow(/monitorObjectGroups/);
        expect(mockClient.listAlerts).not.toHaveBeenCalled();
      });

      it('hints with the looked-up display name on an empty resourceTemplateName result', async () => {
        mockClient.listAlerts.mockResolvedValue({ items: [], total: 0 });
        mockClient.listDataSources.mockResolvedValue({
          items: [{ id: 1, name: 'LogicMonitor_Portal_Group_Standard', displayName: 'LogicMonitor Portal Group Standard' }],
          total: 1,
        });
        const result = await handlers.handleToolCall('list_alerts', {
          filter: 'resourceTemplateName:"LogicMonitor_Portal_Group_Standard"',
        });
        expect(result.hint).toContain('resourceTemplateName:"LogicMonitor Portal Group Standard"');
        expect(mockClient.listDataSources.mock.calls[0]?.[0]?.filter).toBe('name:"LogicMonitor_Portal_Group_Standard"');
      });

      it('still hints when the DataSource lookup fails or finds nothing', async () => {
        mockClient.listAlerts.mockResolvedValue({ items: [], total: 0 });
        mockClient.listDataSources.mockRejectedValue(new Error('boom'));
        const result = await handlers.handleToolCall('list_alerts', {
          filter: 'resourceTemplateName:"Some_Name"',
        });
        expect(result.hint).toContain('resourceTemplateName~"*Some Name*"');
      });

      it('gives no hint when alerts are found or the filter does not use resourceTemplateName', async () => {
        mockClient.listAlerts.mockResolvedValue({ items: [alert], total: 1 });
        const found = await handlers.handleToolCall('list_alerts', { filter: 'resourceTemplateName~"*CPU*"' });
        expect(found).not.toHaveProperty('hint');

        mockClient.listAlerts.mockResolvedValue({ items: [], total: 0 });
        const empty = await handlers.handleToolCall('list_alerts', { filter: 'severity:4' });
        expect(empty).not.toHaveProperty('hint');
        expect(mockClient.listDataSources).not.toHaveBeenCalled();
      });

      it('does not return a negative total', async () => {
        mockClient.listAlerts.mockResolvedValue({ items: [alert], total: -2 });
        const result = await handlers.handleToolCall('list_alerts', { size: 1 });
        expect(result).not.toHaveProperty('total');
        expect(result.count).toBe(1);
        expect(result.totalNote).toBeDefined();
      });
    });

    describe('get_alert', () => {
      it('should get alert by ID', async () => {
        const mockAlert = { id: 'alert1', severity: 'error' };
        mockClient.getAlert.mockResolvedValue(mockAlert);

        const result = await handlers.handleToolCall('get_alert', {
          alertId: 'alert1',
        });

        expect(result).toEqual(mockAlert);
      });
    });

    describe('acknowledge_alert', () => {
      it('should acknowledge alert', async () => {
        mockClient.acknowledgeAlert.mockResolvedValue({});

        const result = await handlers.handleToolCall('acknowledge_alert', {
          alertId: 'alert1',
          comment: 'Acknowledged',
        });

        expect(result).toEqual({});
        expect(mockClient.acknowledgeAlert).toHaveBeenCalledWith('alert1', 'Acknowledged');
      });
    });

    describe('add_alert_note', () => {
      it('should add note to alert', async () => {
        mockClient.addAlertNote.mockResolvedValue({});

        const result = await handlers.handleToolCall('add_alert_note', {
          alertId: 'alert1',
          note: 'Test note',
        });

        expect(result).toEqual({});
        expect(mockClient.addAlertNote).toHaveBeenCalledWith('alert1', 'Test note');
      });
    });
  });

  describe('Collectors', () => {
    describe('list_collectors', () => {
      it('should list collectors with curated fields', async () => {
        const mockResponse = {
          items: [
            {
              id: 1,
              description: 'test-collector',
              hostname: 'collector.example.com',
              status: 'active',
              extraField: 'filtered',
            },
          ],
          total: 1,
        };

        mockClient.listCollectors.mockResolvedValue(mockResponse);

        const result = await handlers.handleToolCall('list_collectors', {});

        expect(result.items[0]).toHaveProperty('id');
        expect(result.items[0]).toHaveProperty('hostname');
        expect(result.items[0]).not.toHaveProperty('extraField');
      });

      it('should include the fields needed to judge health, version and layout by default', async () => {
        mockClient.listCollectors.mockResolvedValue({
          items: [{
            id: 3,
            description: 'COV\\COLLECTOR',
            hostname: 'host',
            platform: 'windows',
            status: 1,
            isDown: false,
            build: '41000',
            numberOfHosts: 12,
            numberOfInstances: 0,
            collectorGroupName: 'EUS',
            collectorDeviceId: 99,
            upTime: 123,
          }],
          total: 1,
        });

        const result = await handlers.handleToolCall('list_collectors', {});

        expect(Object.keys(result.items[0])).toEqual(expect.arrayContaining([
          'isDown', 'build', 'numberOfInstances', 'collectorGroupName', 'collectorDeviceId',
        ]));
        expect(result.items[0]).not.toHaveProperty('upTime');
      });
    });

    describe('collector config blobs', () => {
      const EXCLUDE = '!collectorConf,wrapperConf,watchdogConf,sbproxyConf,websiteConf,predefinedConfig';

      it('list_collectors leaves the config blobs out by default', async () => {
        mockClient.listCollectors.mockResolvedValue({ items: [], total: 0 });
        await handlers.handleToolCall('list_collectors', {});
        expect(mockClient.listCollectors).toHaveBeenCalledWith(expect.objectContaining({ fields: EXCLUDE }));
      });

      it('list_collectors with includeConfigs (string "true" too) fetches everything and skips the curation', async () => {
        mockClient.listCollectors.mockResolvedValue({ items: [{ id: 1, collectorConf: 'x', upTime: 5 }], total: 1 });
        const result = await handlers.handleToolCall('list_collectors', { includeConfigs: 'true' });
        expect(mockClient.listCollectors).toHaveBeenCalledWith(expect.objectContaining({ fields: undefined }));
        expect(result.items[0].collectorConf).toBe('x');
      });

      it('an explicit fields wins over the default', async () => {
        mockClient.listCollectors.mockResolvedValue({ items: [], total: 0 });
        await handlers.handleToolCall('list_collectors', { fields: 'id,description' });
        expect(mockClient.listCollectors).toHaveBeenCalledWith(expect.objectContaining({ fields: 'id,description' }));
      });

      it('get_collector leaves the config blobs out by default and includes them on request', async () => {
        mockClient.getCollector.mockResolvedValue({ id: 1 });
        await handlers.handleToolCall('get_collector', { collectorId: 1 });
        expect(mockClient.getCollector).toHaveBeenLastCalledWith(1, { fields: EXCLUDE });
        await handlers.handleToolCall('get_collector', { collectorId: 1, includeConfigs: true });
        expect(mockClient.getCollector).toHaveBeenLastCalledWith(1, { fields: undefined });
        await handlers.handleToolCall('get_collector', { collectorId: 1, fields: 'id' });
        expect(mockClient.getCollector).toHaveBeenLastCalledWith(1, { fields: 'id' });
      });
    });

    describe('list_collector_events', () => {
      it('should list events for a collector', async () => {
        const mockResponse = {
          items: [{ reportedOn: 1790947102, eventMsg: 'Collector restarted' }],
          total: 1,
        };
        mockClient.listCollectorEvents.mockResolvedValue(mockResponse);

        const result = await handlers.handleToolCall('list_collector_events', {
          collectorId: 1455,
          filter: 'reportedOn>:1790861470',
          size: 100,
        });

        expect(mockClient.listCollectorEvents).toHaveBeenCalledWith(1455, {
          size: 100,
          offset: undefined,
          filter: 'reportedOn>:1790861470',
          fields: undefined,
          autoPaginate: undefined,
        });
        expect(result).toEqual(mockResponse);
      });
    });

    describe('get_collector', () => {
      it('should get collector by ID', async () => {
        const mockCollector = { id: 1, description: 'test-collector' };
        mockClient.getCollector.mockResolvedValue(mockCollector);

        const result = await handlers.handleToolCall('get_collector', {
          collectorId: 1,
        });

        expect(result).toEqual(mockCollector);
      });
    });

    describe('update_collector', () => {
      it('should update collector with replace opType by default', async () => {
        const mockCollector = { id: 16, description: 'EXTRANET\\AZETAAAEXTWP02' };
        mockClient.updateCollector.mockResolvedValue(mockCollector);

        const result = await handlers.handleToolCall('update_collector', {
          collectorId: 16,
          customProperties: [{ name: 'Site', value: 'Cloud-Azure East' }],
        });

        expect(result).toEqual(mockCollector);
        expect(mockClient.updateCollector).toHaveBeenCalledWith(
          16,
          { customProperties: [{ name: 'Site', value: 'Cloud-Azure East' }] },
          { opType: 'replace', autoBalanceMonitoredDevices: undefined, forceUpdateFailedOverDevices: undefined },
        );
      });

      it('should update collector with add opType to merge a new property', async () => {
        const mockCollector = { id: 16, description: 'EXTRANET\\AZETAAAEXTWP02' };
        mockClient.updateCollector.mockResolvedValue(mockCollector);

        await handlers.handleToolCall('update_collector', {
          collectorId: 16,
          customProperties: [{ name: 'Site', value: 'Cloud-Azure East' }],
          opType: 'add',
        });

        expect(mockClient.updateCollector).toHaveBeenCalledWith(
          16,
          { customProperties: [{ name: 'Site', value: 'Cloud-Azure East' }] },
          { opType: 'add', autoBalanceMonitoredDevices: undefined, forceUpdateFailedOverDevices: undefined },
        );
      });

      it('should not send collectorId/opType/rebalance flags in the request body', async () => {
        mockClient.updateCollector.mockResolvedValue({ id: 16 });

        await handlers.handleToolCall('update_collector', {
          collectorId: 16,
          description: 'renamed-collector',
          autoBalanceMonitoredDevices: true,
          forceUpdateFailedOverDevices: true,
        });

        expect(mockClient.updateCollector).toHaveBeenCalledWith(
          16,
          { description: 'renamed-collector' },
          { opType: 'replace', autoBalanceMonitoredDevices: true, forceUpdateFailedOverDevices: true },
        );
      });
    });

    describe('delete_collector', () => {
      it('should delete a collector by ID', async () => {
        mockClient.deleteCollector.mockResolvedValue({});

        const result = await handlers.handleToolCall('delete_collector', {
          collectorId: 16,
        });

        expect(result).toEqual({});
        expect(mockClient.deleteCollector).toHaveBeenCalledWith(16);
      });
    });

    describe('delete_collector_group', () => {
      it('should delete a collector group by ID', async () => {
        mockClient.deleteCollectorGroup.mockResolvedValue({});

        await handlers.handleToolCall('delete_collector_group', { groupId: 5 });

        expect(mockClient.deleteCollectorGroup).toHaveBeenCalledWith(5);
      });
    });

    describe('update_collector_group', () => {
      it('should update collector group with replace opType by default', async () => {
        const mockGroup = { id: 5, name: 'Azure Collectors' };
        mockClient.updateCollectorGroup.mockResolvedValue(mockGroup);

        const result = await handlers.handleToolCall('update_collector_group', {
          groupId: 5,
          customProperties: [{ name: 'needsFailoverCollector', value: 'false' }],
        });

        expect(result).toEqual(mockGroup);
        expect(mockClient.updateCollectorGroup).toHaveBeenCalledWith(
          5,
          { customProperties: [{ name: 'needsFailoverCollector', value: 'false' }] },
          { opType: 'replace' },
        );
      });

      it('should update collector group with add opType to merge a new property', async () => {
        const mockGroup = { id: 5, name: 'Azure Collectors' };
        mockClient.updateCollectorGroup.mockResolvedValue(mockGroup);

        await handlers.handleToolCall('update_collector_group', {
          groupId: 5,
          customProperties: [{ name: 'needsFailoverCollector', value: 'false' }],
          opType: 'add',
        });

        expect(mockClient.updateCollectorGroup).toHaveBeenCalledWith(
          5,
          { customProperties: [{ name: 'needsFailoverCollector', value: 'false' }] },
          { opType: 'add' },
        );
      });

      it('should not send groupId/opType in the request body', async () => {
        mockClient.updateCollectorGroup.mockResolvedValue({ id: 5 });

        await handlers.handleToolCall('update_collector_group', {
          groupId: 5,
          name: 'renamed-group',
        });

        expect(mockClient.updateCollectorGroup).toHaveBeenCalledWith(
          5,
          { name: 'renamed-group' },
          { opType: 'replace' },
        );
      });
    });
  });

  describe('Debug Commands', () => {
    describe('execute_debug_command', () => {
      it('should execute a debug command and return synchronous output', async () => {
        const mockResult = { cmdline: 'help', output: 'available commands...' };
        mockClient.executeDebugCommand.mockResolvedValue(mockResult);

        const result = await handlers.handleToolCall('execute_debug_command', {
          collectorId: 129,
          cmdline: 'help',
        });

        expect(mockClient.executeDebugCommand).toHaveBeenCalledWith('help', 129);
        // The echoed command line is dropped and the result is marked finished.
        expect(result).toEqual({ output: 'available commands...', pending: false });
      });

      it('should wait for a debug command that returns a session and return its output', async () => {
        const mockResult = { cmdline: '!groovy hostId=6412\nreturn 0', cmdContext: 'ctx-1', sessionId: 'sess-1', output: '' };
        mockClient.executeDebugCommand.mockResolvedValue(mockResult);
        mockClient.getDebugCommandResult.mockResolvedValue({ output: 'returns 0\noutput:\n', sessionId: 'sess-1', cmdline: null });

        const result = await handlers.handleToolCall('execute_debug_command', {
          collectorId: 129,
          cmdline: '!groovy hostId=6412\nreturn 0',
        });

        expect(mockClient.executeDebugCommand).toHaveBeenCalledWith('!groovy hostId=6412\nreturn 0', 129);
        expect(mockClient.getDebugCommandResult).toHaveBeenCalledWith('sess-1', 129);
        expect(result).toMatchObject({ output: 'returns 0\noutput:\n', sessionId: 'sess-1', pending: false });
        expect(result.cmdline).toBeUndefined();
      });

      it('should return the session without waiting when waitSeconds is 0', async () => {
        mockClient.executeDebugCommand.mockResolvedValue({ cmdline: 'x', sessionId: 'sess-2', output: '' });
        mockClient.getDebugCommandResult.mockClear();

        const result = await handlers.handleToolCall('execute_debug_command', {
          collectorId: 129,
          cmdline: '!tlist',
          waitSeconds: 0,
        });

        expect(mockClient.getDebugCommandResult).not.toHaveBeenCalled();
        expect(result).toMatchObject({ sessionId: 'sess-2', pending: true, output: '' });
      });

      it('should echo the command only when includeCommand is true', async () => {
        mockClient.executeDebugCommand.mockResolvedValue({ cmdline: 'ignored', output: 'ok' });

        const result = await handlers.handleToolCall('execute_debug_command', {
          collectorId: 129,
          cmdline: '!tlist',
          includeCommand: true,
        });

        expect(result.cmdline).toBe('!tlist');
      });
    });

    describe('get_debug_command_result', () => {
      it('should poll for debug command output by session id', async () => {
        const mockResult = { output: 'hello world!', sessionId: 'sess-1' };
        mockClient.getDebugCommandResult.mockResolvedValue(mockResult);

        const result = await handlers.handleToolCall('get_debug_command_result', {
          id: 'sess-1',
          collectorId: 129,
        });

        expect(mockClient.getDebugCommandResult).toHaveBeenCalledWith('sess-1', 129);
        expect(result).toEqual({ output: 'hello world!', sessionId: 'sess-1', pending: false });
      });

      it('should report a command that is still running as pending, not as an error', async () => {
        mockClient.getDebugCommandResult.mockResolvedValue({
          errorMessage: 'agent has fetched the task, waiting for response',
          errorCode: 1202,
          errorDetail: null,
        });

        const result = await handlers.handleToolCall('get_debug_command_result', {
          id: 'sess-1',
          collectorId: 129,
        });

        expect(result).toMatchObject({ sessionId: 'sess-1', pending: true, output: '' });
        expect(result.errorCode).toBeUndefined();
      });
    });

    describe('execute_groovy_script', () => {
      it('should build a cmdline from scriptBody and options', async () => {
        mockClient.executeDebugCommand.mockResolvedValue({ cmdline: 'x', output: 'ok' });

        await handlers.handleToolCall('execute_groovy_script', {
          collectorId: 129,
          scriptBody: 'println "hi"',
          timeout: 60,
          runner: 'agent',
          hostId: 6412,
        });

        expect(mockClient.executeDebugCommand).toHaveBeenCalledWith(
          '!groovy timeout=60 runner=agent hostId=6412 \nprintln "hi"',
          129,
        );
      });

      it('should build a cmdline from scriptPath', async () => {
        mockClient.executeDebugCommand.mockResolvedValue({ cmdline: 'x', output: 'ok' });

        await handlers.handleToolCall('execute_groovy_script', {
          collectorId: 129,
          scriptPath: '../lib/test.groovy',
        });

        expect(mockClient.executeDebugCommand).toHaveBeenCalledWith('!groovy ../lib/test.groovy', 129);
      });

      it('should reject when both scriptPath and scriptBody are given', async () => {
        await expect(handlers.handleToolCall('execute_groovy_script', {
          collectorId: 129,
          scriptPath: 'a.groovy',
          scriptBody: 'println 1',
        })).rejects.toThrow();
      });

      it('should reject when neither scriptPath nor scriptBody is given', async () => {
        await expect(handlers.handleToolCall('execute_groovy_script', {
          collectorId: 129,
        })).rejects.toThrow();
      });
    });

    describe('execute_powershell_script', () => {
      it('should build a cmdline from scriptPath and options', async () => {
        mockClient.executeDebugCommand.mockResolvedValue({ cmdline: 'x', output: 'ok' });

        await handlers.handleToolCall('execute_powershell_script', {
          collectorId: 257,
          scriptPath: '../lib/test.ps1',
          timeout: 30,
          hostId: 100,
        });

        expect(mockClient.executeDebugCommand).toHaveBeenCalledWith(
          '!posh timeout=30 hostId=100 ../lib/test.ps1',
          257,
        );
      });
    });
  });

  describe('DataSources', () => {
    describe('list_datasources', () => {
      it('should list datasources', async () => {
        const mockResponse = {
          items: [{ id: 1, name: 'test-datasource' }],
          total: 1,
        };

        mockClient.listDataSources.mockResolvedValue(mockResponse);

        const result = await handlers.handleToolCall('list_datasources', {});

        expect(result.items[0]).toHaveProperty('id');
        expect(result.items[0]).toHaveProperty('name');
      });
    });

    describe('get_datasource', () => {
      it('should get datasource by ID', async () => {
        const mockDataSource = { id: 1, name: 'test-datasource' };
        mockClient.getDataSource.mockResolvedValue(mockDataSource);

        const result = await handlers.handleToolCall('get_datasource', {
          dataSourceId: 1,
        });

        expect(result).toEqual(mockDataSource);
      });

      it('reads dot paths in fields by requesting the parent field and projecting locally', async () => {
        mockClient.getDataSource.mockResolvedValue({ id: 3, dataPoints: [{ id: 5, name: 'dp', alertBody: 'long' }] } as any);
        const result = await handlers.handleToolCall('get_datasource', { dataSourceId: 3, fields: 'dataPoints.id,dataPoints.name' });
        expect(mockClient.getDataSource).toHaveBeenCalledWith(3, { fields: 'dataPoints' });
        expect(result).toEqual({ dataPoints: [{ id: 5, name: 'dp' }] });
      });

      it('should return a compact view by default (scripts replaced, datapoints summarized)', async () => {
        mockClient.getDataSource.mockResolvedValue({
          id: 2,
          name: 'scripted',
          collectorAttribute: { name: 'batchscript', groovyScript: 'println "hello"' },
          dataPoints: [{ id: 5, name: 'dp', alertBody: 'long template', originId: 'x', alertExpr: '> 1' }],
        });

        const result = await handlers.handleToolCall('get_datasource', { dataSourceId: 2 });

        expect(mockClient.getDataSource).toHaveBeenCalledWith(2, { fields: undefined });
        expect(result.collectorAttribute.groovyScript).toBe('<15 chars; use get_datasource_scripts>');
        expect(result.dataPoints).toEqual([{ id: 5, name: 'dp', alertExpr: '> 1' }]);
        expect(result.note).toContain('fields');
      });

      it('should return the fields as the API sent them when fields is given', async () => {
        const raw = {
          id: 2,
          collectorAttribute: { groovyScript: 'println "hello"' },
          dataPoints: [{ id: 5, name: 'dp', alertBody: 'long template' }],
        };
        mockClient.getDataSource.mockResolvedValue(raw);

        const result = await handlers.handleToolCall('get_datasource', { dataSourceId: 2, fields: '*' });

        expect(mockClient.getDataSource).toHaveBeenCalledWith(2, { fields: '*' });
        expect(result).toEqual(raw);
      });
    });

    describe('get_datasource_scripts', () => {
      it('should extract scripts from the fetched datasource', async () => {
        mockClient.getDataSource.mockResolvedValue({
          id: 1,
          collectorAttribute: { name: 'script', groovyScript: 'println 1' },
        });

        const result = await handlers.handleToolCall('get_datasource_scripts', {
          dataSourceId: 1,
        });

        expect(mockClient.getDataSource).toHaveBeenCalledWith(1);
        expect(result).toEqual({
          dataSourceId: 1,
          scripts: [
            {
              location: 'collectorAttribute (collection method)',
              field: 'groovyScript',
              language: 'groovy',
              content: 'println 1',
            },
          ],
        });
      });
    });

    describe('datasource graphs', () => {
      it('lists overview graphs of a datasource', async () => {
        const list = { total: 1, items: [{ id: 3, name: 'g' }] };
        mockClient.listDataSourceOverviewGraphs.mockResolvedValue(list);

        const result = await handlers.handleToolCall('list_datasource_overview_graphs', { dataSourceId: 7, size: 10 });

        expect(mockClient.listDataSourceOverviewGraphs).toHaveBeenCalledWith(7, { size: 10, offset: undefined, filter: undefined, fields: undefined });
        expect(result).toEqual(list);
      });

      it('gets one overview graph', async () => {
        mockClient.getDataSourceOverviewGraph.mockResolvedValue({ id: 3 });

        await handlers.handleToolCall('get_datasource_overview_graph', { dataSourceId: 7, graphId: 3 });

        expect(mockClient.getDataSourceOverviewGraph).toHaveBeenCalledWith(7, 3, { fields: undefined });
      });

      it('lists and gets instance graphs', async () => {
        mockClient.listDataSourceGraphs.mockResolvedValue({ total: 0, items: [] });
        mockClient.getDataSourceGraph.mockResolvedValue({ id: 4 });

        await handlers.handleToolCall('list_datasource_graphs', { dataSourceId: 7, filter: 'name~"CPU"' });
        await handlers.handleToolCall('get_datasource_graph', { dataSourceId: 7, graphId: 4, fields: 'id,lines' });

        expect(mockClient.listDataSourceGraphs).toHaveBeenCalledWith(7, { size: undefined, offset: undefined, filter: 'name~"CPU"', fields: undefined });
        expect(mockClient.getDataSourceGraph).toHaveBeenCalledWith(7, 4, { fields: 'id,lines' });
      });

      it('requires graphId for the single-graph tools', async () => {
        await expect(handlers.handleToolCall('get_datasource_graph', { dataSourceId: 7 })).rejects.toThrow(/graphId/);
        expect(mockClient.getDataSourceGraph).not.toHaveBeenCalled();
      });
    });

    describe('datasource graph writes', () => {
      beforeEach(() => {
        mockClient.getDataSource.mockResolvedValue({ dataPoints: [{ id: 11, name: 'alpha' }, { id: 12, name: 'beta' }] });
      });

      it('creates an instance graph, resolving datapoint names to ids and defaulting the title', async () => {
        mockClient.createDataSourceGraph.mockResolvedValue({ id: 5 });

        await handlers.handleToolCall('create_datasource_graph', {
          dataSourceId: 7, name: 'g', verticalLabel: 'count', lines: [{ dataPointName: 'alpha', type: 'area' }],
        });

        expect(mockClient.getDataSource).toHaveBeenCalledWith(7, { fields: 'dataPoints' });
        expect(mockClient.createDataSourceGraph).toHaveBeenCalledWith(7, {
          name: 'g',
          title: 'g',
          verticalLabel: 'count',
          lines: [{ dataPointName: 'alpha', isVirtualDataPoint: false, type: 2, legend: 'alpha', colorName: 'blue' }],
          dataPoints: [{ name: 'alpha', dataPointId: 11, consolidateFunc: 1 }],
        });
      });

      it('creates a stacked-by-instance overview graph', async () => {
        mockClient.createDataSourceOverviewGraph.mockResolvedValue({ id: 6 });

        await handlers.handleToolCall('create_datasource_overview_graph', {
          dataSourceId: 7, name: 'o', verticalLabel: 'count', aggregated: false, lines: [{ dataPointName: 'beta', type: 'stack', legend: '##INSTANCE##' }],
        });

        expect(mockClient.createDataSourceOverviewGraph).toHaveBeenCalledWith(7, expect.objectContaining({
          aggregated: false,
          dataPoints: [{ dataPointName: 'beta', dataPointId: 12, aggregateMethod: 'sum', consolidateFunc: 1 }],
        }));
      });

      it('rejects an unknown datapoint before calling the API', async () => {
        await expect(handlers.handleToolCall('create_datasource_graph', {
          dataSourceId: 7, name: 'g', verticalLabel: 'count', lines: [{ dataPointName: 'nope' }],
        })).rejects.toThrow(/not found/);
        expect(mockClient.createDataSourceGraph).not.toHaveBeenCalled();
      });

      it('updates settings without touching the datasource or the existing lines', async () => {
        mockClient.updateDataSourceGraph.mockResolvedValue({ id: 5 });

        await handlers.handleToolCall('update_datasource_graph', { dataSourceId: 7, graphId: 5, title: 'New' });

        expect(mockClient.getDataSource).not.toHaveBeenCalled();
        expect(mockClient.getDataSourceGraph).not.toHaveBeenCalled();
        expect(mockClient.updateDataSourceGraph).toHaveBeenCalledWith(7, 5, { title: 'New' });
      });

      it('keeps existing dataPoints when only the lines of a graph are updated', async () => {
        mockClient.getDataSourceGraph.mockResolvedValue({ dataPoints: [{ name: 'beta', dataPointId: 12, consolidateFunc: 1 }] });
        mockClient.updateDataSourceGraph.mockResolvedValue({ id: 5 });

        await handlers.handleToolCall('update_datasource_graph', {
          dataSourceId: 7, graphId: 5, lines: [{ dataPointName: 'alpha' }],
        });

        expect(mockClient.getDataSourceGraph).toHaveBeenCalledWith(7, 5, { fields: 'dataPoints' });
        const body = mockClient.updateDataSourceGraph.mock.calls[0][2];
        expect(body.dataPoints.map((d: any) => d.name)).toEqual(['alpha', 'beta']);
      });

      it('deletes graphs', async () => {
        mockClient.deleteDataSourceGraph.mockResolvedValue({});
        mockClient.deleteDataSourceOverviewGraph.mockResolvedValue({});

        await handlers.handleToolCall('delete_datasource_graph', { dataSourceId: 7, graphId: 5 });
        await handlers.handleToolCall('delete_datasource_overview_graph', { dataSourceId: 7, graphId: 6 });

        expect(mockClient.deleteDataSourceGraph).toHaveBeenCalledWith(7, 5);
        expect(mockClient.deleteDataSourceOverviewGraph).toHaveBeenCalledWith(7, 6);
      });
    });

    describe('create_datasource', () => {
      it('should create a datasource', async () => {
        const mockCreated = { id: 5, name: 'MyDS' };
        mockClient.createDataSource.mockResolvedValue(mockCreated);

        const result = await handlers.handleToolCall('create_datasource', {
          name: 'MyDS',
          displayName: 'My DS',
          collectMethod: 'script',
          collectInterval: 300,
          collectorAttribute: { name: 'script', groovyScript: 'return 0' },
        });

        expect(mockClient.createDataSource).toHaveBeenCalledWith(expect.objectContaining({
          name: 'MyDS',
          collectMethod: 'script',
          collectInterval: 300,
          collectorAttribute: {
            name: 'script', groovyScript: 'return 0',
            linuxCmdline: '', linuxScript: '', windowsCmdline: '', windowsScript: '',
          },
        }));
        expect(result).toEqual(mockCreated);
      });

      const base = {
        name: 'MyDS',
        displayName: 'My DS',
        collectMethod: 'script',
        collectInterval: 300,
        collectorAttribute: { name: 'script', groovyScript: 'return 0' },
      };

      it('sends exit-code and response-time datapoints as given (rawDataFieldName exitCode / responseTime)', async () => {
        mockClient.createDataSource.mockResolvedValue({ id: 5 });
        const dataPoints = [
          { name: 'status', type: 2, dataType: 7, postProcessorMethod: 'namevalue', postProcessorParam: 'status', rawDataFieldName: 'output' },
          { name: 'ExitCode', type: 2, dataType: 4, postProcessorMethod: 'none', postProcessorParam: '', rawDataFieldName: 'exitCode' },
          { name: 'ExecutionTimeInMS', type: 2, dataType: 4, postProcessorMethod: 'none', postProcessorParam: '', rawDataFieldName: 'responseTime' },
        ];
        await handlers.handleToolCall('create_datasource', { ...base, dataPoints });
        expect(mockClient.createDataSource).toHaveBeenCalledWith(expect.objectContaining({ dataPoints }));
      });

      it('should pass hasMultiInstances through in the request body', async () => {
        mockClient.createDataSource.mockResolvedValue({ id: 5 });
        await handlers.handleToolCall('create_datasource', { ...base, hasMultiInstances: true });
        expect(mockClient.createDataSource).toHaveBeenCalledWith(
          expect.objectContaining({ hasMultiInstances: true }),
        );
      });

      it('should default hasMultiInstances to true when enableAutoDiscovery is true', async () => {
        mockClient.createDataSource.mockResolvedValue({ id: 5 });
        await handlers.handleToolCall('create_datasource', { ...base, enableAutoDiscovery: true });
        expect(mockClient.createDataSource).toHaveBeenCalledWith(
          expect.objectContaining({ hasMultiInstances: true }),
        );
      });

      it('should respect an explicit hasMultiInstances false with auto discovery', async () => {
        mockClient.createDataSource.mockResolvedValue({ id: 5 });
        await handlers.handleToolCall('create_datasource', {
          ...base,
          enableAutoDiscovery: true,
          hasMultiInstances: false,
        });
        expect(mockClient.createDataSource).toHaveBeenCalledWith(
          expect.objectContaining({ hasMultiInstances: false }),
        );
      });

      it('should not set hasMultiInstances when auto discovery is off and it is unspecified', async () => {
        mockClient.createDataSource.mockResolvedValue({ id: 5 });
        await handlers.handleToolCall('create_datasource', base);
        expect(mockClient.createDataSource.mock.calls[0][0].hasMultiInstances).toBeUndefined();
      });
    });

    describe('update_datasource', () => {
      it('should update a datasource with only the given fields', async () => {
        const mockUpdated = { id: 5, name: 'MyDS', description: 'updated' };
        mockClient.updateDataSource.mockResolvedValue(mockUpdated);

        const result = await handlers.handleToolCall('update_datasource', {
          dataSourceId: 5,
          description: 'updated',
        });

        expect(mockClient.updateDataSource).toHaveBeenCalledWith(5, { description: 'updated' });
        expect(result).toEqual(mockUpdated);
      });
    });

    describe('update_datasource autoDiscoveryConfig', () => {
      const saved = { scheduleInterval: 60, filters: [], method: { name: 'ad_script', type: 'embeded', groovyScript: 'println 1' } };

      it('completes a filters-only config from the saved one', async () => {
        mockClient.getDataSource.mockResolvedValue({ autoDiscoveryConfig: saved });
        mockClient.updateDataSource.mockResolvedValue({ id: 5 });
        const filters = [{ attribute: '##WILDALIAS##', operation: 'NotEqual', value: 'x' }];

        await handlers.handleToolCall('update_datasource', { dataSourceId: 5, autoDiscoveryConfig: { filters } });

        expect(mockClient.getDataSource).toHaveBeenCalledWith(5, { fields: 'autoDiscoveryConfig' });
        expect(mockClient.updateDataSource).toHaveBeenCalledWith(5, { autoDiscoveryConfig: { ...saved, filters } });
      });

      it('refuses when the saved config cannot be read', async () => {
        mockClient.getDataSource.mockRejectedValue(new Error('boom'));
        mockClient.updateDataSource.mockClear();

        await expect(handlers.handleToolCall('update_datasource', { dataSourceId: 5, autoDiscoveryConfig: { filters: [] } }))
          .rejects.toThrow(/Could not read the saved autoDiscoveryConfig/);
        expect(mockClient.updateDataSource).not.toHaveBeenCalled();
      });
    });

    describe('update_datasource datapoint list', () => {
      it('fills in originId for datapoints sent with an id but without one', async () => {
        mockClient.getDataSource.mockResolvedValue({ dataPoints: [
          { id: 1, name: 'a', originId: 'origin-a' },
          { id: 2, name: 'b', originId: '' },
        ] });
        mockClient.updateDataSource.mockResolvedValue({ id: 5 });

        await handlers.handleToolCall('update_datasource', {
          dataSourceId: 5,
          dataPoints: [{ id: 1, name: 'a' }, { id: 2, name: 'b' }, { name: 'new' }, { id: 1, name: 'x', originId: 'mine' }],
        });

        expect(mockClient.getDataSource).toHaveBeenCalledWith(5, { fields: 'dataPoints' });
        expect(mockClient.updateDataSource).toHaveBeenCalledWith(5, { dataPoints: [
          { id: 1, name: 'a', originId: 'origin-a' },
          { id: 2, name: 'b' },
          { name: 'new' },
          { id: 1, name: 'x', originId: 'mine' },
        ] });
      });

      it('keeps the fields a datapoint sent with an id leaves out, such as rawDataFieldName', async () => {
        mockClient.getDataSource.mockResolvedValue({ dataPoints: [
          { id: 1, dataSourceId: 5, name: 'a', rawDataFieldName: 'output', alertExpr: '> 0', originId: 'origin-a' },
        ] });
        mockClient.updateDataSource.mockResolvedValue({ id: 5 });

        await handlers.handleToolCall('update_datasource', {
          dataSourceId: 5,
          dataPoints: [{ id: 1, name: 'a', alertBody: 'new text' }, { name: 'new', rawDataFieldName: 'output' }],
        });

        expect(mockClient.updateDataSource).toHaveBeenCalledWith(5, { dataPoints: [
          { id: 1, name: 'a', alertBody: 'new text', rawDataFieldName: 'output', alertExpr: '> 0', originId: 'origin-a' },
          { name: 'new', rawDataFieldName: 'output' },
        ] });
      });

      it('patchDataPoints: changes one datapoint by id and leaves the others and its other fields as saved', async () => {
        mockClient.getDataSource.mockResolvedValue({ dataPoints: [
          { id: 1, dataSourceId: 5, name: 'a', alertExpr: '> 1', rawDataFieldName: 'output', originId: 'oa' },
          { id: 2, dataSourceId: 5, name: 'b', alertExpr: '> 2', rawDataFieldName: 'output', originId: 'ob' },
        ] });
        mockClient.updateDataSource.mockReset();
        mockClient.updateDataSource.mockResolvedValue({ id: 5 });

        await handlers.handleToolCall('update_datasource', {
          dataSourceId: 5, patchDataPoints: 'true', dataPoints: [{ id: 2, alertExpr: '> 9' }],
        });

        expect(mockClient.updateDataSource).toHaveBeenCalledWith(5, { dataPoints: [
          { id: 1, name: 'a', alertExpr: '> 1', rawDataFieldName: 'output', originId: 'oa' },
          { id: 2, name: 'b', alertExpr: '> 9', rawDataFieldName: 'output', originId: 'ob' },
        ] });
      });

      it('keeps the exitCode and responseTime fields when only other datapoints change (patch and replace-all by id)', async () => {
        const saved = [
          { id: 1, dataSourceId: 5, name: 'status', alertExpr: '', rawDataFieldName: 'output', dataType: 7, postProcessorMethod: 'namevalue', postProcessorParam: 'status' },
          { id: 2, dataSourceId: 5, name: 'ExitCode', alertExpr: '', rawDataFieldName: 'exitCode', dataType: 4, postProcessorMethod: 'none', postProcessorParam: '' },
          { id: 3, dataSourceId: 5, name: 'ExecutionTimeInMS', alertExpr: '', rawDataFieldName: 'responseTime', dataType: 4, postProcessorMethod: 'none', postProcessorParam: '' },
        ];
        const expected = [
          { id: 1, name: 'status', alertExpr: '> 1', rawDataFieldName: 'output', dataType: 7, postProcessorMethod: 'namevalue', postProcessorParam: 'status' },
          { id: 2, name: 'ExitCode', alertExpr: '', rawDataFieldName: 'exitCode', dataType: 4, postProcessorMethod: 'none', postProcessorParam: '' },
          { id: 3, name: 'ExecutionTimeInMS', alertExpr: '', rawDataFieldName: 'responseTime', dataType: 4, postProcessorMethod: 'none', postProcessorParam: '' },
        ];
        mockClient.getDataSource.mockResolvedValue({ dataPoints: saved });
        mockClient.updateDataSource.mockReset();
        mockClient.updateDataSource.mockResolvedValue({ id: 5 });

        await handlers.handleToolCall('update_datasource', { dataSourceId: 5, patchDataPoints: 'true', dataPoints: [{ id: 1, alertExpr: '> 1' }] });
        expect(mockClient.updateDataSource).toHaveBeenLastCalledWith(5, { dataPoints: expected });

        await handlers.handleToolCall('update_datasource', { dataSourceId: 5, dataPoints: [{ id: 1, alertExpr: '> 1' }, { id: 2 }, { id: 3 }] });
        expect(mockClient.updateDataSource).toHaveBeenLastCalledWith(5, { dataPoints: expected });
      });

      describe('scriptEdits', () => {
        const saved = {
          collectorAttribute: { name: 'script', scriptType: 'embed', groovyScript: 'a = 1\n// old\nprintln a', windowsScript: '', linuxScript: '' },
          autoDiscoveryConfig: { scheduleInterval: 0, method: { name: 'ad_script', type: 'powerShell', groovyScript: 'disc 1\ndisc 1', winScript: '' }, filters: [] },
        };
        beforeEach(() => {
          mockClient.getDataSource.mockReset();
          mockClient.getDataSource.mockResolvedValue(saved);
          mockClient.updateDataSource.mockReset();
          mockClient.updateDataSource.mockResolvedValue({ id: 5 });
        });

        it('one match: sends the edited script merged onto the saved collectorAttribute and reports the change', async () => {
          const result: any = await handlers.handleToolCall('update_datasource', {
            dataSourceId: 5, scriptEdits: [{ field: 'collectorAttribute.groovyScript', find: '// old', replace: '// new' }],
          });
          expect(mockClient.updateDataSource).toHaveBeenCalledWith(5, {
            collectorAttribute: { ...saved.collectorAttribute, groovyScript: 'a = 1\n// new\nprintln a' },
          });
          expect(result.scriptEdits).toEqual([{ field: 'collectorAttribute.groovyScript', replacements: 1 }]);
        });

        it('does not echo the scripts back (a size marker instead), unless returnFull', async () => {
          const echoed = {
            id: 5, name: 'DS',
            collectorAttribute: { name: 'script', groovyScript: 'a = 1\n// new\nprintln a' },
            autoDiscoveryConfig: { scheduleInterval: 0, method: { name: 'ad_script', groovyScript: 'disc 1' } },
          };
          mockClient.updateDataSource.mockResolvedValue(echoed);
          const edit = [{ field: 'collection', find: '// old', replace: '// new' }];
          const brief: any = await handlers.handleToolCall('update_datasource', { dataSourceId: 5, scriptEdits: edit });
          expect(JSON.stringify(brief)).not.toContain('println a');
          expect(JSON.stringify(brief)).not.toContain('disc 1');
          expect(brief.collectorAttribute.groovyScript).toMatch(/^<\d+ characters; read it with get_datasource_scripts>$/);
          expect(brief.autoDiscoveryConfig.method.name).toBe('ad_script');
          expect(brief.scriptEdits).toHaveLength(1);

          const full: any = await handlers.handleToolCall('update_datasource', { dataSourceId: 5, scriptEdits: edit, returnFull: true });
          expect(full.collectorAttribute.groovyScript).toContain('println a');
        });

        it('discovery script: keeps the saved method type (PowerShell) and name, and replaceAll replaces every match', async () => {
          const result: any = await handlers.handleToolCall('update_datasource', {
            dataSourceId: 5, scriptEdits: [{ field: 'discovery', find: 'disc 1', replace: 'disc 2', replaceAll: true }],
          });
          const body: any = mockClient.updateDataSource.mock.calls[0]?.[1];
          expect(body.autoDiscoveryConfig.method).toEqual({ name: 'ad_script', type: 'powerShell', groovyScript: 'disc 2\ndisc 2', winScript: '' });
          expect(body.autoDiscoveryConfig.scheduleInterval).toBe(0);
          expect(body.collectorAttribute).toBeUndefined();
          expect(result.scriptEdits).toEqual([{ field: 'autoDiscoveryConfig.method.groovyScript', replacements: 2 }]);
        });

        it('no match: refused with nothing sent', async () => {
          await expect(handlers.handleToolCall('update_datasource', {
            dataSourceId: 5, scriptEdits: [{ field: 'collection', find: 'nope', replace: 'x' }],
          })).rejects.toThrow(/not found in collectorAttribute\.groovyScript/);
          expect(mockClient.updateDataSource).not.toHaveBeenCalled();
        });

        it('several matches: refused with the count and nothing sent', async () => {
          await expect(handlers.handleToolCall('update_datasource', {
            dataSourceId: 5, scriptEdits: [{ field: 'discovery', find: 'disc 1', replace: 'x' }],
          })).rejects.toThrow(/matches 2 times/);
          expect(mockClient.updateDataSource).not.toHaveBeenCalled();
        });

        it('refuses the whole script for the same field in the same call', async () => {
          await expect(handlers.handleToolCall('update_datasource', {
            dataSourceId: 5,
            collectorAttribute: { groovyScript: 'whole' },
            scriptEdits: [{ field: 'collection', find: 'a = 1', replace: 'a = 2' }],
          })).rejects.toThrow(/not both/);
          expect(mockClient.updateDataSource).not.toHaveBeenCalled();
        });

        it('accepts scriptEdits as a JSON string and combines with other fields', async () => {
          await handlers.handleToolCall('update_datasource', {
            dataSourceId: 5, collectInterval: 120,
            scriptEdits: JSON.stringify([{ field: 'collection', find: 'a = 1', replace: 'a = 2' }]),
          });
          const body: any = mockClient.updateDataSource.mock.calls[0]?.[1];
          expect(body.collectInterval).toBe(120);
          expect(body.collectorAttribute.groovyScript).toBe('a = 2\n// old\nprintln a');
          expect(body.scriptEdits).toBeUndefined();
        });
      });

      it('patchDataPoints: matches by name, and creates an entry that matches nothing', async () => {
        mockClient.getDataSource.mockResolvedValue({ dataPoints: [
          { id: 1, name: 'a', alertExpr: '> 1' }, { id: 2, name: 'b', alertExpr: '> 2' },
        ] });
        mockClient.updateDataSource.mockReset();
        mockClient.updateDataSource.mockResolvedValue({ id: 5 });

        await handlers.handleToolCall('update_datasource', {
          dataSourceId: 5, patchDataPoints: true, dataPoints: [{ name: 'a', alertExpr: '> 7' }, { name: 'new', rawDataFieldName: 'output' }],
        });

        expect(mockClient.updateDataSource).toHaveBeenCalledWith(5, { dataPoints: [
          { id: 1, name: 'a', alertExpr: '> 7' },
          { id: 2, name: 'b', alertExpr: '> 2' },
          { name: 'new', rawDataFieldName: 'output' },
        ] });
      });

      it('does not look anything up when dataPoints is not part of the update', async () => {
        mockClient.getDataSource.mockReset();
        mockClient.updateDataSource.mockResolvedValue({ id: 5 });

        await handlers.handleToolCall('update_datasource', { dataSourceId: 5, description: 'd' });

        expect(mockClient.getDataSource).not.toHaveBeenCalled();
        expect(mockClient.updateDataSource).toHaveBeenCalledWith(5, { description: 'd' });
      });

      it('refuses an update that would drop saved datapoints, naming them and changing nothing', async () => {
        mockClient.getDataSource.mockResolvedValue({ dataPoints: [
          { id: 1, name: 'a' }, { id: 2, name: 'b' }, { id: 3, name: 'c' },
        ] });
        mockClient.updateDataSource.mockReset();

        await expect(handlers.handleToolCall('update_datasource', {
          dataSourceId: 5, dataPoints: [{ id: 2, alertExpr: '> 0 0' }],
        })).rejects.toThrow(/would delete 2 saved datapoint\(s\).*a \(id 1\), c \(id 3\).*history/);
        await expect(handlers.handleToolCall('update_datasource', {
          dataSourceId: 5, dataPoints: [{ id: 2, alertExpr: '> 0 0' }],
        })).rejects.toMatchObject({ suggestions: expect.arrayContaining([expect.stringContaining('patchDataPoints:true')]) });
        expect(mockClient.updateDataSource).not.toHaveBeenCalled();
      });

      it('counts a datapoint sent without an id as dropping the saved one of the same name', async () => {
        mockClient.getDataSource.mockResolvedValue({ dataPoints: [{ id: 1, name: 'a' }] });
        mockClient.updateDataSource.mockReset();

        await expect(handlers.handleToolCall('update_datasource', {
          dataSourceId: 5, dataPoints: [{ name: 'a', rawDataFieldName: 'output' }],
        })).rejects.toThrow(/would delete 1 saved datapoint\(s\).*a \(id 1\)/);
        expect(mockClient.updateDataSource).not.toHaveBeenCalled();
      });

      it('refuses an empty list while datapoints exist, and parses a JSON string list', async () => {
        mockClient.getDataSource.mockResolvedValue({ dataPoints: [{ id: 1, name: 'a', rawDataFieldName: 'output' }] });
        mockClient.updateDataSource.mockReset();
        mockClient.updateDataSource.mockResolvedValue({ id: 5 });

        await expect(handlers.handleToolCall('update_datasource', { dataSourceId: 5, dataPoints: [] })).rejects.toThrow(/would delete 1/);
        expect(mockClient.updateDataSource).not.toHaveBeenCalled();

        await handlers.handleToolCall('update_datasource', { dataSourceId: 5, dataPoints: '[{"id":1,"alertExpr":"> 0"}]' });
        expect(mockClient.updateDataSource).toHaveBeenCalledWith(5, { dataPoints: [
          { id: 1, alertExpr: '> 0', name: 'a', rawDataFieldName: 'output' },
        ] });
      });

      it('builds alertExpr from structured time-of-day alertThresholds on update_datasource', async () => {
        mockClient.getDataSource.mockResolvedValue({ dataPoints: [{ id: 1, name: 'a', rawDataFieldName: 'output' }] });
        mockClient.updateDataSource.mockReset();
        mockClient.updateDataSource.mockResolvedValue({ id: 5 });

        await handlers.handleToolCall('update_datasource', {
          dataSourceId: 5,
          dataPoints: [{
            id: 1,
            alertThresholds: [
              { window: { start: '06:30', end: '22:30' }, operator: '=', warn: 1, error: 2, critical: 3 },
              { window: { start: '00:00', end: '01:30' }, operator: '<', warn: 3, error: 2, critical: 1 },
            ],
            timezone: 'America/New_York',
          }],
        });
        expect(mockClient.updateDataSource).toHaveBeenCalledWith(5, { dataPoints: [
          { id: 1, name: 'a', rawDataFieldName: 'output', alertExpr: '( 06:30 22:30 ) = 1 2 3 , ( 00:00 01:30 ) < 3 2 1 timezone=America/New_York' },
        ] });

        mockClient.updateDataSource.mockClear();
        await expect(handlers.handleToolCall('update_datasource', {
          dataSourceId: 5, dataPoints: [{ id: 1, alertThresholds: [{ window: { start: '6am', end: '22:30' }, operator: '>', warn: 1 }] }],
        })).rejects.toThrow(/HH:mm/);
        await expect(handlers.handleToolCall('update_datasource', {
          dataSourceId: 5, dataPoints: [{ id: 1, alertThresholds: [{ window: { start: '06:30', end: '22:30' }, operator: '>', warn: 1 }], timezone: 'Nowhere/Land' }],
        })).rejects.toThrow(/IANA/);
        expect(mockClient.updateDataSource).not.toHaveBeenCalled();
      });

      it('lets new datapoints be added next to all the saved ones', async () => {
        mockClient.getDataSource.mockResolvedValue({ dataPoints: [{ id: 1, name: 'a', rawDataFieldName: 'output' }] });
        mockClient.updateDataSource.mockReset();
        mockClient.updateDataSource.mockResolvedValue({ id: 5 });

        await handlers.handleToolCall('update_datasource', {
          dataSourceId: 5, dataPoints: [{ id: 1 }, { name: 'extra', rawDataFieldName: 'output' }],
        });

        expect(mockClient.updateDataSource).toHaveBeenCalledWith(5, { dataPoints: [
          { id: 1, name: 'a', rawDataFieldName: 'output' },
          { name: 'extra', rawDataFieldName: 'output' },
        ] });
      });

      it('goes ahead with allowDatapointRemoval and does not send that flag to LogicMonitor', async () => {
        mockClient.getDataSource.mockResolvedValue({ dataPoints: [{ id: 1, name: 'a' }, { id: 2, name: 'b', rawDataFieldName: 'output' }] });
        mockClient.updateDataSource.mockReset();
        mockClient.updateDataSource.mockResolvedValue({ id: 5 });

        await handlers.handleToolCall('update_datasource', {
          dataSourceId: 5, allowDatapointRemoval: 'true', dataPoints: [{ id: 2 }],
        });

        expect(mockClient.updateDataSource).toHaveBeenCalledWith(5, { dataPoints: [{ id: 2, name: 'b', rawDataFieldName: 'output' }] });
      });

      it('refuses when the saved datapoints cannot be read, unless removal is allowed', async () => {
        mockClient.getDataSource.mockRejectedValue(new Error('boom'));
        mockClient.updateDataSource.mockReset();
        mockClient.updateDataSource.mockResolvedValue({ id: 5 });

        await expect(handlers.handleToolCall('update_datasource', {
          dataSourceId: 5, dataPoints: [{ id: 1, name: 'a' }],
        })).rejects.toThrow(/Could not read the saved datapoints.*boom/);
        expect(mockClient.updateDataSource).not.toHaveBeenCalled();

        await handlers.handleToolCall('update_datasource', {
          dataSourceId: 5, allowDatapointRemoval: true, dataPoints: [{ id: 1, name: 'a' }],
        });
        expect(mockClient.updateDataSource).toHaveBeenCalledWith(5, { dataPoints: [{ id: 1, name: 'a' }] });
      });
    });

    describe('create/update_datasource defaults', () => {
      it('fills in the script discriminator and discovery defaults on create', async () => {
        mockClient.createDataSource.mockResolvedValue({ id: 5 });
        await handlers.handleToolCall('create_datasource', {
          name: 'B', displayName: 'B', collectMethod: 'batchscript', collectInterval: 300,
          collectorAttribute: { scriptType: 'embed', groovyScript: 'println 1' },
          enableAutoDiscovery: true,
          autoDiscoveryConfig: { instanceAutoGroupMethodParams: null, method: { groovyScript: 'println 2' } },
        });
        const body = mockClient.createDataSource.mock.calls[0][0];
        expect(body.collectorAttribute).toMatchObject({ name: 'batchscript', linuxScript: '', windowsCmdline: '' });
        expect(body.autoDiscoveryConfig).toEqual({
          instanceAutoGroupMethodParams: '',
          method: { groovyScript: 'println 2', name: 'ad_script', type: 'embeded' },
          filters: [],
        });
      });

      it('coerces useWildValueAsUUID sent as a string (some clients send booleans as strings)', async () => {
        mockClient.createDataSource.mockResolvedValue({ id: 5 });
        mockClient.updateDataSource.mockResolvedValue({ id: 5 });
        await handlers.handleToolCall('create_datasource', {
          name: 'B', displayName: 'B', collectMethod: 'script', collectInterval: 300,
          collectorAttribute: { groovyScript: 'x' }, useWildValueAsUUID: 'true',
        });
        expect(mockClient.createDataSource.mock.calls.at(-1)![0].useWildValueAsUUID).toBe(true);
        await handlers.handleToolCall('update_datasource', { dataSourceId: 5, useWildValueAsUUID: 'true' });
        expect(mockClient.updateDataSource).toHaveBeenLastCalledWith(5, { useWildValueAsUUID: true });
        await handlers.handleToolCall('update_datasource', { dataSourceId: 5, useWildValueAsUUID: 'false' });
        expect(mockClient.updateDataSource).toHaveBeenLastCalledWith(5, { useWildValueAsUUID: false });
      });

      it('rejects a malformed autoDiscoveryConfig before calling LogicMonitor', async () => {
        await expect(handlers.handleToolCall('create_datasource', {
          name: 'B', displayName: 'B', collectMethod: 'script', collectInterval: 300,
          collectorAttribute: { groovyScript: 'x' }, autoDiscoveryConfig: { instanceAutoGroupMethodParams: 3 },
        })).rejects.toThrow(/must be a string/);
        expect(mockClient.createDataSource).not.toHaveBeenCalled();
      });

      it('answers a refused instanceAutoGroupMethod with the accepted values', async () => {
        const refused = () => new LogicMonitorApiError('LogicMonitor API Error: 400', {
          status: 400, errorCode: 1400, errorMessage: 'invalid instance auto group method', path: '/setting/datasources/5',
        });
        mockClient.updateDataSource.mockRejectedValueOnce(refused());
        mockClient.createDataSource.mockRejectedValueOnce(refused());
        const calls = [
          handlers.handleToolCall('update_datasource', { dataSourceId: 5, autoDiscoveryConfig: { instanceAutoGroupMethod: 'property', instanceAutoGroupMethodParams: 'x' } }),
          handlers.handleToolCall('create_datasource', {
            name: 'B', displayName: 'B', collectMethod: 'script', collectInterval: 300,
            collectorAttribute: { groovyScript: 'x' }, autoDiscoveryConfig: { instanceAutoGroupMethod: 'property', instanceAutoGroupMethodParams: 'x' },
          }),
        ];
        for (const call of calls) {
          const error: any = await call.catch(e => e);
          expect(error).toBeInstanceOf(MCPError);
          expect(error.message).toBe('invalid instance auto group method');
          const hint = (error.suggestions ?? []).join(' ');
          for (const value of ['"none"', '"regex"', '"ilp"', 'instanceAutoGroupMethodParams']) expect(hint).toContain(value);
        }
      });

      it('does not blank scripts on update, and does not warn about a genuinely new datapoint', async () => {
        mockClient.updateDataSource.mockResolvedValue({ id: 5 });
        const result: any = await handlers.handleToolCall('update_datasource', {
          dataSourceId: 5, collectMethod: 'script', collectorAttribute: { groovyScript: 'y' }, dataPoints: [{ name: 'new' }],
        });
        expect(mockClient.updateDataSource).toHaveBeenCalledWith(5, expect.objectContaining({
          collectorAttribute: { groovyScript: 'y', name: 'script' },
        }));
        expect(result.warning).toBeUndefined();
      });

      describe('recreated-datapoint warning', () => {
        beforeEach(() => {
          mockClient.getDataSource.mockResolvedValue({ dataPoints: [{ id: 1, name: 'a' }] });
          mockClient.updateDataSource.mockReset();
          mockClient.updateDataSource.mockResolvedValue({ id: 5 });
        });

        it('does not warn when patchDataPoints adds a new datapoint', async () => {
          const result: any = await handlers.handleToolCall('update_datasource', {
            dataSourceId: 5, patchDataPoints: true, dataPoints: [{ name: 'added', rawDataFieldName: 'output' }],
          });
          expect(result.warning).toBeUndefined();
        });

        it('does not warn when patchDataPoints changes a saved datapoint by name', async () => {
          const result: any = await handlers.handleToolCall('update_datasource', {
            dataSourceId: 5, patchDataPoints: true, dataPoints: [{ name: 'a', alertExpr: '> 1' }],
          });
          expect(result.warning).toBeUndefined();
        });

        it('does not warn about a datapoint sent with its id', async () => {
          const result: any = await handlers.handleToolCall('update_datasource', {
            dataSourceId: 5, dataPoints: [{ id: 1, alertExpr: '> 1' }, { name: 'added' }],
          });
          expect(result.warning).toBeUndefined();
        });

        it('warns when a datapoint sent without an id replaces a saved one of the same name', async () => {
          const result: any = await handlers.handleToolCall('update_datasource', {
            dataSourceId: 5, allowDatapointRemoval: true, dataPoints: [{ name: 'a' }, { name: 'added' }],
          });
          expect(result.warning).toContain('1 datapoint(s) were sent without an "id" and replaced a saved datapoint of the same name');
        });

        it('counts every datapoint without an id when the saved list cannot be read', async () => {
          mockClient.getDataSource.mockRejectedValue(new Error('boom'));
          const result: any = await handlers.handleToolCall('update_datasource', {
            dataSourceId: 5, allowDatapointRemoval: true, dataPoints: [{ name: 'a' }, { name: 'added' }],
          });
          expect(result.warning).toContain('2 datapoint(s)');
        });
      });
    });

    describe('PowerShell DataSources', () => {
      it('create stores a PowerShell collection and discovery script the way the portal does', async () => {
        mockClient.createDataSource.mockResolvedValue({ id: 7 });
        await handlers.handleToolCall('create_datasource', {
          name: 'P', displayName: 'P', collectMethod: 'batchscript', collectInterval: 300,
          collectorAttribute: { scriptType: 'powershell', windowsScript: 'Write-Output "a.x=1"' },
          enableAutoDiscovery: true,
          autoDiscoveryConfig: { method: { winScript: 'Write-Output "a##a"', winCmdline: null, linuxScript: null, linuxCmdline: null } },
        });
        const body = mockClient.createDataSource.mock.calls.at(-1)![0];
        expect(body.collectorAttribute).toMatchObject({ name: 'batchscript', scriptType: 'powerShell', groovyScript: 'Write-Output "a.x=1"', windowsScript: '' });
        expect(body.autoDiscoveryConfig.method).toEqual({
          name: 'ad_script', type: 'powerShell', groovyScript: 'Write-Output "a##a"',
          winScript: '', winCmdline: '', linuxScript: '', linuxCmdline: '',
        });
      });

      it('create rejects a script that would be dropped instead of sending it', async () => {
        await expect(handlers.handleToolCall('create_datasource', {
          name: 'P', displayName: 'P', collectMethod: 'script', collectInterval: 300,
          collectorAttribute: { scriptType: 'powerShell', groovyScript: 'a', windowsScript: 'b' },
        })).rejects.toThrow(/both groovyScript and windowsScript/);
        expect(mockClient.createDataSource).not.toHaveBeenCalled();
      });

      it('update completes a partial collectorAttribute from the saved one', async () => {
        const saved = { name: 'script', groovyScript: 'old', scriptType: 'embed', windowsScript: '', windowsCmdline: '', linuxScript: '', linuxCmdline: '', properties: null, manualConnections: null };
        mockClient.getDataSource.mockResolvedValue({ collectorAttribute: saved } as any);
        mockClient.updateDataSource.mockResolvedValue({ id: 7 });
        await handlers.handleToolCall('update_datasource', {
          dataSourceId: 7, collectorAttribute: { scriptType: 'powershell', windowsScript: 'Write-Output 1' },
        });
        expect(mockClient.getDataSource).toHaveBeenCalledWith(7, { fields: 'collectorAttribute' });
        expect(mockClient.updateDataSource).toHaveBeenCalledWith(7, {
          collectorAttribute: { ...saved, scriptType: 'powerShell', groovyScript: 'Write-Output 1', windowsScript: '' },
        });
      });

      it('update is refused when the saved collectorAttribute cannot be read', async () => {
        mockClient.getDataSource.mockRejectedValue(new Error('boom'));
        await expect(handlers.handleToolCall('update_datasource', {
          dataSourceId: 7, collectorAttribute: { groovyScript: 'x' },
        })).rejects.toThrow(/Could not read the saved collectorAttribute/);
        expect(mockClient.updateDataSource).not.toHaveBeenCalled();
      });

      it('get_datasource_scripts reports the language as powershell', async () => {
        mockClient.getDataSource.mockResolvedValue({
          collectorAttribute: { scriptType: 'powerShell', groovyScript: 'Write-Output 1' },
        } as any);
        const result: any = await handlers.handleToolCall('get_datasource_scripts', { dataSourceId: 7 });
        expect(result.scripts[0]).toMatchObject({ field: 'groovyScript', language: 'powershell', scriptType: 'powerShell' });
      });

      it('test_datasource says it cannot run PowerShell and how to test instead', async () => {
        mockClient.getDevice.mockResolvedValue({ id: 9, preferredCollectorId: 3 } as any);
        mockClient.getCollector.mockResolvedValue({ id: 3, isDown: false } as any);
        mockClient.getDataSource.mockResolvedValue({
          collectMethod: 'script', collectorAttribute: { scriptType: 'powerShell', groovyScript: 'Write-Output 1' },
        } as any);
        await expect(handlers.handleToolCall('test_datasource', { dataSourceId: 7, deviceId: 9 }))
          .rejects.toThrow(/cannot run PowerShell.*execute_powershell_script.*get_resource_instance_data/s);
        expect(mockClient.executeDebugCommand).not.toHaveBeenCalled();
      });
    });

    describe('alert trigger and clear intervals', () => {
      it('get_datasource shows what the intervals mean in polls and minutes', async () => {
        mockClient.getDataSource.mockResolvedValue({
          id: 2, name: 'DS', collectInterval: 300,
          dataPoints: [{ id: 5, name: 'dp', alertExpr: '> 0', alertTransitionInterval: 1, alertClearTransitionInterval: 12 }],
        });
        const result: any = await handlers.handleToolCall('get_datasource', { dataSourceId: 2 });
        expect(result.dataPoints[0].alertIntervals).toBe(
          'trigger 1 = alerts after 2 consecutive polls (5 minutes); clear 12 = clears after 13 consecutive polls (60 minutes)',
        );
        const only: any = await handlers.handleToolCall('get_datasource', { dataSourceId: 2, datapointsOnly: true });
        expect(only.dataPoints[0].alertIntervals).toContain('trigger 1');
      });

      it('create_datasource warns when "> 0" has a trigger interval above 0, and not with 0', async () => {
        mockClient.createDataSource.mockResolvedValue({ id: 5 });
        const base = { name: 'B', displayName: 'B', collectMethod: 'script', collectInterval: 300, collectorAttribute: { groovyScript: 'x' } };
        const warned: any = await handlers.handleToolCall('create_datasource', {
          ...base, dataPoints: [{ name: 'Errors', alertExpr: '> 0', alertTransitionInterval: 1 }],
        });
        expect(warned.warning).toContain('Errors');
        expect(warned.warning).toContain('set alertTransitionInterval to 0');
        const clean: any = await handlers.handleToolCall('create_datasource', {
          ...base, dataPoints: [{ name: 'Errors', alertExpr: '> 0', alertTransitionInterval: 0 }],
        });
        expect(clean.warning).toBeUndefined();
      });

      it('update_datasource warns using the saved collect interval, and not with trigger 0', async () => {
        mockClient.getDataSource.mockImplementation(async (_id: number, opts: any) =>
          opts?.fields === 'collectInterval'
            ? { collectInterval: 300 }
            : { dataPoints: [{ id: 5, name: 'Errors', alertExpr: '> 0', alertTransitionInterval: 1 }] });
        mockClient.updateDataSource.mockResolvedValue({ id: 5 });
        const warned: any = await handlers.handleToolCall('update_datasource', {
          dataSourceId: 5, dataPoints: [{ id: 5, alertTransitionInterval: 2 }],
        });
        expect(warned.warning).toContain('3 consecutive violating polls');
        expect(warned.warning).toContain('10 minutes');
        const clean: any = await handlers.handleToolCall('update_datasource', {
          dataSourceId: 5, dataPoints: [{ id: 5, alertTransitionInterval: 0 }],
        });
        expect(clean.warning).toBeUndefined();
      });
    });

    describe('get_datasource datapointsOnly', () => {
      it('returns only the trimmed datapoints', async () => {
        mockClient.getDataSource.mockResolvedValue({
          id: 2, name: 'DS', dataPoints: [{ id: 5, name: 'dp', alertBody: 'long', postProcessorMethod: 'namevalue', postProcessorParam: 'x' }],
        });
        const result = await handlers.handleToolCall('get_datasource', { dataSourceId: 2, datapointsOnly: true });
        expect(mockClient.getDataSource).toHaveBeenCalledWith(2, { fields: 'id,name,collectInterval,dataPoints' });
        expect(result).toEqual({ id: 2, name: 'DS', dataPoints: [{ id: 5, name: 'dp', postProcessorMethod: 'namevalue', postProcessorParam: 'x' }] });
      });
    });

    describe('test_datasource', () => {
      const batchDs = {
        collectMethod: 'batchscript', hasMultiInstances: true, enableAutoDiscovery: true,
        collectorAttribute: { groovyScript: 'collect' },
        autoDiscoveryConfig: { method: { groovyScript: 'discover' } },
        dataPoints: [{ name: 'load', postProcessorMethod: 'namevalue', postProcessorParam: '##WILDVALUE##.load' }],
      };

      beforeEach(() => {
        mockClient.getDevice.mockResolvedValue({ id: 9, preferredCollectorId: 3 } as any);
        mockClient.getCollector.mockResolvedValue({ id: 3, description: 'c', isDown: false } as any);
        mockClient.executeDebugCommand.mockImplementation(async (cmd: string) =>
          ({ output: cmd.includes('discover') ? 'returns 0\na##A##d####\nb##B##d####\n' : 'returns 0\na.load=1\nb.load=2\n' }) as any);
      });

      it('runs discovery and collection on the preferred collector and shows values per instance', async () => {
        mockClient.getDataSource.mockResolvedValue(batchDs);
        const result: any = await handlers.handleToolCall('test_datasource', { dataSourceId: 1, deviceId: 9 });
        expect(mockClient.executeDebugCommand).toHaveBeenCalledWith(expect.stringMatching(/^!groovy hostId=9 \n/), 3);
        expect(result.results).toEqual([
          { instance: 'a', datapoints: [{ name: 'load', value: 1 }] },
          { instance: 'b', datapoints: [{ name: 'load', value: 2 }] },
        ]);
      });

      describe('many instances', () => {
        const names = Array.from({ length: 46 }, (_, i) => `inst${i}`);
        beforeEach(() => {
          mockClient.getDataSource.mockResolvedValue({
            ...batchDs,
            dataPoints: [...batchDs.dataPoints, { name: 'calc', postProcessorMethod: 'expression', postProcessorParam: 'load*2' }],
          } as any);
          mockClient.executeDebugCommand.mockImplementation(async (cmd: string) => ({
            output: cmd.includes('discover')
              ? 'returns 0\n' + names.map(n => `${n}##${n}##d####`).join('\n') + '\n'
              : 'returns 0\n' + names.filter(n => n !== 'inst30').map(n => `${n}.load=1`).join('\n') + '\n' + 'x'.repeat(5000),
          }) as any);
        });

        it('returns the first 5 instances, names the ones missing values and stays small', async () => {
          const result: any = await handlers.handleToolCall('test_datasource', { dataSourceId: 1, deviceId: 9 });
          expect(result.results).toHaveLength(5);
          expect(result.discovery.instances).toHaveLength(5);
          expect(result.discovery.instances[0].properties).toBeUndefined();
          expect(result.discovery.instanceCount).toBe(46);
          expect(result.instancesWithMissingValues).toEqual(['inst30']);
          // a post-processor that is not simulated is not a missing value
          expect(result.instancesWithMissingValues).not.toContain('inst1');
          expect(result.truncated).toBe(true);
          expect(result.truncationNote).toMatch(/46 instance/);
          expect(result.collection.outputCharsOmitted).toBeGreaterThan(0);
          expect(JSON.stringify(result, null, 2).length).toBeLessThan(20000);
        });

        it('honours maxInstances and verbose', async () => {
          const some: any = await handlers.handleToolCall('test_datasource', { dataSourceId: 1, deviceId: 9, maxInstances: 3 });
          expect(some.results).toHaveLength(3);
          const full: any = await handlers.handleToolCall('test_datasource', { dataSourceId: 1, deviceId: 9, verbose: 'true' });
          expect(full.results).toHaveLength(46);
          expect(full.truncated).toBeUndefined();
        });
      });

      it('fills an exitCode datapoint from the return value and does not simulate responseTime', async () => {
        mockClient.getDataSource.mockResolvedValue({
          collectMethod: 'script', hasMultiInstances: false,
          collectorAttribute: { groovyScript: 'collect' },
          dataPoints: [
            { name: 'm', postProcessorMethod: 'namevalue', postProcessorParam: 'm', rawDataFieldName: 'output' },
            { name: 'ExitCode', postProcessorMethod: 'none', postProcessorParam: '', rawDataFieldName: 'exitCode' },
            { name: 'ExecutionTimeInMS', postProcessorMethod: 'none', postProcessorParam: '', rawDataFieldName: 'responseTime' },
          ],
        } as any);
        mockClient.executeDebugCommand.mockResolvedValue({ output: 'returns 3\noutput:\nm=1\n' } as any);
        const result: any = await handlers.handleToolCall('test_datasource', { dataSourceId: 1, deviceId: 9 });
        const [m, exitCode, responseTime] = result.results[0].datapoints;
        expect(m).toEqual({ name: 'm', value: 1 });
        expect(exitCode).toEqual({ name: 'ExitCode', value: 3 });
        expect(responseTime.value).toBeUndefined();
        expect(responseTime.note).toContain('not simulated');
        expect(responseTime.note).toContain('milliseconds');
      });

      it('warns about datapoints saved without a rawDataFieldName', async () => {
        mockClient.getDataSource.mockResolvedValue(batchDs);
        const result: any = await handlers.handleToolCall('test_datasource', { dataSourceId: 1, deviceId: 9 });
        expect(result.warnings).toHaveLength(1);
        expect(result.warnings[0]).toContain('no rawDataFieldName (load)');

        mockClient.getDataSource.mockResolvedValue({
          ...batchDs, dataPoints: [{ ...batchDs.dataPoints[0], rawDataFieldName: 'output' }],
        });
        const clean: any = await handlers.handleToolCall('test_datasource', { dataSourceId: 1, deviceId: 9 });
        expect(clean.warnings).toBeUndefined();
      });

      it('evaluates a single-instance script', async () => {
        mockClient.getDataSource.mockResolvedValue({
          collectMethod: 'script', collectorAttribute: { groovyScript: 'collect' },
          dataPoints: [{ name: 'm', postProcessorMethod: 'namevalue', postProcessorParam: 'm' }],
        });
        mockClient.executeDebugCommand.mockResolvedValue({ output: 'm=5' } as any);
        const result: any = await handlers.handleToolCall('test_datasource', { dataSourceId: 1, deviceId: 9, collectorId: 4 });
        expect(mockClient.getCollector).toHaveBeenCalledWith(4, expect.anything());
        expect(result.results).toEqual([{ datapoints: [{ name: 'm', value: 5 }] }]);
      });

      it('reads "name: value" lines as well as "name=value"', async () => {
        mockClient.getDataSource.mockResolvedValue({
          collectMethod: 'script', collectorAttribute: { groovyScript: 'collect' },
          dataPoints: [{ name: 'd', postProcessorMethod: 'namevalue', postProcessorParam: '11.daysSinceLastUsedOn' }],
        });
        mockClient.executeDebugCommand.mockResolvedValue({ output: 'returns 0\n11.daysSinceLastUsedOn: 87\n' } as any);
        const result: any = await handlers.handleToolCall('test_datasource', { dataSourceId: 1, deviceId: 9 });
        expect(result.results).toEqual([{ datapoints: [{ name: 'd', value: 87 }] }]);
        expect(result.collection.returnValue).toBe(0);
      });

      it('shows the real console shape without its "returns" and "output:" lines, and names the return value', async () => {
        mockClient.getDataSource.mockResolvedValue({
          collectMethod: 'script', collectorAttribute: { groovyScript: 'collect' },
          dataPoints: [
            { name: 'd', postProcessorMethod: 'namevalue', postProcessorParam: 'a', rawDataFieldName: 'output' },
            { name: 'o', postProcessorMethod: 'namevalue', postProcessorParam: 'output', rawDataFieldName: 'output' },
          ],
        });
        // a script that ends in "def x = 5" and prints a=1: the console says "returns 5", which is no failure
        mockClient.executeDebugCommand.mockResolvedValue({ output: 'returns 5\noutput:\na=1\n' } as any);
        const result: any = await handlers.handleToolCall('test_datasource', { dataSourceId: 1, deviceId: 9 });
        expect(result.collection.output).toBe('a=1\n');
        expect(result.collection.returnValue).toBe(5);
        expect(result.collection.exitCode).toBeUndefined();
        expect(result.warnings).toBeUndefined();
        expect(result.results[0].datapoints[0]).toEqual({ name: 'd', value: 1 });
        expect(result.results[0].datapoints[1].value).toBeUndefined();
      });

      it('says so when a script prints nothing, with return value and error text', async () => {
        mockClient.getDataSource.mockResolvedValue({ ...batchDs, dataPoints: [{ ...batchDs.dataPoints[0], rawDataFieldName: 'output' }] });
        mockClient.executeDebugCommand.mockImplementation(async (cmd: string) =>
          (cmd.includes('discover') ? { output: 'returns 1\noutput:\n', stderr: 'boom' } : { output: 'returns 0\noutput:\n' }) as any);
        const result: any = await handlers.handleToolCall('test_datasource', { dataSourceId: 1, deviceId: 9 });
        expect(result.discovery).toMatchObject({ returnValue: 1, error: 'boom' });
        expect(result.warnings).toHaveLength(2);
        expect(result.warnings[0]).toMatch(/Active Discovery script printed nothing \(return value 1; error: boom\)/);
        expect(result.warnings[1]).toMatch(/Collection script printed nothing/);
      });

      it('refuses a collector that is down and a resource without one', async () => {
        mockClient.getCollector.mockResolvedValue({ id: 3, isDown: true } as any);
        await expect(handlers.handleToolCall('test_datasource', { dataSourceId: 1, deviceId: 9 })).rejects.toThrow(/is down/);
        mockClient.getDevice.mockResolvedValue({ id: 9 } as any);
        await expect(handlers.handleToolCall('test_datasource', { dataSourceId: 1, deviceId: 9 })).rejects.toThrow(/pass collectorId/);
        expect(mockClient.executeDebugCommand).not.toHaveBeenCalled();
      });

      it('rejects DataSources it cannot run', async () => {
        mockClient.getDataSource.mockResolvedValue({ collectMethod: 'snmp', collectorAttribute: {} });
        await expect(handlers.handleToolCall('test_datasource', { dataSourceId: 1, deviceId: 9 })).rejects.toThrow(/script or batchscript/);
      });
    });

    describe('missing required argument errors', () => {
      it('rejects a guessed "id" on delete_resource with a did-you-mean hint instead of an undefined path', async () => {
        await expect(handlers.handleToolCall('delete_resource', { id: 11025 }))
          .rejects.toThrow(/Unrecognized argument for delete_resource: id - did you mean "deviceId" or "deviceIds"\?/);
        expect(mockClient.deleteDevice).not.toHaveBeenCalled();
      });

      it('create_resource without preferredCollectorId names the argument', async () => {
        await expect(handlers.handleToolCall('create_resource', { displayName: 'a', name: '1.2.3.4' }))
          .rejects.toThrow(/Missing required argument for create_resource: preferredCollectorId/);
        expect(mockClient.createDevice).not.toHaveBeenCalled();
      });

      it('accepts a bare "id" for a tool with a single required *Id parameter', async () => {
        mockClient.getDataSource.mockResolvedValue({ id: 5, name: 'DS', dataPoints: [] } as any);
        await handlers.handleToolCall('get_datasource', { id: 5 });
        expect(mockClient.getDataSource).toHaveBeenCalledWith(5, { fields: undefined });
      });

      it('keeps "id" an error when several IDs are required', async () => {
        await expect(handlers.handleToolCall('get_datasource_graph', { id: 5, graphId: 1 })).rejects.toThrow(/Missing required argument for get_datasource_graph: dataSourceId/);
      });

      it('suggests the missing parameter when exactly one is missing and one was unrecognized', async () => {
        await expect(handlers.handleToolCall('update_resource_property', { resourceName: 1, propertyName: 'a', value: 'b' }))
          .rejects.toThrow(/\(unrecognized argument received: resourceName\) - did you mean "deviceId" instead of "resourceName"\?/);
      });

      it('does not suggest anything when two arguments were unrecognized', async () => {
        await expect(handlers.handleToolCall('update_resource_property', { foo: 1, bar: 2, propertyName: 'a', value: 'b' }))
          .rejects.not.toThrow(/did you mean/);
      });

      it('name the unrecognized arguments and the accepted parameters', async () => {
        await expect(handlers.handleToolCall('get_datasource', { name: 'x' })).rejects.toThrow(/unrecognized argument received: name/);
        await expect(handlers.handleToolCall('update_resource_property', { resourceName: 1, propertyName: 'a', value: 'b' }))
          .rejects.toThrow(/Missing required argument for update_resource_property: deviceId \(unrecognized argument received: resourceName\)/);
      });

      it('accepts the verified aliases hostId, datasourceId and group_id', async () => {
        mockClient.updateDeviceProperty.mockResolvedValue({});
        await handlers.handleToolCall('update_resource_property', { hostId: 1, propertyName: 'a', value: 'b' });
        expect(mockClient.updateDeviceProperty).toHaveBeenCalledWith(1, 'a', 'b');

        mockClient.getDataSource.mockResolvedValue({ id: 5, name: 'DS', dataPoints: [] } as any);
        await handlers.handleToolCall('get_datasource', { datasourceId: 5 });
        expect(mockClient.getDataSource).toHaveBeenCalledWith(5, { fields: undefined });

        mockClient.listDeviceGroupProperties.mockResolvedValue({ items: [] } as any);
        await handlers.handleToolCall('list_resource_group_properties', { group_id: 8 });
        expect(mockClient.listDeviceGroupProperties).toHaveBeenCalledWith(8, expect.anything());
      });
    });

    describe('concise write results (returnFull)', () => {
      const bigDataSource = () => ({
        id: 5,
        name: 'MyDS',
        description: 'updated',
        collectorAttribute: { name: 'batchscript', groovyScript: 'println "x"\n'.repeat(1000) },
        dataPoints: Array.from({ length: 10 }, (_, i) => ({ id: i, name: `dp${i}`, alertBody: 'b'.repeat(200) })),
      });

      it('shortens a large update result and lists what was left out', async () => {
        mockClient.updateDataSource.mockResolvedValue(bigDataSource());

        const result: any = await handlers.handleToolCall('update_datasource', { dataSourceId: 5, description: 'updated' });

        expect(result).toMatchObject({ id: 5, name: 'MyDS', description: 'updated' });
        expect(result.dataPoints).toBeUndefined();
        expect(result.omitted.dataPoints).toBe('array of 10');
        expect(result.note).toContain('returnFull');
      });

      it('returns the complete object when returnFull is true or the string "true"', async () => {
        mockClient.updateDataSource.mockResolvedValue(bigDataSource());

        for (const flag of [true, 'true']) {
          const result: any = await handlers.handleToolCall('update_datasource', { dataSourceId: 5, description: 'updated', returnFull: flag });
          expect(result.dataPoints).toHaveLength(10);
          expect(result.omitted).toBeUndefined();
        }
      });

      it('does not send returnFull to the API', async () => {
        mockClient.updateDataSource.mockResolvedValue({ id: 5 });

        await handlers.handleToolCall('update_datasource', { dataSourceId: 5, description: 'updated', returnFull: true });

        expect(mockClient.updateDataSource).toHaveBeenCalledWith(5, { description: 'updated' });
      });

      it('does not shorten results of read tools', async () => {
        mockClient.getDataSource = mockClient.getDataSource ?? jest.fn();
        const big = bigDataSource();
        mockClient.getDataSource.mockResolvedValue(big);
        const result: any = await handlers.handleToolCall('get_datasource', { dataSourceId: 5, fields: '*' });
        expect(result.omitted).toBeUndefined();
      });
    });

    describe('delete_datasource', () => {
      it('should delete a datasource by ID', async () => {
        mockClient.deleteDataSource.mockResolvedValue({});

        const result = await handlers.handleToolCall('delete_datasource', {
          dataSourceId: 5,
        });

        expect(mockClient.deleteDataSource).toHaveBeenCalledWith(5);
        expect(result).toEqual({});
      });
    });

    describe('list_resource_instances', () => {
      it('should list device datasource instances', async () => {
        const mockInstances = { items: [], total: 0 };
        mockClient.listDeviceDataSourceInstances.mockResolvedValue(mockInstances);

        const result = await handlers.handleToolCall('list_resource_instances', {
          deviceId: 1,
          deviceDataSourceId: 2,
        });

        expect(result).toEqual(mockInstances);
        expect(mockClient.listDeviceDataSourceInstances).toHaveBeenCalledWith(1, 2, {
          size: undefined,
          offset: undefined,
          filter: undefined,
          fields: undefined,
        });
      });
    });

    describe('list_resource_configs', () => {
      const NOW = 1794930000;
      let nowSpy: ReturnType<typeof jest.spyOn>;
      beforeEach(() => {
        nowSpy = jest.spyOn(Date, 'now').mockReturnValue(NOW * 1000);
        mockClient.getConfigSource.mockResolvedValue({ collectInterval: 3600 });
      });
      afterEach(() => nowSpy.mockRestore());

      const callWithIds = (extra: Record<string, any> = {}) => handlers.handleToolCall('list_resource_configs', {
        deviceId: 1, deviceDataSourceId: 2, instanceId: 3, ...extra,
      });

      it('lists config versions with the metadata fields by default and reports a fresh collection as ok', async () => {
        const versions = { items: [{ id: 'abc', version: 2 }], total: 1 };
        mockClient.listDeviceConfigSourceConfigs.mockResolvedValue(versions);
        mockClient.listDeviceDataSourceInstances.mockResolvedValue({
          items: [{ id: 3, dataSourceId: 9, lastCollectedTime: NOW - 600, lastUpdatedTime: NOW - 99999, alertStatus: 'none' }], total: 1,
        });

        const result = await callWithIds({ size: 5 });

        expect(result.items).toEqual(versions.items);
        expect(result.collection).toMatchObject({
          status: 'ok', secondsSinceCollected: 600, collectIntervalSeconds: 3600, alertStatus: 'none', lastCollectedTime: NOW - 600,
        });
        expect(result.collection.summary).toContain('10 minutes ago');
        expect(mockClient.listDeviceConfigSourceConfigs.mock.calls[0].slice(0, 3)).toEqual([1, 2, 3]);
        const params = mockClient.listDeviceConfigSourceConfigs.mock.calls[0][3]!;
        expect(params.size).toBe(5);
        expect(params.fields!.split(',')).toContain('pollTimestamp');
        expect(params.fields!.split(',')).not.toContain('config');
        expect(params.fields!.split(',')).not.toContain('deltaConfig');
        expect(mockClient.getConfigSource).toHaveBeenCalledWith(9, { fields: 'collectInterval' });
      });

      it('reports a collection older than twice the interval as overdue', async () => {
        mockClient.listDeviceConfigSourceConfigs.mockResolvedValue({ items: [], total: 0 });
        mockClient.listDeviceDataSourceInstances.mockResolvedValue({ items: [{ id: 3, dataSourceId: 9, lastCollectedTime: NOW - 3 * 3600 }], total: 1 });

        const result = await callWithIds();

        expect(result.collection.status).toBe('overdue');
        expect(result.collection.summary).toContain('3 hours ago');
      });

      it('reports an instance that never collected as never', async () => {
        mockClient.listDeviceConfigSourceConfigs.mockResolvedValue({ items: [], total: 0 });
        mockClient.listDeviceDataSourceInstances.mockResolvedValue({ items: [{ id: 3, dataSourceId: 9, lastCollectedTime: 0 }], total: 1 });

        expect((await callWithIds()).collection.status).toBe('never');
      });

      it('does not report never when lastCollectedTime is 0 but config versions exist', async () => {
        mockClient.listDeviceConfigSourceConfigs.mockResolvedValue({ items: [{ id: 'abc', version: 1 }], total: 1 });
        mockClient.listDeviceDataSourceInstances.mockResolvedValue({ items: [{ id: 3, dataSourceId: 9, lastCollectedTime: 0 }], total: 1 });

        const result = await callWithIds();

        expect(result.collection.status).toBe('unknown');
        expect(result.collection.summary).toContain('stored config versions');
        expect(result.items).toHaveLength(1);
      });

      it('gives the age without a verdict when the collection interval cannot be read', async () => {
        mockClient.getConfigSource.mockRejectedValue(new Error('no access'));
        mockClient.listDeviceConfigSourceConfigs.mockResolvedValue({ items: [], total: 0 });
        mockClient.listDeviceDataSourceInstances.mockResolvedValue({ items: [{ id: 3, dataSourceId: 9, lastCollectedTime: NOW - 60 }], total: 1 });

        const result = await callWithIds();

        expect(result.collection.status).toBe('unknown');
        expect(result.collection.secondsSinceCollected).toBe(60);
      });

      it('looks the instance up from configSourceId and reports a resource without one as never', async () => {
        mockClient.listDeviceDataSources.mockResolvedValue({ items: [], total: 0 });

        const result = await handlers.handleToolCall('list_resource_configs', { deviceId: 1, configSourceId: 2629 });

        expect(mockClient.listDeviceDataSources).toHaveBeenCalledWith(1, expect.objectContaining({ filter: 'dataSourceId:2629' }));
        expect(result.items).toEqual([]);
        expect(result.collection.status).toBe('never');
        expect(result.collection.summary).toContain('no instance');
        expect(mockClient.listDeviceConfigSourceConfigs).not.toHaveBeenCalled();
      });

      it('finds the single instance from configSourceId', async () => {
        mockClient.listDeviceDataSources.mockResolvedValue({ items: [{ id: 77, dataSourceId: 2629 }], total: 1 });
        mockClient.listDeviceDataSourceInstances.mockResolvedValue({ items: [{ id: 88, dataSourceId: 2629, lastCollectedTime: NOW - 10 }], total: 1 });
        mockClient.listDeviceConfigSourceConfigs.mockResolvedValue({ items: [{ id: 'v1' }], total: 1 });

        const result = await handlers.handleToolCall('list_resource_configs', { deviceId: 1, configSourceId: 2629 });

        expect(mockClient.listDeviceConfigSourceConfigs.mock.calls[0].slice(0, 3)).toEqual([1, 77, 88]);
        expect(result.collection.status).toBe('ok');
      });

      it('asks for instanceId when configSourceId matches several instances', async () => {
        mockClient.listDeviceDataSources.mockResolvedValue({ items: [{ id: 77 }], total: 1 });
        mockClient.listDeviceDataSourceInstances.mockResolvedValue({ items: [{ id: 1 }, { id: 2 }], total: 2 });

        await expect(handlers.handleToolCall('list_resource_configs', { deviceId: 1, configSourceId: 2629 }))
          .rejects.toThrow(/pass instanceId/);
      });

      it('refuses a call with neither configSourceId nor both ids', async () => {
        await expect(handlers.handleToolCall('list_resource_configs', { deviceId: 1, deviceDataSourceId: 2 }))
          .rejects.toThrow(/configSourceId/);
      });

      it('passes the caller\'s fields through', async () => {
        mockClient.listDeviceConfigSourceConfigs.mockResolvedValue({ items: [], total: 0 });
        mockClient.listDeviceDataSourceInstances.mockResolvedValue({ items: [{ id: 3, dataSourceId: 9, lastCollectedTime: NOW }], total: 1 });

        await callWithIds({ fields: 'id,config' });

        expect(mockClient.listDeviceConfigSourceConfigs.mock.calls[0][3]!.fields).toBe('id,config');
      });
    });

    describe('get_resource_config', () => {
      it('gets one config version and passes the version id as a string', async () => {
        mockClient.listDeviceConfigSourceConfigs.mockResolvedValue({
          items: [{ id: 'zzz', pollTimestamp: 1 }, { id: 'abc', pollTimestamp: 1794841424624 }], total: 2,
        });
        mockClient.getDeviceConfigSourceConfig.mockResolvedValue({ id: 'abc', config: 'hostname x' });

        const result = await handlers.handleToolCall('get_resource_config', {
          deviceId: 1, deviceDataSourceId: 2, instanceId: 3, configId: 'abc',
        });

        expect(mockClient.getDeviceConfigSourceConfig).toHaveBeenCalledWith(1, 2, 3, 'abc', {
          format: undefined, startEpoch: 1794841424, fields: undefined,
        });
        expect(result).toEqual({ id: 'abc', config: 'hostname x' });
      });

      it('uses a caller-supplied startEpoch without looking the version up', async () => {
        mockClient.getDeviceConfigSourceConfig.mockResolvedValue({ id: 'abc' });

        await handlers.handleToolCall('get_resource_config', {
          deviceId: 1, deviceDataSourceId: 2, instanceId: 3, configId: 'abc', startEpoch: 1700000000,
        });

        expect(mockClient.listDeviceConfigSourceConfigs).not.toHaveBeenCalled();
        expect(mockClient.getDeviceConfigSourceConfig.mock.calls[0][4]).toMatchObject({ startEpoch: 1700000000 });
      });

      it('refuses an unknown version id and names list_resource_configs', async () => {
        mockClient.listDeviceConfigSourceConfigs.mockResolvedValue({ items: [{ id: 'zzz', pollTimestamp: 1 }], total: 1 });

        await expect(handlers.handleToolCall('get_resource_config', {
          deviceId: 1, deviceDataSourceId: 2, instanceId: 3, configId: 'nope',
        })).rejects.toThrow(/list_resource_configs/);
        expect(mockClient.getDeviceConfigSourceConfig).not.toHaveBeenCalled();
      });

      it('cuts a long config and a long diff and says so', async () => {
        mockClient.listDeviceConfigSourceConfigs.mockResolvedValue({ items: [{ id: 'abc', pollTimestamp: 5 }], total: 1 });
        mockClient.getDeviceConfigSourceConfig.mockResolvedValue({
          id: 'abc',
          config: 'x'.repeat(100),
          deltaConfig: [1, 2, 3, 4].map(rowNo => ({ rowNo, type: 'add', content: 'y' })),
        });

        const result = await handlers.handleToolCall('get_resource_config', {
          deviceId: 1, deviceDataSourceId: 2, instanceId: 3, configId: 'abc', maxChars: 10, maxDiffLines: 2,
        });

        expect(result.config).toHaveLength(10);
        expect(result.deltaConfig).toHaveLength(2);
        expect(result.truncated).toBe(true);
        expect(result.truncationNote).toContain('90 of 100 characters');
        expect(result.truncationNote).toContain('2 of 4 "deltaConfig" lines');
      });
    });

    describe('get_resource_instance_data', () => {
      it('should get device instance data', async () => {
        const mockData = { data: [], timestamps: [] };
        mockClient.getDeviceDataSourceInstanceData.mockResolvedValue(mockData);

        const result = await handlers.handleToolCall('get_resource_instance_data', {
          deviceId: 1,
          deviceDataSourceId: 2,
          instanceId: 3,
        });

        expect(result).toEqual(mockData);
        expect(mockClient.getDeviceDataSourceInstanceData).toHaveBeenCalledWith(1, 2, 3, {
          datapoints: undefined,
          start: undefined,
          end: undefined,
          format: undefined,
        });
      });

      it('should get device instance data with parameters', async () => {
        const mockData = { data: [], timestamps: [] };
        mockClient.getDeviceDataSourceInstanceData.mockResolvedValue(mockData);

        await handlers.handleToolCall('get_resource_instance_data', {
          deviceId: 1,
          deviceDataSourceId: 2,
          instanceId: 3,
          datapoints: 'metric1,metric2',
          start: 1234567890,
          end: 1234567900,
          format: 'json',
        });

        expect(mockClient.getDeviceDataSourceInstanceData).toHaveBeenCalledWith(1, 2, 3, {
          datapoints: 'metric1,metric2',
          start: 1234567890,
          end: 1234567900,
          format: 'json',
        });
      });

      it('should pass paging and summarize options through', async () => {
        mockClient.getDeviceDataSourceInstanceData.mockResolvedValue({});

        await handlers.handleToolCall('get_resource_instance_data', {
          deviceId: 1,
          deviceDataSourceId: 2,
          instanceId: 3,
          autoPaginate: true,
          maxPages: 4,
          summarize: true,
        });

        expect(mockClient.getDeviceDataSourceInstanceData).toHaveBeenCalledWith(1, 2, 3,
          expect.objectContaining({ autoPaginate: true, maxPages: 4, summarize: true }));
      });

      describe('empty results', () => {
        const empty = { dataPoints: ['a'], values: [], time: [], nextPageParams: '' };
        const call = () => handlers.handleToolCall('get_resource_instance_data', { deviceId: 1, deviceDataSourceId: 2, instanceId: 3 });

        it('hints that the instance never collected', async () => {
          mockClient.getDeviceDataSourceInstanceData.mockResolvedValue(empty);
          mockClient.listDeviceDataSourceInstances.mockResolvedValue({ items: [{ id: 3, lastCollectedTime: 0 }], total: 1 });
          mockClient.getDeviceDataSourceInstanceData.mockResolvedValueOnce(empty).mockResolvedValueOnce(empty);

          const result: any = await call();

          expect(result.hint).toMatch(/never collected.*five polls/s);
          expect(result.values).toEqual([]);
          expect(mockClient.listDeviceDataSourceInstances).toHaveBeenCalledWith(1, 2,
            expect.objectContaining({ filter: 'id:3' }));
        });

        it('hints at the last collection time when the instance has collected', async () => {
          mockClient.getDeviceDataSourceInstanceData.mockResolvedValue(empty);
          mockClient.listDeviceDataSourceInstances.mockResolvedValue({ items: [{ id: 3, lastCollectedTime: 1794930000 }], total: 1 });

          const result: any = await call();

          expect(result.hint).toContain('1794930000');
          expect(result.hint).toContain('window may have no samples');
        });

        it('does not claim never collected when lastCollectedTime is 0 but recent samples exist', async () => {
          mockClient.getDeviceDataSourceInstanceData
            .mockResolvedValueOnce(empty)
            .mockResolvedValueOnce({ dataPoints: ['a'], values: [[1]], time: [1796313737000] });
          mockClient.listDeviceDataSourceInstances.mockResolvedValue({ items: [{ id: 3, lastCollectedTime: 0 }], total: 1 });

          const result: any = await call();

          expect(result.hint).toContain('none in the requested start/end window');
          expect(result.hint).toContain('1796313737000');
          expect(result.hint).not.toContain('never collected');
        });

        it('hints for a summarized result with no samples', async () => {
          mockClient.getDeviceDataSourceInstanceData.mockResolvedValue({ samples: 0, datapoints: {} });
          mockClient.listDeviceDataSourceInstances.mockResolvedValue({ items: [{ id: 3, lastCollectedTime: 0 }], total: 1 });

          const result: any = await call();

          expect(result.hint).toContain('never collected');
        });

        it('still returns the empty result when the lookup fails', async () => {
          mockClient.getDeviceDataSourceInstanceData.mockResolvedValue(empty);
          mockClient.listDeviceDataSourceInstances.mockRejectedValue(new Error('boom'));

          const result: any = await call();

          expect(result).toEqual(empty);
        });

        it('adds no hint and does no lookup when samples are returned', async () => {
          const data = { dataPoints: ['a'], values: [[1]], time: [1794930000000], nextPageParams: '' };
          mockClient.getDeviceDataSourceInstanceData.mockResolvedValue(data);
          mockClient.listDeviceDataSourceInstances.mockClear();

          const result: any = await call();

          expect(result).toEqual(data);
          expect(mockClient.listDeviceDataSourceInstances).not.toHaveBeenCalled();
        });
      });

      it('should convert epoch milliseconds to seconds', async () => {
        mockClient.getDeviceDataSourceInstanceData.mockResolvedValue({});

        await handlers.handleToolCall('get_resource_instance_data', {
          deviceId: 1,
          deviceDataSourceId: 2,
          instanceId: 3,
          start: 1791494000123,
          end: 1791495000999,
        });

        expect(mockClient.getDeviceDataSourceInstanceData).toHaveBeenCalledWith(1, 2, 3,
          expect.objectContaining({ start: 1791494000, end: 1791495000 }));
      });
    });
  });

  describe('Device Group DataSources', () => {
    describe('list_resource_group_datasources', () => {
      it('should list datasources applied to a group', async () => {
        const mockResponse = {
          items: [{ dataSourceId: 34, dataSourceName: 'SSL_Certificates' }],
          total: 1,
        };
        mockClient.listDeviceGroupDataSources.mockResolvedValue(mockResponse);

        const result = await handlers.handleToolCall('list_resource_group_datasources', {
          groupId: 18,
        });

        expect(result).toEqual(mockResponse);
        expect(mockClient.listDeviceGroupDataSources).toHaveBeenCalledWith(18, {
          size: undefined,
          offset: undefined,
          filter: undefined,
          fields: undefined,
          autoPaginate: undefined,
        });
      });
    });

    describe('get_resource_group_datasource_thresholds', () => {
      it('should get group-level threshold overrides for a datasource', async () => {
        const mockSettings = {
          datasourceType: 'DS',
          dpConfig: [
            { dataPointId: 297, dataPointName: 'DaysRemaining', alertExpr: '', globalAlertExpr: '< 28 7 2' },
          ],
        };
        mockClient.getDeviceGroupDataSourceAlertSettings.mockResolvedValue(mockSettings);

        const result = await handlers.handleToolCall('get_resource_group_datasource_thresholds', {
          groupId: 18,
          dataSourceId: 34,
        });

        expect(result).toEqual(mockSettings);
        expect(mockClient.getDeviceGroupDataSourceAlertSettings).toHaveBeenCalledWith(18, 34);
      });
    });

    describe('group thresholds and alert intervals', () => {
      const settings = {
        dpConfig: [
          { dataPointId: 1, dataPointName: 'Errors', alertExpr: '', globalAlertExpr: '> 0', disableAlerting: false,
            alertTransitionInterval: -1, alertClearTransitionInterval: 12, alertForNoData: 1,
            globalAlertTransitionInterval: 1, globalAlertClearTransitionInterval: 0, globalAlertForNoData: 1 },
        ],
      };

      it('get shows the meaning of each interval, resolving inherited values to the global ones', async () => {
        mockClient.getDeviceGroupDataSourceAlertSettings.mockResolvedValue(settings);
        mockClient.getDataSource.mockResolvedValue({ collectInterval: 300 });
        const result: any = await handlers.handleToolCall('get_resource_group_datasource_thresholds', { groupId: 18, dataSourceId: 34 });
        expect(result.dpConfig[0].alertIntervals).toBe(
          'trigger 1 = alerts after 2 consecutive polls (5 minutes); clear 12 = clears after 13 consecutive polls (60 minutes)',
        );
        expect(mockClient.getDataSource).toHaveBeenCalledWith(34, { fields: 'collectInterval' });
      });

      it('get still works when the collect interval cannot be read', async () => {
        mockClient.getDeviceGroupDataSourceAlertSettings.mockResolvedValue(settings);
        mockClient.getDataSource.mockRejectedValue(new Error('boom'));
        const result: any = await handlers.handleToolCall('get_resource_group_datasource_thresholds', { groupId: 18, dataSourceId: 34 });
        expect(result.dpConfig[0].alertIntervals).toContain('trigger 1 = alerts after 2 consecutive polls;');
      });

      it('update warns when the effective "> 0" threshold has a trigger interval above 0', async () => {
        mockClient.getDeviceGroupDataSourceAlertSettings.mockResolvedValue(settings);
        mockClient.updateDeviceGroupDataSourceAlertSettings.mockResolvedValue({ dpConfig: [] });
        const result: any = await handlers.handleToolCall('update_resource_group_datasource_thresholds', {
          groupId: 18, dataSourceId: 34, dpConfig: [{ dataPointName: 'Errors', disableAlerting: false }],
        });
        expect(result.warning).toContain('Errors');
        expect(result.warning).toContain('set alertTransitionInterval to 0');
      });
    });

    describe('update_resource_group_datasource_thresholds', () => {
      // The write endpoint 400s if alertTransitionInterval/alertClearTransitionInterval/alertForNoData
      // are missing or -1 (the "inherited" value the read endpoint reports), so the handler fetches
      // current settings first and backfills them - callers only ever supply alertExpr/disableAlerting.
      const currentSettings = {
        datasourceType: 'DS',
        dpConfig: [
          {
            dataPointId: 297,
            dataPointName: 'DaysRemaining',
            alertExpr: '',
            disableAlerting: false,
            globalAlertExpr: '< 28 7 2',
            alertTransitionInterval: -1,
            alertClearTransitionInterval: -1,
            alertForNoData: -1,
            globalAlertTransitionInterval: 0,
            globalAlertClearTransitionInterval: 0,
            globalAlertForNoData: 1,
          },
          {
            dataPointId: 298,
            dataPointName: 'ChainLength',
            alertExpr: '',
            disableAlerting: false,
            globalAlertExpr: '',
            alertTransitionInterval: 5,
            alertClearTransitionInterval: 5,
            alertForNoData: 2,
            globalAlertTransitionInterval: 0,
            globalAlertClearTransitionInterval: 0,
            globalAlertForNoData: 1,
          },
        ],
      };

      it('should set a group-level threshold override omitting the critical level, backfilling required fields from the global defaults', async () => {
        mockClient.getDeviceGroupDataSourceAlertSettings.mockResolvedValue(currentSettings);
        mockClient.updateDeviceGroupDataSourceAlertSettings.mockResolvedValue({ datasourceType: 'DS', dpConfig: [] });

        await handlers.handleToolCall('update_resource_group_datasource_thresholds', {
          groupId: 18,
          dataSourceId: 34,
          dpConfig: [{ dataPointName: 'DaysRemaining', alertExpr: '< 28 7' }],
        });

        expect(mockClient.getDeviceGroupDataSourceAlertSettings).toHaveBeenCalledWith(18, 34);
        expect(mockClient.updateDeviceGroupDataSourceAlertSettings).toHaveBeenCalledWith(18, 34, [
          {
            dataPointId: 297,
            dataPointName: 'DaysRemaining',
            alertExpr: '< 28 7',
            disableAlerting: false,
            alertTransitionInterval: 0,
            alertClearTransitionInterval: 0,
            alertForNoData: 1,
          },
        ]);
      });

      it('builds a group override from alertThresholds', async () => {
        mockClient.getDeviceGroupDataSourceAlertSettings.mockResolvedValue(currentSettings);
        mockClient.updateDeviceGroupDataSourceAlertSettings.mockResolvedValue({ dpConfig: [] });

        await handlers.handleToolCall('update_resource_group_datasource_thresholds', {
          groupId: 18,
          dataSourceId: 34,
          dpConfig: [{
            dataPointName: 'DaysRemaining',
            alertThresholds: [{ window: { start: '06:45', end: '23:59' }, operator: '>', warn: 5400, error: 7200 }],
            timezone: 'America/New_York',
          }],
        });
        const sent = mockClient.updateDeviceGroupDataSourceAlertSettings.mock.calls[0][2][0];
        expect(sent.alertExpr).toBe('( 06:45 23:59 ) > 5400 7200 timezone=America/New_York');
        expect((sent as any).alertThresholds).toBeUndefined();
        expect((sent as any).timezone).toBeUndefined();
      });

      it('should preserve an existing non-default transition interval instead of resetting it to global', async () => {
        mockClient.getDeviceGroupDataSourceAlertSettings.mockResolvedValue(currentSettings);
        mockClient.updateDeviceGroupDataSourceAlertSettings.mockResolvedValue({ datasourceType: 'DS', dpConfig: [] });

        await handlers.handleToolCall('update_resource_group_datasource_thresholds', {
          groupId: 18,
          dataSourceId: 34,
          dpConfig: [{ dataPointId: 298, alertExpr: '> 5' }],
        });

        expect(mockClient.updateDeviceGroupDataSourceAlertSettings).toHaveBeenCalledWith(18, 34, [
          {
            dataPointId: 298,
            dataPointName: 'ChainLength',
            alertExpr: '> 5',
            disableAlerting: false,
            alertTransitionInterval: 5,
            alertClearTransitionInterval: 5,
            alertForNoData: 2,
          },
        ]);
      });

      it('should reject a datapoint that does not exist on the datasource', async () => {
        mockClient.getDeviceGroupDataSourceAlertSettings.mockResolvedValue(currentSettings);

        await expect(handlers.handleToolCall('update_resource_group_datasource_thresholds', {
          groupId: 18,
          dataSourceId: 34,
          dpConfig: [{ dataPointName: 'NoSuchDataPoint', alertExpr: '> 1' }],
        })).rejects.toThrow(MCPError);

        expect(mockClient.updateDeviceGroupDataSourceAlertSettings).not.toHaveBeenCalled();
      });
    });
  });

  describe('Dashboards', () => {
    describe('list_dashboards', () => {
      it('should list dashboards', async () => {
        const mockResponse = {
          items: [{ id: 1, name: 'test-dashboard' }],
          total: 1,
        };

        mockClient.listDashboards.mockResolvedValue(mockResponse);

        const result = await handlers.handleToolCall('list_dashboards', {});

        expect(result.items).toHaveLength(1);
      });
    });

    describe('get_dashboard', () => {
      it('should get dashboard by ID', async () => {
        const mockDashboard = { id: 1, name: 'test-dashboard' };
        mockClient.getDashboard.mockResolvedValue(mockDashboard);

        const result = await handlers.handleToolCall('get_dashboard', {
          dashboardId: 1,
        });

        expect(result).toEqual(mockDashboard);
      });
    });

    describe('export_dashboard and import_dashboard', () => {
      const exportFile = {
        type: 'dashboard', name: 'Santa', description: 'd',
        widgets: [
          { position: { col: 1, row: 1, sizex: 2, sizey: 3 }, config: { name: 'A', type: 'html', version: 2 } },
          { position: { col: 3, row: 1, sizex: 4, sizey: 3 }, config: { name: 'B', type: 'bigNumber', version: 2 } },
        ],
      };

      // import_dashboard lists the dashboard afterwards to make sure every widget it created is still there
      beforeEach(() => {
        mockClient.listWidgets.mockResolvedValue({ items: [{ id: 1 }, { id: 201 }, { id: 202 }] } as any);
      });

      it('export_dashboard returns the UI export shape with the layout inside each widget', async () => {
        mockClient.getDashboard.mockResolvedValue({ id: 9, name: 'Santa', widgetsConfig: { '11': { col: 1, row: 1, sizex: 2, sizey: 3 } } } as any);
        mockClient.listWidgets.mockResolvedValue({ items: [{ id: 11 }] } as any);
        mockClient.getWidget.mockResolvedValue({ id: 11, dashboardId: 9, name: 'A', type: 'html' } as any);

        const result: any = await handlers.handleToolCall('export_dashboard', { dashboardId: 9 });

        expect(mockClient.listWidgets).toHaveBeenCalledWith({ dashboardId: 9, size: 300, autoPaginate: true });
        expect(result.widgetCount).toBe(1);
        expect(result.dashboard.widgets[0]).toEqual({ position: { col: 1, row: 1, sizex: 2, sizey: 3 }, config: { name: 'A', type: 'html', version: 2 } });
      });

      it('export_dashboard writes a file, and refuses to replace one without overwrite', async () => {
        const dir = await fsp.mkdtemp(path.join(os.tmpdir(), 'dash-'));
        const filePath = path.join(dir, 'out.json');
        mockClient.getDashboard.mockResolvedValue({ id: 9, name: 'Santa', widgetsConfig: {} } as any);
        mockClient.listWidgets.mockResolvedValue({ items: [] } as any);

        const result: any = await handlers.handleToolCall('export_dashboard', { dashboardId: 9, filePath });
        expect(result.filePath).toBe(filePath);
        expect(JSON.parse(await fsp.readFile(filePath, 'utf-8')).name).toBe('Santa');
        await expect(handlers.handleToolCall('export_dashboard', { dashboardId: 9, filePath })).rejects.toThrow(/already exists/);
        await expect(handlers.handleToolCall('export_dashboard', { dashboardId: 9, filePath, overwrite: 'true' })).resolves.toBeDefined();
        await fsp.rm(dir, { recursive: true });
      });

      it.each(['relative.json', '/tmp/x.txt'])('export_dashboard and import_dashboard refuse the path %s', async (filePath) => {
        await expect(handlers.handleToolCall('export_dashboard', { dashboardId: 9, filePath })).rejects.toThrow(/absolute path ending in .json/);
        await expect(handlers.handleToolCall('import_dashboard', { filePath, groupId: 1 })).rejects.toThrow(/absolute path ending in .json/);
      });

      it('import_dashboard creates the dashboard and widgets, then sets the layout from the new widget ids', async () => {
        mockClient.createDashboard.mockResolvedValue({ id: 100 } as any);
        mockClient.createWidget.mockResolvedValueOnce({ id: 201 } as any).mockResolvedValueOnce({ id: 202 } as any);
        mockClient.updateDashboard.mockResolvedValue({} as any);

        const result: any = await handlers.handleToolCall('import_dashboard', { dashboard: exportFile, groupId: 562 });

        expect(mockClient.createDashboard).toHaveBeenCalledWith(expect.objectContaining({ name: 'Santa', groupId: 562, sharable: true }));
        expect(mockClient.createWidget).toHaveBeenNthCalledWith(1, { name: 'A', type: 'html', version: 2, dashboardId: 100 });
        expect(mockClient.updateDashboard).toHaveBeenCalledWith(100, {
          widgetsConfig: { '201': { col: 1, row: 1, sizex: 2, sizey: 3 }, '202': { col: 3, row: 1, sizex: 4, sizey: 3 } },
        });
        expect(result).toEqual({ imported: true, dashboardId: 100, groupId: 562, name: 'Santa', createdWidgets: 2, failedWidgets: [] });
      });

      it('import_dashboard reads JSON text, takes a new name, and finds the group by name', async () => {
        mockClient.listDashboardGroups.mockResolvedValue({ items: [{ id: 77, name: 'WEE' }] } as any);
        mockClient.createDashboard.mockResolvedValue({ id: 100 } as any);
        mockClient.createWidget.mockResolvedValue({ id: 1 } as any);

        await handlers.handleToolCall('import_dashboard', { dashboard: JSON.stringify(exportFile), groupName: 'WEE', name: 'Copy' });

        expect(mockClient.listDashboardGroups).toHaveBeenCalledWith(expect.objectContaining({ filter: 'name:"WEE"' }));
        expect(mockClient.createDashboard).toHaveBeenCalledWith(expect.objectContaining({ name: 'Copy', groupId: 77 }));
      });

      it('import_dashboard needs one source and one group, and names ambiguous groups', async () => {
        await expect(handlers.handleToolCall('import_dashboard', { groupId: 1 })).rejects.toThrow(/exactly one of dashboard/);
        await expect(handlers.handleToolCall('import_dashboard', { dashboard: exportFile })).rejects.toThrow(/groupId or groupName/);
        await expect(handlers.handleToolCall('import_dashboard', { dashboard: exportFile, groupId: 1, groupName: 'x' })).rejects.toThrow(/not both/);
        await expect(handlers.handleToolCall('import_dashboard', { dashboard: { name: 'x' }, groupId: 1 })).rejects.toThrow(/no widgets list/);
        mockClient.listDashboardGroups.mockResolvedValue({ items: [{ id: 1, name: 'WEE', fullPath: 'A/WEE' }, { id: 2, name: 'WEE', fullPath: 'B/WEE' }] } as any);
        await expect(handlers.handleToolCall('import_dashboard', { dashboard: exportFile, groupName: 'WEE' })).rejects.toThrow(/More than one.*A\/WEE \(1\).*B\/WEE \(2\)/);
        expect(mockClient.createDashboard).not.toHaveBeenCalled();
      });

      it('import_dashboard refuses a private dashboard in a folder', async () => {
        await expect(handlers.handleToolCall('import_dashboard', { dashboard: exportFile, groupId: 5, sharable: false })).rejects.toThrow(/public|sharable/i);
        expect(mockClient.createDashboard).not.toHaveBeenCalled();
      });

      it('import_dashboard deletes the new dashboard when a widget fails, and says which', async () => {
        mockClient.createDashboard.mockResolvedValue({ id: 100 } as any);
        mockClient.createWidget.mockResolvedValueOnce({ id: 201 } as any).mockRejectedValueOnce(new Error('bad datasource'));
        mockClient.deleteDashboard.mockResolvedValue({} as any);

        const result: any = await handlers.handleToolCall('import_dashboard', { dashboard: exportFile, groupId: 562 });

        expect(mockClient.deleteDashboard).toHaveBeenCalledWith(100);
        expect(mockClient.updateDashboard).not.toHaveBeenCalled();
        expect(result).toMatchObject({ imported: false, rolledBack: true, createdWidgets: 1, failedWidgets: [{ widget: 'B (bigNumber)', error: 'bad datasource' }] });
      });

      it('import_dashboard reports what LogicMonitor said about a failed widget', async () => {
        mockClient.createDashboard.mockResolvedValue({ id: 100 } as any);
        mockClient.createWidget.mockRejectedValue(new LogicMonitorApiError('LogicMonitor API Error: 400', { status: 400, errorCode: 1400, errorMessage: 'Unsupported widget type zzz', path: '/dashboard/widgets' }));
        mockClient.deleteDashboard.mockResolvedValue({} as any);

        const result: any = await handlers.handleToolCall('import_dashboard', { dashboard: exportFile, groupId: 562 });

        expect(result.failedWidgets[0].error).toBe('HTTP 400 Unsupported widget type zzz (LM Error 1400) [/dashboard/widgets]');
      });

      it('import_dashboard warns when a saved map id resolves to a different map on the target portal', async () => {
        const mapFile = {
          type: 'dashboard', name: 'Maps',
          widgets: [{ position: { col: 1, row: 1, sizex: 3, sizey: 3 }, config: { name: 'Team', type: 'savedMap', savedMapId: 2, savedMapName: 'SANTA', savedMapGroupName: 'WEE', version: 2 } }],
        };
        mockClient.createDashboard.mockResolvedValue({ id: 100 } as any);
        mockClient.createWidget.mockResolvedValue({ id: 201, savedMapName: 'RTT Lab Testing', savedMapGroupName: 'DF_Testing' } as any);
        mockClient.updateDashboard.mockResolvedValue({} as any);

        const result: any = await handlers.handleToolCall('import_dashboard', { dashboard: mapFile, groupId: 1 });

        expect(result.imported).toBe(true);
        expect(result.warnings).toHaveLength(1);
        expect(result.warnings[0]).toMatch(/"SANTA".*"WEE".*"RTT Lab Testing".*"DF_Testing".*saved map id 2/);
      });

      it('import_dashboard reads the saved map back when the create response lacks its name, and stays quiet when it matches', async () => {
        const mapFile = {
          type: 'dashboard', name: 'Maps',
          widgets: [{ position: { col: 1, row: 1, sizex: 3, sizey: 3 }, config: { name: 'Team', type: 'savedMap', savedMapId: 2, savedMapName: 'SANTA', savedMapGroupName: 'WEE', version: 2 } }],
        };
        mockClient.createDashboard.mockResolvedValue({ id: 100 } as any);
        mockClient.createWidget.mockResolvedValue({ id: 201 } as any);
        mockClient.getWidget.mockResolvedValue({ id: 201, savedMapName: 'SANTA', savedMapGroupName: 'WEE' } as any);
        mockClient.updateDashboard.mockResolvedValue({} as any);

        const result: any = await handlers.handleToolCall('import_dashboard', { dashboard: mapFile, groupId: 1 });

        expect(mockClient.getWidget).toHaveBeenCalledWith(201);
        expect(result).not.toHaveProperty('warnings');
      });

      describe('import_dashboard saved map probing', () => {
        const mapFile = {
          type: 'dashboard', name: 'Maps',
          widgets: [{ position: { col: 1, row: 1, sizex: 3, sizey: 3 }, config: { name: 'Team', type: 'savedMap', savedMapId: 2, savedMapName: 'SANTA', savedMapGroupName: 'WEE', version: 2 } }],
        };
        const other = { id: 201, savedMapName: 'RTT Lab Testing', savedMapGroupName: 'DF_Testing' };
        const notFound = () => new LogicMonitorApiError('missing', { status: 404, errorCode: 1404, path: '/dashboard/widgets/201' });
        beforeEach(() => {
          mockClient.createDashboard.mockResolvedValue({ id: 100 } as any);
          mockClient.createWidget.mockResolvedValue(other as any);
          mockClient.updateDashboard.mockResolvedValue({} as any);
        });

        it('re-points the widget at the map that matches and says which id', async () => {
          mockClient.updateWidget
            .mockResolvedValueOnce({ id: 201, savedMapName: 'test', savedMapGroupName: 'Ungrouped' } as any) // id 1 (id 2 is skipped)
            .mockResolvedValueOnce({ id: 201, savedMapName: 'SANTA', savedMapGroupName: 'WEE' } as any); // id 3
          const result: any = await handlers.handleToolCall('import_dashboard', { dashboard: mapFile, groupId: 1 });
          expect(mockClient.updateWidget.mock.calls.map((c: any) => c[1].savedMapId)).toEqual([1, 3]);
          expect(result).not.toHaveProperty('warnings');
          expect(result.savedMaps[0]).toMatch(/re-pointed at saved map id 3.*"SANTA".*"WEE".*2 id\(s\)/);
        });

        it('stops after a run of missing ids, restores the original id and warns with the count', async () => {
          mockClient.updateWidget.mockRejectedValue(notFound());
          mockClient.updateWidget.mockResolvedValueOnce({ id: 201, savedMapName: 'test', savedMapGroupName: 'Ungrouped' } as any);
          const result: any = await handlers.handleToolCall('import_dashboard', { dashboard: mapFile, groupId: 1 });
          // id 1 answers, ids 3..12 are 404 (10 in a row), then the original id 2 is restored
          expect(mockClient.updateWidget).toHaveBeenCalledTimes(12);
          expect(mockClient.updateWidget).toHaveBeenLastCalledWith(201, { savedMapId: 2 });
          expect(result.warnings[0]).toMatch(/after trying 11 id\(s\).*10 missing ids in a row.*left as LogicMonitor made it/);
        });

        it('stops at the probe cap when every id answers with another map', async () => {
          mockClient.updateWidget.mockResolvedValue({ id: 201, savedMapName: 'x', savedMapGroupName: 'y' } as any);
          const result: any = await handlers.handleToolCall('import_dashboard', { dashboard: mapFile, groupId: 1 });
          expect(result.warnings[0]).toMatch(/after trying 50 id\(s\).*the probe cap/);
        });

        it('makes no extra calls when the map already matches', async () => {
          mockClient.createWidget.mockResolvedValue({ id: 201, savedMapName: 'SANTA', savedMapGroupName: 'WEE' } as any);
          await handlers.handleToolCall('import_dashboard', { dashboard: mapFile, groupId: 1 });
          expect(mockClient.updateWidget).not.toHaveBeenCalled();
        });

        it('uses the first id when two maps share the name and group', async () => {
          mockClient.updateWidget.mockResolvedValue({ id: 201, savedMapName: 'SANTA', savedMapGroupName: 'WEE' } as any);
          const result: any = await handlers.handleToolCall('import_dashboard', { dashboard: mapFile, groupId: 1 });
          expect(mockClient.updateWidget).toHaveBeenCalledTimes(1);
          expect(result.savedMaps[0]).toMatch(/saved map id 1.*first id found was used/);
        });
      });

      it('import_dashboard treats a widget that is not on the dashboard afterwards as a failure and rolls back', async () => {
        mockClient.createDashboard.mockResolvedValue({ id: 100 } as any);
        mockClient.createWidget.mockResolvedValueOnce({ id: 201 } as any).mockResolvedValueOnce({ id: 202 } as any);
        mockClient.listWidgets.mockResolvedValue({ items: [{ id: 201 }] } as any);
        mockClient.deleteDashboard.mockResolvedValue({} as any);

        const result: any = await handlers.handleToolCall('import_dashboard', { dashboard: exportFile, groupId: 562 });

        expect(mockClient.listWidgets).toHaveBeenCalledWith({ dashboardId: 100, size: 300, autoPaginate: true });
        expect(mockClient.deleteDashboard).toHaveBeenCalledWith(100);
        expect(result).toMatchObject({ imported: false, rolledBack: true, createdWidgets: 1, failedWidgets: [{ widget: 'B', error: 'created, but it is not on the dashboard afterwards' }] });
      });

      it('import_dashboard keeps the partial dashboard with keepPartial', async () => {
        mockClient.createDashboard.mockResolvedValue({ id: 100 } as any);
        mockClient.createWidget.mockResolvedValueOnce({ id: 201 } as any).mockRejectedValueOnce(new Error('bad datasource'));
        mockClient.updateDashboard.mockResolvedValue({} as any);

        const result: any = await handlers.handleToolCall('import_dashboard', { dashboard: exportFile, groupId: 562, keepPartial: 'true' });

        expect(mockClient.deleteDashboard).not.toHaveBeenCalled();
        expect(mockClient.updateDashboard).toHaveBeenCalledWith(100, { widgetsConfig: { '201': { col: 1, row: 1, sizex: 2, sizey: 3 } } });
        expect(result).toMatchObject({ imported: false, dashboardId: 100, createdWidgets: 1 });
      });
    });

    describe('create_dashboard', () => {
      it('should create dashboard', async () => {
        const mockDashboard = { id: 1, name: 'new-dashboard' };
        mockClient.createDashboard.mockResolvedValue(mockDashboard);

        const result = await handlers.handleToolCall('create_dashboard', {
          name: 'new-dashboard',
        });

        expect(result).toEqual(mockDashboard);
        expect(mockClient.createDashboard).toHaveBeenCalledWith({
          name: 'new-dashboard',
        });
      });

      it('should create dashboard with optional properties', async () => {
        const mockDashboard = { id: 1, name: 'new-dashboard' };
        mockClient.createDashboard.mockResolvedValue(mockDashboard);

        await handlers.handleToolCall('create_dashboard', {
          name: 'new-dashboard',
          description: 'Test dashboard',
          groupId: 2,
          widgetsConfig: [],
        });

        expect(mockClient.createDashboard).toHaveBeenCalledWith({
          name: 'new-dashboard',
          description: 'Test dashboard',
          groupId: 2,
          widgetsConfig: [],
          sharable: true,
        });
      });

      it('makes a dashboard in a folder public, since a private one cannot be in a folder', async () => {
        mockClient.createDashboard.mockResolvedValue({ id: 1 });
        await handlers.handleToolCall('create_dashboard', { name: 'd', groupId: 28 });
        expect(mockClient.createDashboard).toHaveBeenLastCalledWith({ name: 'd', groupId: 28, sharable: true });
        await handlers.handleToolCall('create_dashboard', { name: 'd', groupId: 28, sharable: 'true' });
        expect(mockClient.createDashboard).toHaveBeenLastCalledWith({ name: 'd', groupId: 28, sharable: true });
      });

      it('rejects a private dashboard in a folder, but allows one in the root group', async () => {
        await expect(handlers.handleToolCall('create_dashboard', { name: 'd', groupId: 28, sharable: false })).rejects.toThrow(/must be public/);
        await expect(handlers.handleToolCall('create_dashboard', { name: 'd', groupId: 28, sharable: 'false' })).rejects.toThrow(/must be public/);
        expect(mockClient.createDashboard).not.toHaveBeenCalled();
        mockClient.createDashboard.mockResolvedValue({ id: 1 });
        await handlers.handleToolCall('create_dashboard', { name: 'd', groupId: 1, sharable: false });
        expect(mockClient.createDashboard).toHaveBeenLastCalledWith({ name: 'd', groupId: 1, sharable: false });
      });
    });

    describe('dashboard description limit', () => {
      it('accepts 255 characters and refuses 256 on create and update', async () => {
        mockClient.createDashboard.mockClear();
        mockClient.updateDashboard.mockClear();
        mockClient.createDashboard.mockResolvedValue({ id: 1 });
        mockClient.updateDashboard.mockResolvedValue({ id: 1 });
        await handlers.handleToolCall('create_dashboard', { name: 'd', description: 'a'.repeat(255) });
        await handlers.handleToolCall('update_dashboard', { dashboardId: 1, description: 'a'.repeat(255) });
        expect(mockClient.createDashboard).toHaveBeenCalledTimes(1);
        expect(mockClient.updateDashboard).toHaveBeenCalledTimes(1);
        await expect(handlers.handleToolCall('create_dashboard', { name: 'd', description: 'a'.repeat(256) })).rejects.toThrow(/256 characters.*at most 255/);
        await expect(handlers.handleToolCall('update_dashboard', { dashboardId: 1, description: 'a'.repeat(256) })).rejects.toThrow(/256 characters.*at most 255/);
        expect(mockClient.createDashboard).toHaveBeenCalledTimes(1);
        expect(mockClient.updateDashboard).toHaveBeenCalledTimes(1);
      });
    });

    describe('update_dashboard folder', () => {
      it('moves a public dashboard, or a private one when sharable:true is passed', async () => {
        mockClient.updateDashboard.mockResolvedValue({ id: 1 });
        mockClient.getDashboard.mockResolvedValue({ id: 1, sharable: true });
        await handlers.handleToolCall('update_dashboard', { dashboardId: 1, groupId: 28 });
        expect(mockClient.updateDashboard).toHaveBeenLastCalledWith(1, { groupId: 28 });
        await handlers.handleToolCall('update_dashboard', { dashboardId: 1, groupId: 28, sharable: 'true' });
        expect(mockClient.updateDashboard).toHaveBeenLastCalledWith(1, { groupId: 28, sharable: true });
      });

      it('explains instead of silently failing when a private dashboard is moved', async () => {
        mockClient.getDashboard.mockResolvedValue({ id: 1, sharable: false });
        mockClient.updateDashboard.mockClear();
        await expect(handlers.handleToolCall('update_dashboard', { dashboardId: 1, groupId: 28 })).rejects.toThrow(/is private.*sharable:true/);
        await expect(handlers.handleToolCall('update_dashboard', { dashboardId: 1, groupId: 28, sharable: false })).rejects.toThrow(/must be public/);
        expect(mockClient.updateDashboard).not.toHaveBeenCalled();
      });
    });

    describe('dashboard property filters', () => {
      const expected = {
        defaultDashboardFilterDetails: [
          { name: 'system.displayname', alias: '', type: 'RESOURCE_PROPERTY', label: '' },
          { name: 'auto.sdt.admin', alias: '', type: 'INSTANCE_PROPERTY', label: '' },
        ],
      };
      const list = [
        { name: 'system.displayname', type: 'RESOURCE_PROPERTY' },
        { name: 'auto.sdt.admin', type: 'INSTANCE_PROPERTY' },
      ];

      it('sends the list in the shape LogicMonitor stores, from a list, a JSON string or the stored object', async () => {
        mockClient.updateDashboard.mockResolvedValue({ id: 1 });
        for (const value of [list, JSON.stringify(list), expected]) {
          await handlers.handleToolCall('update_dashboard', { dashboardId: 1, defaultDashboardFilters: value });
          expect(mockClient.updateDashboard).toHaveBeenLastCalledWith(1, { defaultDashboardFilters: expected });
        }
      });

      it('sends them on create too', async () => {
        mockClient.createDashboard.mockResolvedValue({ id: 1 });
        await handlers.handleToolCall('create_dashboard', { name: 'd', defaultDashboardFilters: list });
        expect(mockClient.createDashboard).toHaveBeenLastCalledWith({ name: 'd', defaultDashboardFilters: expected });
      });

      it('rejects an entry without a valid type', async () => {
        await expect(
          handlers.handleToolCall('update_dashboard', { dashboardId: 1, defaultDashboardFilters: [{ name: 'x', type: 'DEVICE' }] })
        ).rejects.toThrow(/RESOURCE_PROPERTY or INSTANCE_PROPERTY/);
        await expect(
          handlers.handleToolCall('update_dashboard', { dashboardId: 1, defaultDashboardFilters: 'nope' })
        ).rejects.toThrow(/must be a list/);
      });
    });

    describe('update_dashboard', () => {
      it('should update dashboard', async () => {
        const mockDashboard = { id: 1, name: 'updated-dashboard' };
        mockClient.updateDashboard.mockResolvedValue(mockDashboard);

        const result = await handlers.handleToolCall('update_dashboard', {
          dashboardId: 1,
          name: 'updated-dashboard',
        });

        expect(result).toEqual(mockDashboard);
        expect(mockClient.updateDashboard).toHaveBeenCalledWith(1, {
          name: 'updated-dashboard',
        });
      });
    });

    describe('delete_dashboard', () => {
      it('should delete dashboard', async () => {
        mockClient.deleteDashboard.mockResolvedValue({});

        const result = await handlers.handleToolCall('delete_dashboard', {
          dashboardId: 1,
        });

        expect(result).toEqual({});
      });
    });

    describe('Deeplinks', () => {
      it('should generate dashboard deeplink', async () => {
        const mockDeeplink = {
          url: 'https://example.com/dashboard/1',
          dashboard: { id: 1, name: 'test' },
          groupPath: [],
        };
        mockClient.generateDashboardLink.mockResolvedValue(mockDeeplink);

        const result = await handlers.handleToolCall('generate_dashboard_link', {
          dashboardId: 1,
        });

        expect(result).toEqual(mockDeeplink);
      });

      it('should generate resource deeplink', async () => {
        const mockDeeplink = {
          url: 'https://example.com/device/1',
          device: { id: 1, displayName: 'test' },
          groupPath: [],
        };
        mockClient.generateResourceLink.mockResolvedValue(mockDeeplink);

        const result = await handlers.handleToolCall('generate_resource_link', {
          deviceId: 1,
        });

        expect(result).toEqual(mockDeeplink);
      });

      it('should generate alert deeplink', async () => {
        const mockDeeplink = {
          url: 'https://example.com/alert/1',
          alert: { id: 'alert1', severity: 'error' },
        };
        mockClient.generateAlertLink.mockResolvedValue(mockDeeplink);

        const result = await handlers.handleToolCall('generate_alert_link', {
          alertId: 'alert1',
        });

        expect(result).toEqual(mockDeeplink);
      });

      it('should generate website deeplink', async () => {
        const mockDeeplink = {
          url: 'https://example.com/website/1',
          website: { id: 1, name: 'test' },
          groupPath: [],
        };
        mockClient.generateWebsiteLink.mockResolvedValue(mockDeeplink);

        const result = await handlers.handleToolCall('generate_website_link', {
          websiteId: 1,
        });

        expect(result).toEqual(mockDeeplink);
      });
    });
  });

  describe('Widgets', () => {
    describe('widget name check', () => {
      it.each([',', ';', '*', '?', '`'])('create_widget refuses a name containing %s before calling LogicMonitor', async (character) => {
        mockClient.createWidget.mockReset();
        await expect(handlers.handleToolCall('create_widget', {
          dashboardId: 1, type: 'text', name: `Alerting${character} per portal`,
        })).rejects.toThrow(/does not allow in a widget name/);
        expect(mockClient.createWidget).not.toHaveBeenCalled();
      });

      it('create_widget names every refused character found, and checks a name sent in config too', async () => {
        mockClient.createWidget.mockReset();
        await expect(handlers.handleToolCall('create_widget', {
          dashboardId: 1, type: 'text', name: 'a,b;c',
        })).rejects.toThrow(/contains ",", ";"/);
        await expect(handlers.handleToolCall('create_widget', {
          dashboardId: 1, type: 'text', name: 'ok', config: { name: 'bad?' },
        })).rejects.toThrow(/bad\?/);
        expect(mockClient.createWidget).not.toHaveBeenCalled();
      });

      it('create_widget accepts other punctuation', async () => {
        mockClient.createWidget.mockReset();
        mockClient.createWidget.mockResolvedValue({ id: 1 } as any);
        await handlers.handleToolCall('create_widget', { dashboardId: 1, type: 'text', name: `A's "b" (c) & d: e/f #1 - 50%` });
        expect(mockClient.createWidget).toHaveBeenCalledTimes(1);
      });

      it.each([',', ';', '*', '?', '`'])('update_widget refuses a rename containing %s without calling LogicMonitor', async (character) => {
        mockClient.updateWidget.mockReset();
        await expect(handlers.handleToolCall('update_widget', {
          widgetId: 5, name: `New${character}name`,
        })).rejects.toThrow(/does not allow in a widget name/);
        expect(mockClient.updateWidget).not.toHaveBeenCalled();
      });

      describe('update_widget contentEdits', () => {
        const body = '<p>a</p>\n<p>a</p>\n<script>var m = {"&": "&"};</script>';
        beforeEach(() => {
          mockClient.updateWidget.mockReset();
          mockClient.getWidget.mockReset();
          mockClient.updateWidget.mockImplementation(async (_id: any, w: any) => ({ id: 5, type: 'text', content: w.content }) as any);
        });

        it('applies a single match and reports the count, not the content', async () => {
          mockClient.getWidget.mockResolvedValue({ type: 'text', content: body } as any);
          const result: any = await handlers.handleToolCall('update_widget', {
            widgetId: 5, contentEdits: [{ find: '{"&": "&"}', replace: '{"&": "&amp;"}' }],
          });
          expect(mockClient.updateWidget.mock.calls[0][1].content).toBe(body.replace('"&": "&"', '"&": "&amp;"'));
          expect(result.contentEdits).toEqual({ replacements: 1 });
          expect(result.content).toMatch(/characters/);
        });

        it('reports the save when LogicMonitor saved it but sent a cut-off response', async () => {
          mockClient.getWidget.mockImplementation(async (_id: any, opts: any) => (
            opts?.fields === 'type,content'
              ? { type: 'text', content: body }
              : { id: 5, type: 'text', content: body.replace('var m', 'let m') }) as any);
          mockClient.updateWidget.mockRejectedValue(new UnreadableResponseError('cut off', true));
          const result: any = await handlers.handleToolCall('update_widget', {
            widgetId: 5, contentEdits: [{ find: 'var m', replace: 'let m' }],
          });
          expect(result.id).toBe(5);
          expect(result.contentEdits).toEqual({ replacements: 1 });
        });

        it('keeps the error when the read-back content is not what was sent', async () => {
          mockClient.getWidget.mockImplementation(async () => ({ id: 5, type: 'text', content: body }) as any);
          mockClient.updateWidget.mockRejectedValue(new UnreadableResponseError('cut off', true));
          await expect(handlers.handleToolCall('update_widget', {
            widgetId: 5, contentEdits: [{ find: 'var m', replace: 'let m' }],
          })).rejects.toThrow(/cut off/);
        });

        it('returns the content with returnFull', async () => {
          mockClient.getWidget.mockResolvedValue({ type: 'text', content: body } as any);
          const result: any = await handlers.handleToolCall('update_widget', {
            widgetId: 5, contentEdits: [{ find: 'var m', replace: 'let m' }], returnFull: true,
          });
          expect(result.content).toContain('let m');
        });

        it('refuses no match, changing nothing', async () => {
          mockClient.getWidget.mockResolvedValue({ type: 'text', content: body } as any);
          await expect(handlers.handleToolCall('update_widget', {
            widgetId: 5, contentEdits: [{ find: 'nope', replace: 'x' }],
          })).rejects.toThrow(/0 matches/);
          expect(mockClient.updateWidget).not.toHaveBeenCalled();
        });

        it('refuses several matches, naming the count, unless replaceAll', async () => {
          mockClient.getWidget.mockResolvedValue({ type: 'text', content: body } as any);
          await expect(handlers.handleToolCall('update_widget', {
            widgetId: 5, contentEdits: [{ find: '<p>a</p>', replace: '<p>b</p>' }],
          })).rejects.toThrow(/matches 2 times/);
          expect(mockClient.updateWidget).not.toHaveBeenCalled();
          const result: any = await handlers.handleToolCall('update_widget', {
            widgetId: 5, contentEdits: JSON.stringify([{ find: '<p>a</p>', replace: '<p>b</p>', replaceAll: 'true' }]),
          });
          expect(mockClient.updateWidget.mock.calls[0][1].content).toBe(body.split('<p>a</p>').join('<p>b</p>'));
          expect(result.contentEdits).toEqual({ replacements: 2 });
        });

        it('refuses a non-text widget and a call that also sends config.content', async () => {
          mockClient.getWidget.mockResolvedValue({ type: 'gauge' } as any);
          await expect(handlers.handleToolCall('update_widget', {
            widgetId: 5, contentEdits: [{ find: 'a', replace: 'b' }],
          })).rejects.toThrow(/only applies to text widgets/);
          await expect(handlers.handleToolCall('update_widget', {
            widgetId: 5, config: { content: 'x' }, contentEdits: [{ find: 'a', replace: 'b' }],
          })).rejects.toThrow(/not both/);
          expect(mockClient.updateWidget).not.toHaveBeenCalled();
        });
      });

      it('update_widget accepts a clean rename and an update with no name', async () => {
        mockClient.updateWidget.mockReset();
        mockClient.updateWidget.mockResolvedValue({ id: 5 } as any);
        await handlers.handleToolCall('update_widget', { widgetId: 5, name: 'Clean name' });
        await handlers.handleToolCall('update_widget', { widgetId: 5, description: 'd' });
        expect(mockClient.updateWidget).toHaveBeenCalledTimes(2);
      });
    });

    describe('list_widgets', () => {
      it('should list widgets', async () => {
        const mockResponse = {
          items: [{ id: 1, name: 'test-widget', type: 'html' }],
          total: 1,
        };

        mockClient.listWidgets.mockResolvedValue(mockResponse);

        const result = await handlers.handleToolCall('list_widgets', {});

        expect(result.items).toHaveLength(1);
      });

      it('should list widgets scoped to a dashboard', async () => {
        const mockResponse = {
          items: [{ id: 1, name: 'test-widget', type: 'html', dashboardId: 5 }],
          total: 1,
        };

        mockClient.listWidgets.mockResolvedValue(mockResponse);

        await handlers.handleToolCall('list_widgets', { dashboardId: 5 });

        expect(mockClient.listWidgets).toHaveBeenCalledWith(
          expect.objectContaining({ dashboardId: 5 }),
        );
      });
    });

    describe('get_widget', () => {
      it('should get widget by ID', async () => {
        const mockWidget = { id: 1, name: 'test-widget', type: 'html' };
        mockClient.getWidget.mockResolvedValue(mockWidget);

        const result = await handlers.handleToolCall('get_widget', {
          widgetId: 1,
        });

        expect(result).toEqual(mockWidget);
      });

      it('requests the top-level field of a dot path and keeps only the nested keys', async () => {
        mockClient.getWidget.mockResolvedValue({ id: 1, dataPoints: [{ id: 5, name: 'a', x: 1 }] } as any);
        const result = await handlers.handleToolCall('get_widget', { widgetId: 1, fields: 'dataPoints.name' });
        expect(mockClient.getWidget).toHaveBeenCalledWith(1, { fields: 'dataPoints' });
        expect(result).toEqual({ dataPoints: [{ name: 'a' }] });
      });
    });

    describe('create_widget', () => {
      it('should create widget', async () => {
        const mockWidget = { id: 1, name: 'new-widget', type: 'html', dashboardId: 5 };
        mockClient.createWidget.mockResolvedValue(mockWidget);

        const result = await handlers.handleToolCall('create_widget', {
          dashboardId: 5,
          name: 'new-widget',
          type: 'html',
        });

        expect(result).toEqual(mockWidget);
        expect(mockClient.createWidget).toHaveBeenCalledWith({
          dashboardId: 5,
          name: 'new-widget',
          type: 'html',
        });
      });

      it('should merge type-specific config into the widget payload', async () => {
        const mockWidget = { id: 1, name: 'new-widget', type: 'html' };
        mockClient.createWidget.mockResolvedValue(mockWidget);

        await handlers.handleToolCall('create_widget', {
          dashboardId: 5,
          name: 'new-widget',
          type: 'html',
          config: { html: '<div>hi</div>' },
        });

        expect(mockClient.createWidget).toHaveBeenCalledWith({
          dashboardId: 5,
          name: 'new-widget',
          type: 'html',
          html: '<div>hi</div>',
        });
      });
    });

    describe('savedMap savedMapId', () => {
      it('creates a savedMap widget with savedMapId', async () => {
        mockClient.createWidget.mockClear();
        mockClient.createWidget.mockResolvedValue({ id: 1 });
        for (const savedMapId of [2, '2']) {
          await handlers.handleToolCall('create_widget', { dashboardId: 5, name: 'm', type: 'savedMap', config: { savedMapId } });
        }
        expect(mockClient.createWidget).toHaveBeenCalledTimes(2);
        expect(mockClient.createWidget).toHaveBeenCalledWith({ dashboardId: 5, name: 'm', type: 'savedMap', savedMapId: 2 });
      });

      it('refuses a savedMap widget without savedMapId, naming the field and flagging mapId', async () => {
        mockClient.createWidget.mockClear();
        await expect(handlers.handleToolCall('create_widget', { dashboardId: 5, name: 'm', type: 'savedMap', config: { mapId: 2 } }))
          .rejects.toThrow(/savedMapId.*"mapId" is not a widget field/s);
        await expect(handlers.handleToolCall('create_widget', { dashboardId: 5, name: 'm', type: 'savedMap' }))
          .rejects.toThrow(/needs config\.savedMapId/);
        await expect(handlers.handleToolCall('create_widget', { dashboardId: 5, name: 'm', type: 'savedMap', config: { savedMapId: 'abc' } }))
          .rejects.toThrow(/needs config\.savedMapId/);
        expect(mockClient.createWidget).not.toHaveBeenCalled();
      });

      it('does not ask other widget types for savedMapId', async () => {
        mockClient.createWidget.mockResolvedValue({ id: 1 });
        await handlers.handleToolCall('create_widget', { dashboardId: 5, name: 't', type: 'noc', config: { mapId: 2 } });
        expect(mockClient.createWidget).toHaveBeenCalled();
      });

      it('on update, refuses mapId for a savedMap widget but leaves a rename alone', async () => {
        mockClient.updateWidget.mockClear();
        mockClient.getWidget.mockResolvedValue({ type: 'savedMap' });
        await expect(handlers.handleToolCall('update_widget', { widgetId: 7, config: { mapId: 3 } })).rejects.toThrow(/savedMapId/);
        expect(mockClient.updateWidget).not.toHaveBeenCalled();
        mockClient.updateWidget.mockResolvedValue({ id: 7 });
        await handlers.handleToolCall('update_widget', { widgetId: 7, name: 'renamed' });
        await handlers.handleToolCall('update_widget', { widgetId: 7, config: { savedMapId: 3 } });
        expect(mockClient.updateWidget).toHaveBeenCalledTimes(2);
      });
    });

    describe('dynamicTable topX', () => {
      it('creates a dynamic table with topX -1 or up to 25', async () => {
        mockClient.createWidget.mockResolvedValue({ id: 1 });
        for (const topX of [-1, 1, 25, '-1']) {
          await handlers.handleToolCall('create_widget', { dashboardId: 5, name: 't', type: 'dynamicTable', config: { topX } });
        }
        expect(mockClient.createWidget).toHaveBeenCalledTimes(4);
      });

      it('refuses other topX values for a dynamic table, pointing at -1', async () => {
        mockClient.createWidget.mockClear();
        for (const topX of [26, 50, 1000, 0, -2, '100']) {
          await expect(handlers.handleToolCall('create_widget', { dashboardId: 5, name: 't', type: 'dynamicTable', config: { topX } }))
            .rejects.toThrow(/Use -1 to list all rows/);
        }
        expect(mockClient.createWidget).not.toHaveBeenCalled();
      });

      it('does not limit topX on other widget types', async () => {
        mockClient.createWidget.mockResolvedValue({ id: 1 });
        await handlers.handleToolCall('create_widget', { dashboardId: 5, name: 't', type: 'noc', config: { topX: 50 } });
        expect(mockClient.createWidget).toHaveBeenCalled();
      });

      it('on update, looks up the widget type and refuses a bad topX only for a dynamic table', async () => {
        mockClient.updateWidget.mockClear();
        mockClient.getWidget.mockResolvedValue({ type: 'dynamicTable' });
        await expect(handlers.handleToolCall('update_widget', { widgetId: 7, config: { topX: 50 } })).rejects.toThrow(/Use -1 to list all rows/);
        expect(mockClient.updateWidget).not.toHaveBeenCalled();
        mockClient.updateWidget.mockResolvedValue({ id: 7 });
        await handlers.handleToolCall('update_widget', { widgetId: 7, config: { topX: -1 } });
        mockClient.getWidget.mockResolvedValue({ type: 'noc' });
        await handlers.handleToolCall('update_widget', { widgetId: 7, config: { topX: 50 } });
        expect(mockClient.updateWidget).toHaveBeenCalledTimes(2);
      });
    });

    describe('update_widget', () => {
      it('should update widget', async () => {
        const mockWidget = { id: 1, name: 'updated-widget' };
        mockClient.updateWidget.mockResolvedValue(mockWidget);

        const result = await handlers.handleToolCall('update_widget', {
          widgetId: 1,
          name: 'updated-widget',
        });

        expect(result).toEqual(mockWidget);
        expect(mockClient.updateWidget).toHaveBeenCalledWith(1, {
          name: 'updated-widget',
        });
      });
    });

    describe('gauge colorThresholds', () => {
      const full = [
        { relation: '<=', threshold: 80, level: 2 },
        { relation: '<=', threshold: 50, level: 3 },
        { relation: '<=', threshold: 40, level: 4 },
      ];

      it('update_widget sends a gauge with all three levels, looking the type up when it is not given', async () => {
        mockClient.getWidget.mockResolvedValue({ type: 'gauge' });
        mockClient.updateWidget.mockResolvedValue({ id: 7 });

        await handlers.handleToolCall('update_widget', { widgetId: 7, colorThresholds: full });

        expect(mockClient.updateWidget).toHaveBeenCalledWith(7, { colorThresholds: full });
      });

      it('update_widget refuses a gauge with levels missing, naming them, and changes nothing', async () => {
        mockClient.getWidget.mockResolvedValue({ type: 'gauge' });
        mockClient.updateWidget.mockReset();

        await expect(handlers.handleToolCall('update_widget', {
          widgetId: 7, colorThresholds: [{ relation: '<=', threshold: 80, level: 2 }],
        })).rejects.toThrow(/missing level 3, 4/);
        await expect(handlers.handleToolCall('update_widget', {
          widgetId: 7, colorThresholds: '[{"relation":"<=","threshold":50,"level":3}]',
        })).rejects.toThrow(/missing level 2, 4/);
        expect(mockClient.updateWidget).not.toHaveBeenCalled();
      });

      it('update_widget leaves colorThresholds of other widget types alone', async () => {
        mockClient.getWidget.mockResolvedValue({ type: 'bigNumber' });
        mockClient.updateWidget.mockResolvedValue({ id: 8 });

        await handlers.handleToolCall('update_widget', { widgetId: 8, colorThresholds: [{ relation: '>', threshold: 0, level: 3 }] });

        expect(mockClient.updateWidget).toHaveBeenCalledWith(8, { colorThresholds: [{ relation: '>', threshold: 0, level: 3 }] });
      });

      it('create_widget refuses a partial gauge list and accepts a full one', async () => {
        mockClient.createWidget.mockReset();
        mockClient.createWidget.mockResolvedValue({ id: 9 });

        await expect(handlers.handleToolCall('create_widget', {
          name: 'g', type: 'gauge', dashboardId: 1, colorThresholds: [{ relation: '>', threshold: 0, level: 3 }],
        })).rejects.toThrow(/missing level 2, 4/);
        expect(mockClient.createWidget).not.toHaveBeenCalled();

        await handlers.handleToolCall('create_widget', { name: 'g', type: 'gauge', dashboardId: 1, colorThresholds: full });
        expect(mockClient.createWidget).toHaveBeenCalledWith({ name: 'g', type: 'gauge', dashboardId: 1, colorThresholds: full });
      });
    });

    describe('gauge dataPoint.dataSeries', () => {
      const point = (dataSeries?: string) => ({ dataPointName: 'planDeliveredPercent', dataPointId: 1, aggregateFunction: 'SUM', ...(dataSeries === undefined ? {} : { dataSeries }) });

      it.each(['avg', 'last', 'sum', 'first', 'count', 'Average'])('create_widget refuses a gauge with dataSeries %s, naming the valid ones', async (value) => {
        mockClient.createWidget.mockReset();
        await expect(handlers.handleToolCall('create_widget', {
          name: 'g', type: 'gauge', dashboardId: 1, config: { dataPoint: point(value) },
        })).rejects.toThrow(/dataSeries must be one of average, max, min/);
        expect(mockClient.createWidget).not.toHaveBeenCalled();
      });

      it.each(['average', 'max', 'min'])('create_widget accepts dataSeries %s, also as a JSON string, and a dataPoint without one', async (value) => {
        mockClient.createWidget.mockReset();
        mockClient.createWidget.mockResolvedValue({ id: 9 });
        await handlers.handleToolCall('create_widget', { name: 'g', type: 'gauge', dashboardId: 1, config: { dataPoint: point(value) } });
        await handlers.handleToolCall('create_widget', { name: 'g', type: 'gauge', dashboardId: 1, config: { dataPoint: JSON.stringify(point(value)) } });
        await handlers.handleToolCall('create_widget', { name: 'g', type: 'gauge', dashboardId: 1, config: { dataPoint: point() } });
        expect(mockClient.createWidget).toHaveBeenCalledTimes(3);
      });

      it('create_widget leaves dataSeries of other widget types alone', async () => {
        mockClient.createWidget.mockReset();
        mockClient.createWidget.mockResolvedValue({ id: 9 });
        await handlers.handleToolCall('create_widget', { name: 'b', type: 'bigNumber', dashboardId: 1, config: { dataPoint: point('last') } });
        expect(mockClient.createWidget).toHaveBeenCalledTimes(1);
      });

      it('update_widget refuses a gauge dataSeries after looking the type up, and changes nothing', async () => {
        mockClient.updateWidget.mockReset();
        mockClient.getWidget.mockResolvedValue({ type: 'gauge' });
        await expect(handlers.handleToolCall('update_widget', { widgetId: 7, config: { dataPoint: point('avg') } })).rejects.toThrow(/dataSeries must be one of/);
        expect(mockClient.updateWidget).not.toHaveBeenCalled();
      });

      it('update_widget accepts a valid gauge dataSeries and any value on another widget type', async () => {
        mockClient.updateWidget.mockReset();
        mockClient.updateWidget.mockResolvedValue({ id: 7 });
        mockClient.getWidget.mockResolvedValue({ type: 'gauge' });
        await handlers.handleToolCall('update_widget', { widgetId: 7, config: { dataPoint: point('max') } });
        mockClient.getWidget.mockResolvedValue({ type: 'bigNumber' });
        await handlers.handleToolCall('update_widget', { widgetId: 8, config: { dataPoint: point('last') } });
        expect(mockClient.updateWidget).toHaveBeenCalledTimes(2);
      });
    });

    describe('find_widgets_using_datasource', () => {
      it('lists the widgets naming the text, searching every widget unless a dashboard is given', async () => {
        mockClient.listWidgets.mockResolvedValue({ total: 2, items: [
          { id: 1, name: 'A', type: 'alert', dashboardId: 9, filters: { dataSource: 'Old Name' } },
          { id: 2, name: 'B', type: 'alert', dashboardId: 9, filters: { dataSource: 'Other' } },
        ] });
        const result: any = await handlers.handleToolCall('find_widgets_using_datasource', { name: 'old name' });
        expect(mockClient.listWidgets).toHaveBeenLastCalledWith(expect.objectContaining({ dashboardId: undefined, autoPaginate: true }));
        expect(result).toMatchObject({ searched: 'old name', widgetsChecked: 2, count: 1 });
        expect(result.widgets[0]).toMatchObject({ widgetId: 1, dashboardId: 9, matchedIn: [{ path: 'filters.dataSource', value: 'Old Name' }] });
        await handlers.handleToolCall('find_widgets_using_datasource', { name: 'x', dashboardId: 124 });
        expect(mockClient.listWidgets).toHaveBeenLastCalledWith(expect.objectContaining({ dashboardId: 124 }));
      });

      it('requires a name', async () => {
        await expect(handlers.handleToolCall('find_widgets_using_datasource', { name: ' ' })).rejects.toThrow(/Missing required argument.*name/);
      });
    });

    describe('update_widget columns', () => {
      const displaySettings = {
        isShowAll: true,
        columns: [
          { columnKey: 'alert-value', visible: true },
          { columnKey: 'alert-static-threshold', visible: true },
        ],
      };

      it('applies the changes to the current column list and sends the whole displaySettings', async () => {
        mockClient.getWidget.mockResolvedValue({ displaySettings });
        mockClient.updateWidget.mockResolvedValue({ id: 5 });
        await handlers.handleToolCall('update_widget', {
          widgetId: 5,
          columns: [{ columnKey: 'alert-static-threshold', visible: false }, { token: 'auto.sdt.admin' }],
        });
        const sent = mockClient.updateWidget.mock.calls[mockClient.updateWidget.mock.calls.length - 1];
        expect(sent[0]).toBe(5);
        expect(sent[1].displaySettings.isShowAll).toBe(true);
        expect(sent[1].displaySettings.columns.map((c: any) => [c.columnKey, c.visible])).toEqual([
          ['alert-value', true],
          ['auto_sdt.admin', true],
          ['alert-static-threshold', false],
        ]);
      });

      it('accepts the list as a JSON string and rejects a widget without columns', async () => {
        mockClient.getWidget.mockResolvedValue({ displaySettings });
        mockClient.updateWidget.mockResolvedValue({ id: 5 });
        await handlers.handleToolCall('update_widget', { widgetId: 5, columns: '[{"columnKey":"alert-value","visible":false}]' });
        mockClient.getWidget.mockResolvedValue({ displaySettings: {} });
        await expect(handlers.handleToolCall('update_widget', { widgetId: 5, columns: [{ token: 'x' }] })).rejects.toThrow(/no column list/);
      });
    });

    describe('widget columns for new alert lists and dynamic tables', () => {
      it('create_widget gives an alert list the standard columns and applies columns on top', async () => {
        mockClient.createWidget.mockResolvedValue({ id: 1 });
        await handlers.handleToolCall('create_widget', {
          dashboardId: 5, name: 'a', type: 'alert', config: { filters: { cleared: 'no' } },
          columns: [{ columnKey: 'alert-datapoint', visible: false }, { token: '##auto.lm.token.owner##' }],
        });
        const sent: any = mockClient.createWidget.mock.calls[mockClient.createWidget.mock.calls.length - 1][0];
        expect(sent.filters).toEqual({ cleared: 'no' });
        expect(sent.displaySettings.columns.find((c: any) => c.columnKey === 'alert-severity').visible).toBe(true);
        expect(sent.displaySettings.columns.find((c: any) => c.columnKey === 'alert-datapoint').visible).toBe(false);
        expect(sent.displaySettings.columns.some((c: any) => c.columnLabel === '##auto.lm.token.owner##')).toBe(true);
        expect(sent.columns).toBeUndefined();
      });

      it('create_widget leaves an alert list with its own columns alone and refuses columns on top of them', async () => {
        mockClient.createWidget.mockResolvedValue({ id: 1 });
        const own = [{ columnKey: 'alert-value', visible: true }];
        await handlers.handleToolCall('create_widget', { dashboardId: 5, name: 'a', type: 'alert', config: { displaySettings: { columns: own } } });
        expect((mockClient.createWidget.mock.calls[mockClient.createWidget.mock.calls.length - 1][0] as any).displaySettings.columns).toEqual(own);
        await expect(handlers.handleToolCall('create_widget', { dashboardId: 5, name: 'a', type: 'alert', config: { displaySettings: { columns: own } }, columns: [{ columnKey: 'alert-value', visible: false }] }))
          .rejects.toThrow(/columns only applies/);
        await expect(handlers.handleToolCall('create_widget', { dashboardId: 5, name: 'h', type: 'html', columns: [] })).rejects.toThrow(/columns only applies/);
      });

      const table = () => ({
        type: 'dynamicTable',
        columns: [{ columnName: 'Days', dataPointId: 2, dataPointName: 'days', displayType: 'raw', colorThresholds: [] }],
        displaySettings: { pageSize: '50', columns: [{ columnLabel: 'Name', columnKey: 'name' }, { columnLabel: 'Days', columnKey: 'Days' }], instanceColumns: [], columnsV4: [{ index: 0, columnName: 'Days', dataPointName: 'days' }] },
      });

      it('update_widget tableColumns adds an instance property column in one call', async () => {
        mockClient.getWidget.mockResolvedValue(table() as any);
        mockClient.updateWidget.mockResolvedValue({ id: 8 });
        await handlers.handleToolCall('update_widget', { widgetId: 8, tableColumns: [{ instanceProperty: 'auto.lm.token.owner', columnName: 'Owner' }] });
        const sent: any = mockClient.updateWidget.mock.calls[mockClient.updateWidget.mock.calls.length - 1];
        expect(sent[0]).toBe(8);
        expect(sent[1].displaySettings.instanceColumns).toEqual([{ 'auto.lm.token.owner': { index: 1, columnName: 'Owner' } }]);
        expect(sent[1].displaySettings.pageSize).toBe('50');
        expect(sent[1].columns).toHaveLength(1);
      });

      it('update_widget tableColumns sets thresholds from a JSON string without resending displaySettings', async () => {
        mockClient.getWidget.mockResolvedValue(table() as any);
        mockClient.updateWidget.mockResolvedValue({ id: 8 });
        await handlers.handleToolCall('update_widget', { widgetId: 8, tableColumns: '[{"columnName":"Days","colorThresholds":[{"relation":">","threshold":30,"level":2}]}]' });
        const sent: any = mockClient.updateWidget.mock.calls[mockClient.updateWidget.mock.calls.length - 1][1];
        expect(sent.columns[0].colorThresholds).toEqual([{ relation: '>', threshold: 30, level: 2 }]);
        expect(sent.displaySettings.columnsV4[0].colorThresholds).toEqual([{ relation: '>', threshold: 30, level: 2 }]);
      });

      it('update_widget tableColumns refuses a widget that is not a dynamic table', async () => {
        mockClient.getWidget.mockResolvedValue({ type: 'alert', displaySettings: {} } as any);
        await expect(handlers.handleToolCall('update_widget', { widgetId: 8, tableColumns: [{ instanceProperty: 'x' }] })).rejects.toThrow(/only applies to dynamicTable/);
      });
    });

    describe('delete_widget', () => {
      it('should delete widget', async () => {
        mockClient.deleteWidget.mockResolvedValue({});

        const result = await handlers.handleToolCall('delete_widget', {
          widgetId: 1,
        });

        expect(result).toEqual({});
      });
    });

    describe('get_widget_data', () => {
      it('should get widget data', async () => {
        const mockData = { time: [1, 2], values: { value: [10, 20] } };
        mockClient.getWidgetData.mockResolvedValue(mockData);

        const result = await handlers.handleToolCall('get_widget_data', {
          widgetId: 1,
        });

        expect(result).toEqual(mockData);
      });

      it('caps a long table to what fits by default, or to maxRows, and says how many there were', async () => {
        const rows = Array.from({ length: 438 }, (_, i) => ({ i, cell: 'x'.repeat(200) }));
        mockClient.getWidgetData.mockResolvedValue({ data: { columns: ['i'], rows } } as any);

        const byDefault: any = await handlers.handleToolCall('get_widget_data', { widgetId: 1 });
        expect(byDefault.data.rows.length).toBeGreaterThan(50);
        expect(byDefault.data.rows.length).toBeLessThan(438);
        expect(JSON.stringify(byDefault, null, 2).length).toBeLessThan(41000);
        expect(byDefault.truncated).toBe(true);
        expect(byDefault.truncationNote).toMatch(/of 438/);

        const few: any = await handlers.handleToolCall('get_widget_data', { widgetId: 1, maxRows: '5' });
        expect(few.data.rows).toHaveLength(5);

        const all: any = await handlers.handleToolCall('get_widget_data', { widgetId: 1, maxRows: 1000 });
        expect(all.data.rows).toHaveLength(438);
        expect(all.truncated).toBeUndefined();
      });

      it('cuts every long list of a graph widget (timestamps and each line) and names them all', async () => {
        const n = 722;
        mockClient.getWidgetData.mockResolvedValue({
          type: 'cgraph',
          timestamps: Array.from({ length: n }, (_, i) => i),
          lines: [
            { legend: 'a', data: Array.from({ length: n }, (_, i) => i * 2) },
            { legend: 'b', data: Array.from({ length: n }, (_, i) => i) },
          ],
        } as any);

        const result: any = await handlers.handleToolCall('get_widget_data', { widgetId: 46764, maxRows: 3 });
        expect(result.timestamps).toHaveLength(3);
        expect(result.lines[0].data).toHaveLength(3);
        expect(result.lines[1].data).toHaveLength(3);
        expect(result.lines[0].legend).toBe('a');
        expect(result.truncated).toBe(true);
        expect(result.truncationNote).toContain('"timestamps" (722)');
        expect(result.truncationNote).toContain('"lines[].data" (722)');

        const byDefault: any = await handlers.handleToolCall('get_widget_data', { widgetId: 46764 });
        expect(JSON.stringify(byDefault, null, 2).length).toBeLessThan(41000);
      });

      it('reports leading "No Data" of a graph line as a count so maxRows applies to real values', async () => {
        const pad = Array.from({ length: 230 }, () => 'No Data');
        mockClient.getWidgetData.mockResolvedValue({
          type: 'cgraph',
          timestamps: Array.from({ length: 300 }, (_, i) => 1000 + i),
          lines: [
            { legend: 'padded', data: [...pad, ...Array.from({ length: 70 }, (_, i) => 91.7 + i)] },
            { legend: 'later', data: [...pad, ...Array.from({ length: 10 }, () => 'No Data'), ...Array.from({ length: 60 }, () => 5)] },
            { legend: 'full', data: Array.from({ length: 300 }, (_, i) => i) },
          ],
        } as any);

        const result: any = await handlers.handleToolCall('get_widget_data', { widgetId: 46752, maxRows: 5 });
        expect(result.lines[0].leadingNoData).toBe(230);
        expect(result.lines[0].data).toEqual([91.7, 92.7, 93.7, 94.7, 95.7]);
        expect(result.lines[1].leadingNoData).toBe(240);
        expect(result.lines[1].dataStartsAtTimestampIndex).toBe(240); // the full line has no padding, so timestamps are not trimmed
        expect(result.lines[0].dataStartsAtTimestampIndex).toBe(230);
        expect(result.lines[1].data.every((v: any) => v === 5)).toBe(true);
        // a line without padding is unchanged
        expect(result.lines[2].leadingNoData).toBeUndefined();
        expect(result.lines[2].data).toEqual([0, 1, 2, 3, 4]);
      });

      it('keeps timestamps aligned with a padded line and leaves trailing and interior "No Data"', async () => {
        mockClient.getWidgetData.mockResolvedValue({
          type: 'cgraph',
          timestamps: [10, 20, 30, 40, 50],
          lines: [{ legend: 'x', data: ['No Data', 'No Data', 1, 'No Data', 2] }],
        } as any);
        const result: any = await handlers.handleToolCall('get_widget_data', { widgetId: 1, maxRows: 100 });
        expect(result.timestamps).toEqual([30, 40, 50]);
        expect(result.lines[0].data).toEqual([1, 'No Data', 2]);
        expect(result.lines[0].leadingNoData).toBe(2);
        expect(result.lines[0].dataStartsAtTimestampIndex).toBeUndefined();
      });

      it('cuts both history lists of a gauge widget', async () => {
        mockClient.getWidgetData.mockResolvedValue({
          type: 'gauge',
          value: 58.57,
          historyTimestamps: Array.from({ length: 980 }, (_, i) => 1700000000000 + i),
          historyValues: Array.from({ length: 984 }, (_, i) => i),
        } as any);

        const result: any = await handlers.handleToolCall('get_widget_data', { widgetId: 46767, maxRows: 3 });
        expect(result.value).toBe(58.57);
        expect(result.historyTimestamps).toHaveLength(3);
        expect(result.historyValues).toHaveLength(3);
        expect(result.truncationNote).toContain('"historyTimestamps" (980)');
        expect(result.truncationNote).toContain('"historyValues" (984)');
      });

      it('says when an alert widget hit the 25-row limit (negative total) and points to list_alerts', async () => {
        const items = Array.from({ length: 25 }, (_, i) => ({ id: `DS${i}` }));
        mockClient.getWidgetData.mockResolvedValue({ type: 'alert', title: 'Down Collectors', total: -26, items } as any);

        const result: any = await handlers.handleToolCall('get_widget_data', { widgetId: 1682 });
        expect(result.items).toHaveLength(25);
        expect(result.moreRowsExist).toBe(true);
        expect(result.rowCapNote).toMatch(/first 25 rows/);
        expect(result.rowCapNote).toContain('list_alerts');
        expect(result.rowCapNote).toContain('autoPaginate');
      });

      it('keeps the cap note when the rows are also cut by maxRows', async () => {
        const items = Array.from({ length: 25 }, (_, i) => ({ id: `DS${i}` }));
        mockClient.getWidgetData.mockResolvedValue({ type: 'alert', total: -26, items } as any);

        const result: any = await handlers.handleToolCall('get_widget_data', { widgetId: 1682, maxRows: 5 });
        expect(result.items).toHaveLength(5);
        expect(result.truncated).toBe(true);
        expect(result.moreRowsExist).toBe(true);
      });

      it('returns compact rows for an alert widget by default and the full rows with verbose', async () => {
        const row = (i: number) => ({
          id: `DS${i}`, severity: 3, startEpoch: 1000 + i, monitorObjectName: `host${i}`, instanceName: 'inst',
          dataPointName: 'dp', alertValue: '5', acked: false, customColumns: [{ name: 'Owner', value: `o${i}` }],
          monitorObjectGroups: [{ id: 1, name: 'g', fullPath: 'a/b' }], internalId: 'x', rule: 'r',
        });
        const items = Array.from({ length: 3 }, (_, i) => row(i));
        mockClient.getWidgetData.mockResolvedValue({ type: 'alert', total: 3, items } as any);

        const compact: any = await handlers.handleToolCall('get_widget_data', { widgetId: 1788 });
        expect(compact.total).toBe(3);
        expect(compact.items).toHaveLength(3);
        expect(Object.keys(compact.items[0]).sort()).toEqual(
          ['acked', 'alertValue', 'customColumns', 'dataPointName', 'id', 'instanceName', 'monitorObjectName', 'severity', 'startEpoch'],
        );
        expect(compact.items[2].customColumns).toEqual([{ name: 'Owner', value: 'o2' }]);

        const verbose: any = await handlers.handleToolCall('get_widget_data', { widgetId: 1788, verbose: 'true' });
        expect(verbose.items[0]).toEqual(items[0]);
      });

      it('drops a negative total from compact alert rows and keeps the more-rows note', async () => {
        const items = Array.from({ length: 25 }, (_, i) => ({ id: `DS${i}`, monitorObjectGroups: [{ id: i }] }));
        mockClient.getWidgetData.mockResolvedValue({ type: 'alert', total: -26, items } as any);

        const result: any = await handlers.handleToolCall('get_widget_data', { widgetId: 1788 });
        expect(result.total).toBeUndefined();
        expect(result.count).toBe(25);
        expect(result.totalNote).toBeDefined();
        expect(result.moreRowsExist).toBe(true);
        expect(result.items[0]).toEqual({ id: 'DS0' });
      });

      it('adds no cap note to a complete alert widget or to other widget types', async () => {
        const items = [{ id: 'DS1' }, { id: 'DS2' }];
        mockClient.getWidgetData.mockResolvedValue({ type: 'alert', total: 2, items } as any);
        expect(await handlers.handleToolCall('get_widget_data', { widgetId: 1 })).toEqual({ type: 'alert', total: 2, items });

        mockClient.getWidgetData.mockResolvedValue({ type: 'dynamicTable', total: -3, items } as any);
        const other: any = await handlers.handleToolCall('get_widget_data', { widgetId: 2 });
        expect(other.moreRowsExist).toBeUndefined();
      });
    });
  });

  describe('Dashboard Groups', () => {
    it('should list dashboard groups', async () => {
      const mockResponse = { items: [{ id: 1, name: 'test-group' }], total: 1 };
      mockClient.listDashboardGroups.mockResolvedValue(mockResponse);

      const result = await handlers.handleToolCall('list_dashboard_groups', {});

      expect(result.items).toHaveLength(1);
    });

    it('should get dashboard group', async () => {
      const mockGroup = { id: 1, name: 'test-group' };
      mockClient.getDashboardGroup.mockResolvedValue(mockGroup);

      const result = await handlers.handleToolCall('get_dashboard_group', {
        groupId: 1,
      });

      expect(result).toEqual(mockGroup);
    });
  });

  describe('Reports', () => {
    it('should list reports', async () => {
      const mockResponse = { items: [{ id: 1, name: 'test-report' }], total: 1 };
      mockClient.listReports.mockResolvedValue(mockResponse);

      const result = await handlers.handleToolCall('list_reports', {});

      expect(result.items).toHaveLength(1);
    });

    it('should get report', async () => {
      const mockReport = { id: 1, name: 'test-report' };
      mockClient.getReport.mockResolvedValue(mockReport);

      const result = await handlers.handleToolCall('get_report', {
        reportId: 1,
      });

      expect(result).toEqual(mockReport);
    });
  });

  describe('Websites', () => {
    it('should list websites', async () => {
      const mockResponse = { items: [{ id: 1, name: 'test-website' }], total: 1 };
      mockClient.listWebsites.mockResolvedValue(mockResponse);

      const result = await handlers.handleToolCall('list_websites', {});

      expect(result.items).toHaveLength(1);
    });

    it('should get website', async () => {
      const mockWebsite = { id: 1, name: 'test-website' };
      mockClient.getWebsite.mockResolvedValue(mockWebsite);

      const result = await handlers.handleToolCall('get_website', {
        websiteId: 1,
      });

      expect(result).toEqual(mockWebsite);
    });

    describe('create_website', () => {
      beforeEach(() => {
        mockClient.createWebsite.mockResolvedValue({ id: 1 });
        mockClient.listWebsiteCheckpoints.mockResolvedValue({ total: 3, items: [{ id: 2 }, { id: 3 }, { id: 4 }] });
      });

      it('creates an external web check that follows the default locations, with one default step', async () => {
        await handlers.handleToolCall('create_website', { name: 'site', type: 'webcheck', domain: 'www.example.com' });

        const body = mockClient.createWebsite.mock.calls[0][0];
        expect(body).toMatchObject({
          name: 'site',
          type: 'webcheck',
          domain: 'www.example.com',
          schema: 'https',
          isInternal: false,
          useDefaultLocationSetting: true,
          testLocation: { smgIds: [2, 3, 4], collectorIds: [], all: false },
        });
        expect(body.steps).toHaveLength(1);
        expect(body.steps[0]).toMatchObject({ url: '/', HTTPMethod: 'GET', schema: 'https', name: '__step0' });
      });

      it('creates an external ping check', async () => {
        await handlers.handleToolCall('create_website', { name: 'p', type: 'pingcheck', host: '198.51.100.10', count: 10 });

        const body = mockClient.createWebsite.mock.calls[0][0];
        expect(body).toMatchObject({ type: 'pingcheck', host: '198.51.100.10', count: 10, isInternal: false });
        expect(body.steps).toBeUndefined();
        expect(body.domain).toBeUndefined();
      });

      it('creates an internal web check on collectors', async () => {
        await handlers.handleToolCall('create_website', {
          name: 'i', type: 'webcheck', domain: 'intranet.corp.local', schema: 'http', isInternal: true,
          testLocation: { collectorIds: [12] },
        });

        const body = mockClient.createWebsite.mock.calls[0][0];
        expect(body).toMatchObject({ isInternal: true, useDefaultLocationSetting: false, schema: 'http' });
        expect(body.testLocation.collectorIds).toEqual([12]);
        expect(body.testLocation.smgIds).toEqual([]);
        expect(body.steps[0].schema).toBe('http');
        expect(mockClient.listWebsiteCheckpoints).not.toHaveBeenCalled();
      });

      it('creates an internal ping check on collectors', async () => {
        await handlers.handleToolCall('create_website', {
          name: 'ip', type: 'pingcheck', host: '10.0.0.5', isInternal: 'true', testLocation: '{"collectorIds":[12,13]}',
        });

        const body = mockClient.createWebsite.mock.calls[0][0];
        expect(body).toMatchObject({ isInternal: true, host: '10.0.0.5' });
        expect(body.testLocation.collectorIds).toEqual([12, 13]);
      });

      it('rejects an internal check without collectors and an external check with collectors', async () => {
        await expect(handlers.handleToolCall('create_website', {
          name: 'x', type: 'pingcheck', host: 'h', isInternal: true,
        })).rejects.toThrow(/collectorIds is required/);
        await expect(handlers.handleToolCall('create_website', {
          name: 'x', type: 'pingcheck', host: 'h', testLocation: { collectorIds: [1] },
        })).rejects.toThrow(/internal/);
        expect(mockClient.createWebsite).not.toHaveBeenCalled();
      });

      it('rejects settings that do not match the type, and a missing domain or host', async () => {
        await expect(handlers.handleToolCall('create_website', { name: 'x', type: 'webcheck', host: 'h', domain: 'd' }))
          .rejects.toThrow(/host does not apply to a webcheck/);
        await expect(handlers.handleToolCall('create_website', { name: 'x', type: 'pingcheck', host: 'h', domain: 'd' }))
          .rejects.toThrow(/domain does not apply to a pingcheck/);
        await expect(handlers.handleToolCall('create_website', { name: 'x', type: 'webcheck' }))
          .rejects.toThrow(/domain is required/);
        await expect(handlers.handleToolCall('create_website', { name: 'x', type: 'pingcheck' }))
          .rejects.toThrow(/host is required/);
        expect(mockClient.createWebsite).not.toHaveBeenCalled();
      });
    });

    describe('update_website', () => {
      beforeEach(() => {
        mockClient.updateWebsite.mockResolvedValue({ id: 1 });
        mockClient.listWebsiteCheckpoints.mockResolvedValue({ total: 2, items: [{ id: 2 }, { id: 3 }] });
      });

      it('sends only the fields that were given, coercing loosely typed values', async () => {
        const result = await handlers.handleToolCall('update_website', { websiteId: 1, name: 'n', stopMonitoring: 'true', pollingInterval: '3' });

        expect(result).toEqual({ id: 1 });
        expect(mockClient.updateWebsite).toHaveBeenCalledWith(1, { name: 'n', stopMonitoring: true, pollingInterval: 3 }, undefined);
        expect(mockClient.getWebsite).not.toHaveBeenCalled();
      });

      it('passes opType and normalizes steps', async () => {
        await handlers.handleToolCall('update_website', { websiteId: 1, opType: 'add', steps: '[{"url":"/health"}]' });

        const [, body, params] = mockClient.updateWebsite.mock.calls[0];
        expect(params).toEqual({ opType: 'add' });
        expect(body.steps[0]).toMatchObject({ url: '/health', HTTPMethod: 'GET', name: '__step0' });
      });

      it('looks up whether the website is internal when only testLocation changes', async () => {
        mockClient.getWebsite.mockResolvedValue({ isInternal: true });

        await handlers.handleToolCall('update_website', { websiteId: 1, testLocation: { collectorIds: [5] } });

        expect(mockClient.getWebsite).toHaveBeenCalledWith(1, { fields: 'isInternal' });
        const [, body] = mockClient.updateWebsite.mock.calls[0];
        expect(body).toMatchObject({ isInternal: true, useDefaultLocationSetting: false });
        expect(body.testLocation.collectorIds).toEqual([5]);
      });

      it('rejects invalid settings before calling the API', async () => {
        await expect(handlers.handleToolCall('update_website', { websiteId: 1, pollingInterval: 20 })).rejects.toThrow(/pollingInterval/);
        await expect(handlers.handleToolCall('update_website', { websiteId: 1, overallAlertLevel: 'loud' })).rejects.toThrow(/overallAlertLevel/);
        expect(mockClient.updateWebsite).not.toHaveBeenCalled();
      });
    });

    describe('get_website_checkpoint_data', () => {
      it('zips the parallel arrays into rows and normalizes the time range', async () => {
        mockClient.getWebsiteCheckpointData.mockResolvedValue({
          dataPoints: ['status', 'responseTime'],
          values: [[11, 72], [11, 'No Data']],
          time: [1792605106000, 1792604806000],
          nextPageParams: '',
        });

        const result = await handlers.handleToolCall('get_website_checkpoint_data', {
          websiteId: 57, checkpointId: 99, start: 1792601506000, end: 1792605106, datapoints: ['status', 'responseTime'],
        });

        expect(mockClient.getWebsiteCheckpointData).toHaveBeenCalledWith(57, 99, {
          start: 1792601506, end: 1792605106, period: undefined, datapoints: 'status,responseTime',
        });
        expect(result.dataPoints).toEqual(['status', 'responseTime']);
        expect(result.rows).toEqual([
          { time: '2026-10-21T17:51:46.000Z', status: 11, responseTime: 72 },
          { time: '2026-10-21T17:46:46.000Z', status: 11, responseTime: 'No Data' },
        ]);
        expect(result.nextPageParams).toBeUndefined();
      });

      it('passes through a response it does not recognise', async () => {
        mockClient.getWebsiteCheckpointData.mockResolvedValue({ unexpected: true });
        const result = await handlers.handleToolCall('get_website_checkpoint_data', { websiteId: 1, checkpointId: 2, period: 6 });
        expect(result).toEqual({ unexpected: true });
      });
    });

    describe('website groups and website sub-resources', () => {
      it('creates a website group under the root by default and under a parent when given', async () => {
        mockClient.createWebsiteGroup.mockResolvedValue({ id: 1 });

        await handlers.handleToolCall('create_website_group', { name: 'g' });
        expect(mockClient.createWebsiteGroup.mock.calls[0][0]).toEqual({ name: 'g', parentId: 1 });

        await handlers.handleToolCall('create_website_group', { name: 'g2', parentId: 30, description: 'd', disableAlerting: 'true' });
        expect(mockClient.createWebsiteGroup.mock.calls[1][0]).toEqual({
          name: 'g2', parentId: 30, description: 'd', disableAlerting: true,
        });
      });

      it('updates, moves and deletes a website group', async () => {
        mockClient.updateWebsiteGroup.mockResolvedValue({ id: 1 });
        mockClient.deleteWebsiteGroup.mockResolvedValue({});

        await handlers.handleToolCall('update_website_group', { groupId: 5, name: 'n', parentId: 9, properties: '[{"name":"a","value":"b"}]' });
        expect(mockClient.updateWebsiteGroup).toHaveBeenCalledWith(
          5, { name: 'n', parentId: 9, properties: [{ name: 'a', value: 'b' }] }, undefined);

        await handlers.handleToolCall('delete_website_group', { groupId: 5 });
        expect(mockClient.deleteWebsiteGroup).toHaveBeenCalledWith(5);
      });

      it('lists websites in a group with the default fields, and the other sub-resources', async () => {
        mockClient.listWebsiteGroupWebsites.mockResolvedValue({ total: 1, items: [{ id: 1, name: 'w', type: 'webcheck', secret: 'x' }] });
        mockClient.listWebsiteAlerts.mockResolvedValue({ total: 0, items: [] });
        mockClient.listWebsiteProperties.mockResolvedValue({ total: 0, items: [] });
        mockClient.listWebsiteSdts.mockResolvedValue({ total: 0, items: [] });
        mockClient.listWebsiteGroupSdts.mockResolvedValue({ total: 0, items: [] });

        const result = await handlers.handleToolCall('list_website_group_websites', { groupId: 4 });
        expect(result.items[0]).toEqual({ id: 1, name: 'w', type: 'webcheck' });
        expect(mockClient.listWebsiteGroupWebsites.mock.calls[0][0]).toBe(4);

        await handlers.handleToolCall('list_website_alerts', { websiteId: 7, needMessage: 'true', size: 5 });
        expect(mockClient.listWebsiteAlerts).toHaveBeenCalledWith(7, expect.objectContaining({ needMessage: true, size: 5 }));
        await handlers.handleToolCall('list_website_properties', { websiteId: 7 });
        await handlers.handleToolCall('list_website_sdts', { websiteId: 7 });
        await handlers.handleToolCall('list_website_group_sdts', { groupId: 4 });
        expect(mockClient.listWebsiteProperties.mock.calls[0][0]).toBe(7);
        expect(mockClient.listWebsiteSdts.mock.calls[0][0]).toBe(7);
        expect(mockClient.listWebsiteGroupSdts.mock.calls[0][0]).toBe(4);
      });
    });

    it('should delete website', async () => {
      mockClient.deleteWebsite.mockResolvedValue({});

      const result = await handlers.handleToolCall('delete_website', {
        websiteId: 1,
      });

      expect(result).toEqual({});
    });

    it('should create an uptime check with a content-match step', async () => {
      const mockDevice = { id: 1, displayName: 'Portal Login Page' };
      mockClient.listWebsiteCheckpoints.mockResolvedValue({ total: 2, items: [{ id: 2 }, { id: 4 }] });
      mockClient.createDevice.mockResolvedValue(mockDevice);

      const result = await handlers.handleToolCall('create_uptime_check', {
        displayName: 'Portal Login Page',
        name: 'Portal Login Page',
        domain: 'example.com/login',
        steps: [
          { name: 'Check login form', url: '/', keyword: 'id="username"', statusCode: '200' },
        ],
      });

      expect(result).toEqual(mockDevice);
      expect(mockClient.createDevice).toHaveBeenCalledWith({
        type: 'uptimewebcheck',
        displayName: 'Portal Login Page',
        name: 'Portal Login Page',
        domain: 'example.com/login',
        testLocation: { collectorIds: [], smgIds: [2, 4], all: false },
        useDefaultLocationSetting: true,
        isInternal: false,
        useDefaultAlertSetting: true,
        steps: [
          {
            HTTPMethod: 'GET',
            matchType: 'plain',
            enable: true,
            followRedirection: true,
            name: 'Check login form',
            url: '/',
            keyword: 'id="username"',
            statusCode: '200',
          },
        ],
      });
    });

    it('should create an uptime check with explicit testLocation and no steps', async () => {
      const mockDevice = { id: 2, displayName: 'Simple ping' };
      mockClient.createDevice.mockResolvedValue(mockDevice);

      const result = await handlers.handleToolCall('create_uptime_check', {
        displayName: 'Simple ping',
        name: 'Simple ping',
        domain: 'example.com',
        testLocation: { smgIds: [2, 3] },
      });

      expect(result).toEqual(mockDevice);
      expect(mockClient.createDevice).toHaveBeenCalledWith({
        type: 'uptimewebcheck',
        displayName: 'Simple ping',
        name: 'Simple ping',
        domain: 'example.com',
        testLocation: { collectorIds: [], smgIds: [2, 3], all: false },
        useDefaultLocationSetting: false,
        isInternal: false,
        useDefaultAlertSetting: true,
      });
    });

    it('should create an internal uptime check with an explicit collector', async () => {
      const mockDevice = { id: 3, displayName: 'Internal app check' };
      mockClient.createDevice.mockResolvedValue(mockDevice);

      const result = await handlers.handleToolCall('create_uptime_check', {
        displayName: 'Internal app check',
        name: 'Internal app check',
        domain: 'internal.example.com',
        testLocation: { collectorIds: [5] },
        isInternal: true,
        preferredCollectorId: 5,
      });

      expect(result).toEqual(mockDevice);
      expect(mockClient.createDevice).toHaveBeenCalledWith({
        type: 'uptimewebcheck',
        displayName: 'Internal app check',
        name: 'Internal app check',
        domain: 'internal.example.com',
        testLocation: { collectorIds: [5], smgIds: [], all: true },
        useDefaultLocationSetting: false,
        isInternal: true,
        useDefaultAlertSetting: true,
        preferredCollectorId: 5,
      });
    });
  });

  describe('Uptime ping checks', () => {
    it('should create an external ping uptime check', async () => {
      mockClient.createDevice.mockResolvedValue({ id: 10 });

      await handlers.handleToolCall('create_uptime_check', {
        checkType: 'ping',
        displayName: 'Google',
        name: 'Google',
        host: '8.8.8.8',
        hostGroupIds: '17, 18',
        testLocation: { smgIds: [2, 4] },
      });

      expect(mockClient.createDevice).toHaveBeenCalledWith(
        {
          type: 'uptimepingcheck',
          model: 'websiteDevice',
          deviceType: 19,
          id: 0,
          name: 'Google',
          displayName: 'Google',
          host: '8.8.8.8',
          count: 5,
          percentPktsNotReceiveInTime: 80,
          timeoutInMSPktsNotReceive: 500,
          isInternal: false,
          useDefaultAlertSetting: true,
          useDefaultLocationSetting: false,
          testLocation: { collectorIds: [], smgIds: [2, 4], all: false },
          groupIds: ['17', '18'],
        },
        { type: 'uptimepingcheck' },
      );
    });

    it('should follow default locations (filled with enabled checkpoints) when no external locations are given', async () => {
      mockClient.listWebsiteCheckpoints.mockResolvedValue({ total: 3,
        items: [{ id: 2, isEnabledInRoot: true }, { id: 3, isEnabledInRoot: false }, { id: 4, isEnabledInRoot: true }],
      });
      mockClient.createDevice.mockResolvedValue({ id: 11 });
      for (const testLocation of [undefined, { all: true }]) {
        mockClient.createDevice.mockClear();
        await handlers.handleToolCall('create_uptime_check', {
          checkType: 'ping', displayName: 'g', name: 'g', host: '8.8.8.8', testLocation,
        });
        const payload = mockClient.createDevice.mock.calls[0][0];
        expect(payload.useDefaultLocationSetting).toBe(true);
        expect(payload.testLocation).toEqual({ collectorIds: [], smgIds: [2, 4], all: false });
      }
    });

    it('should only send pollingInterval with custom alert settings', async () => {
      mockClient.listWebsiteCheckpoints.mockResolvedValue({ total: 1, items: [{ id: 2 }] });
      mockClient.createDevice.mockResolvedValue({ id: 13 });
      const args = { checkType: 'ping', displayName: 'p', name: 'p', host: '8.8.8.8' };

      await handlers.handleToolCall('create_uptime_check', args);
      let payload = mockClient.createDevice.mock.calls[0][0];
      expect(payload.useDefaultAlertSetting).toBe(true);
      expect('pollingInterval' in payload).toBe(false);

      await handlers.handleToolCall('create_uptime_check', { ...args, pollingInterval: 1 });
      payload = mockClient.createDevice.mock.calls[1][0];
      expect(payload.useDefaultAlertSetting).toBe(false);
      expect(payload.pollingInterval).toBe(1);

      await expect(
        handlers.handleToolCall('create_uptime_check', { ...args, pollingInterval: 1, useDefaultAlertSetting: true }),
      ).rejects.toThrow(/pollingInterval cannot be combined/);
    });

    it('should create an internal ping check', async () => {
      mockClient.createDevice.mockResolvedValue({ id: 12 });
      await handlers.handleToolCall('create_uptime_check', {
        checkType: 'ping', displayName: 'i', name: 'i', host: 'intranet.local',
        isInternal: true, testLocation: { collectorIds: [5] },
      });
      const payload = mockClient.createDevice.mock.calls[0][0];
      expect(payload.isInternal).toBe(true);
      expect(payload.testLocation).toEqual({ collectorIds: [5], smgIds: [], all: true });
    });

    it('should reject invalid ping configurations', async () => {
      const base = { checkType: 'ping', displayName: 'x', name: 'x' };
      await expect(handlers.handleToolCall('create_uptime_check', base)).rejects.toThrow(/host is required/);
      await expect(handlers.handleToolCall('create_uptime_check', { ...base, host: 'h', count: 7 })).rejects.toThrow(/count/);
      await expect(handlers.handleToolCall('create_uptime_check', { ...base, host: 'h', isInternal: true })).rejects.toThrow(/collectorIds is required/);
      await expect(handlers.handleToolCall('create_uptime_check', { ...base, host: 'h', testLocation: { collectorIds: [1] } })).rejects.toThrow(/internal/);
      expect(mockClient.createDevice).not.toHaveBeenCalled();
    });

    it('should require domain for web checks', async () => {
      await expect(handlers.handleToolCall('create_uptime_check', { displayName: 'x', name: 'x' })).rejects.toThrow(/domain is required/);
    });
  });

  describe('Uptime check updates', () => {
    const pingDevice = { id: 50, type: 'uptimepingcheck', isInternal: false };
    const webDevice = { id: 51, type: 'uptimewebcheck', isInternal: false };
    const internalDevice = { id: 52, type: 'uptimepingcheck', isInternal: true };

    beforeEach(() => {
      mockClient.updateDevice.mockResolvedValue({ id: 50 });
      mockClient.listWebsiteCheckpoints.mockResolvedValue({ total: 2, items: [{ id: 2 }, { id: 4 }] });
    });

    it('should send only the changed fields', async () => {
      mockClient.getDevice.mockResolvedValue(pingDevice);
      await handlers.handleToolCall('update_uptime_check', { deviceId: 50, host: '1.1.1.1', count: 10 });
      expect(mockClient.updateDevice).toHaveBeenCalledWith(50, { host: '1.1.1.1', count: 10 }, { opType: 'replace' });
    });

    it('should switch to custom alert settings when only an interval is given', async () => {
      mockClient.getDevice.mockResolvedValue(pingDevice);
      await handlers.handleToolCall('update_uptime_check', { deviceId: 50, pollingInterval: 1 });
      expect(mockClient.updateDevice).toHaveBeenCalledWith(
        50, { pollingInterval: 1, useDefaultAlertSetting: false }, { opType: 'replace' });
    });

    it('should return to default alert settings without an interval', async () => {
      mockClient.getDevice.mockResolvedValue(pingDevice);
      await handlers.handleToolCall('update_uptime_check', { deviceId: 50, useDefaultAlertSetting: true });
      expect(mockClient.updateDevice).toHaveBeenCalledWith(50, { useDefaultAlertSetting: true }, { opType: 'replace' });
    });

    it('should reject an interval combined with default alert settings', async () => {
      mockClient.getDevice.mockResolvedValue(pingDevice);
      await expect(handlers.handleToolCall('update_uptime_check', {
        deviceId: 50, pollingInterval: 1, useDefaultAlertSetting: true,
      })).rejects.toThrow(/pollingInterval cannot be combined/);
    });

    it('should switch an external check back to default locations with all: true', async () => {
      mockClient.getDevice.mockResolvedValue(pingDevice);
      await handlers.handleToolCall('update_uptime_check', { deviceId: 50, testLocation: { all: true } });
      expect(mockClient.updateDevice).toHaveBeenCalledWith(50, {
        useDefaultLocationSetting: true,
        testLocation: { collectorIds: [], smgIds: [2, 4], all: false },
      }, { opType: 'replace' });
    });

    it('should pin specific checkpoints', async () => {
      mockClient.getDevice.mockResolvedValue(pingDevice);
      await handlers.handleToolCall('update_uptime_check', { deviceId: 50, testLocation: { smgIds: [3] } });
      expect(mockClient.updateDevice).toHaveBeenCalledWith(50, {
        useDefaultLocationSetting: false,
        testLocation: { collectorIds: [], smgIds: [3], all: false },
      }, { opType: 'replace' });
    });

    it('should change collectors on an internal check and reject checkpoints', async () => {
      mockClient.getDevice.mockResolvedValue(internalDevice);
      await handlers.handleToolCall('update_uptime_check', { deviceId: 52, testLocation: { collectorIds: [7] } });
      expect(mockClient.updateDevice).toHaveBeenCalledWith(52, {
        useDefaultLocationSetting: false,
        testLocation: { collectorIds: [7], smgIds: [], all: true },
      }, { opType: 'replace' });
      await expect(handlers.handleToolCall('update_uptime_check', { deviceId: 52, testLocation: { smgIds: [2] } }))
        .rejects.toThrow(/only valid for external/);
    });

    it('should apply step defaults and reject ping-only fields on web checks', async () => {
      mockClient.getDevice.mockResolvedValue(webDevice);
      await handlers.handleToolCall('update_uptime_check', { deviceId: 51, domain: 'example.org', steps: [{ url: '/x' }] });
      expect(mockClient.updateDevice).toHaveBeenCalledWith(51, {
        domain: 'example.org',
        steps: [{ HTTPMethod: 'GET', matchType: 'plain', enable: true, followRedirection: true, url: '/x' }],
      }, { opType: 'replace' });
      await expect(handlers.handleToolCall('update_uptime_check', { deviceId: 51, host: 'h' })).rejects.toThrow(/only apply to ping/);
    });

    it('should reject non-uptime resources, ping/web mismatches and empty updates', async () => {
      mockClient.getDevice.mockResolvedValue({ id: 9, type: 'server' });
      await expect(handlers.handleToolCall('update_uptime_check', { deviceId: 9, host: 'h' })).rejects.toThrow(/not an LM Uptime check/);
      mockClient.getDevice.mockResolvedValue(pingDevice);
      await expect(handlers.handleToolCall('update_uptime_check', { deviceId: 50, domain: 'x.com' })).rejects.toThrow(/only apply to web/);
      await expect(handlers.handleToolCall('update_uptime_check', { deviceId: 50 })).rejects.toThrow(/No changes/);
      expect(mockClient.updateDevice).not.toHaveBeenCalled();
    });
  });

  describe('Website Groups', () => {
    it('should list website groups', async () => {
      const mockResponse = { items: [{ id: 1, name: 'test-group' }], total: 1 };
      mockClient.listWebsiteGroups.mockResolvedValue(mockResponse);

      const result = await handlers.handleToolCall('list_website_groups', {});

      expect(result.items).toHaveLength(1);
    });

    it('should get website group', async () => {
      const mockGroup = { id: 1, name: 'test-group' };
      mockClient.getWebsiteGroup.mockResolvedValue(mockGroup);

      const result = await handlers.handleToolCall('get_website_group', {
        groupId: 1,
      });

      expect(result).toEqual(mockGroup);
    });
  });

  describe('Users and Roles', () => {
    it('should list users', async () => {
      const mockResponse = { items: [{ id: 1, username: 'test-user' }], total: 1 };
      mockClient.listUsers.mockResolvedValue(mockResponse);

      const result = await handlers.handleToolCall('list_users', {});

      expect(result.items).toHaveLength(1);
    });

    it('should list users with roles reduced to id and name by default', async () => {
      mockClient.listUsers.mockResolvedValue({
        items: [{ id: 1, username: 'u', roles: [{ id: 2, name: 'admin', privileges: [{ objectType: 'x' }] }], apiTokens: [1] }],
        total: 1,
      } as any);

      const result: any = await handlers.handleToolCall('list_users', {});

      expect(result.items[0].roles).toEqual([{ id: 2, name: 'admin' }]);
      expect(result.items[0].apiTokens).toBeUndefined();
    });

    it('should get user', async () => {
      const mockUser = { id: 1, username: 'test-user' };
      mockClient.getUser.mockResolvedValue(mockUser);

      const result = await handlers.handleToolCall('get_user', {
        userId: 1,
      });

      expect(result).toEqual(mockUser);
    });

    it('should create a user with roles as ids and names and no forced password change unless asked', async () => {
      mockClient.createUser.mockResolvedValue({ id: 9, username: 'new', password: 'secret' } as any);

      const result: any = await handlers.handleToolCall('create_user', {
        username: 'new', email: 'n@example.com', roles: [3, 'readonly', '5'], password: 'secret', userGroups: '["Customer A"]',
      });

      expect(mockClient.createUser).toHaveBeenCalledWith(expect.objectContaining({
        username: 'new',
        roles: [{ id: 3 }, { name: 'readonly' }, { id: 5 }],
        userGroups: ['Customer A'],
        status: 'active',
      }));
      expect(mockClient.createUser.mock.calls[0][0]).not.toHaveProperty('forcePasswordChange');
      expect(result.password).toBeUndefined();
      expect(result.username).toBe('new');
    });

    it('should coerce a string forcePasswordChange on create_user', async () => {
      mockClient.createUser.mockResolvedValue({ id: 9 } as any);

      await handlers.handleToolCall('create_user', {
        username: 'n', email: 'n@example.com', roles: [1], forcePasswordChange: 'false',
      });

      expect(mockClient.createUser).toHaveBeenCalledWith(expect.objectContaining({ forcePasswordChange: false }));
    });

    it('should return only id and name of the roles and accept viewPermission as an object or JSON string', async () => {
      mockClient.createUser.mockResolvedValue({ id: 9, roles: [{ id: 2, name: 'readonly', privileges: [{}] }] } as any);

      const result: any = await handlers.handleToolCall('create_user', {
        username: 'n', email: 'n@example.com', roles: [2], viewPermission: '{"Settings":false}',
      });

      expect(result.roles).toEqual([{ id: 2, name: 'readonly' }]);
      expect(mockClient.createUser).toHaveBeenCalledWith(expect.objectContaining({ viewPermission: { Settings: false } }));
      await expect(handlers.handleToolCall('create_user', {
        username: 'n', email: 'n@example.com', roles: [2], viewPermission: 'All',
      })).rejects.toThrow('viewPermission');
    });

    it('should update a user without reading it when roles and status are not touched', async () => {
      mockClient.updateUser.mockResolvedValue({ id: 9, phone: '1' } as any);

      await handlers.handleToolCall('update_user', { userId: 9, phone: '1' });

      expect(mockClient.getUser).not.toHaveBeenCalled();
      expect(mockClient.updateUser).toHaveBeenCalledWith(9, { phone: '1' });
    });

    it('should refuse update_user with nothing to change', async () => {
      await expect(handlers.handleToolCall('update_user', { userId: 9 })).rejects.toThrow('at least one field');
    });

    it('should refuse a role change that removes the administrator role without confirm', async () => {
      mockClient.getUser.mockResolvedValue({ id: 9, username: 'boss', status: 'active', roles: [{ id: 1, name: 'administrator' }] } as any);

      await expect(handlers.handleToolCall('update_user', { userId: 9, roles: [3] })).rejects.toThrow('administrator');
      expect(mockClient.updateUser).not.toHaveBeenCalled();
    });

    it('should refuse suspending an administrator without confirm', async () => {
      mockClient.getUser.mockResolvedValue({ id: 9, username: 'boss', status: 'active', roles: [{ id: 1, name: 'administrator' }] } as any);

      await expect(handlers.handleToolCall('update_user', { userId: 9, status: 'suspended' })).rejects.toThrow('suspend');
      expect(mockClient.updateUser).not.toHaveBeenCalled();
    });

    it('should allow the admin-removing change with confirm (also as a string)', async () => {
      mockClient.updateUser.mockResolvedValue({ id: 9 } as any);

      await handlers.handleToolCall('update_user', { userId: 9, roles: [3], confirm: 'true' });

      expect(mockClient.getUser).not.toHaveBeenCalled();
      expect(mockClient.updateUser).toHaveBeenCalledWith(9, { roles: [{ id: 3 }] });
    });

    it('should allow a role change that keeps the administrator role, and one on a non-administrator', async () => {
      mockClient.updateUser.mockResolvedValue({ id: 9 } as any);
      mockClient.getUser.mockResolvedValue({ id: 9, username: 'boss', status: 'active', roles: [{ id: 1, name: 'administrator' }] } as any);
      await handlers.handleToolCall('update_user', { userId: 9, roles: [1, 3] });

      mockClient.getUser.mockResolvedValue({ id: 8, username: 'ro', status: 'active', roles: [{ id: 3, name: 'readonly' }] } as any);
      await handlers.handleToolCall('update_user', { userId: 8, roles: [4], status: 'suspended' });

      expect(mockClient.updateUser).toHaveBeenCalledTimes(2);
    });

    it('should create an API token and return the secret key from the create result', async () => {
      mockClient.createApiToken.mockResolvedValue({ id: 7, accessId: 'abc', accessKey: 'secret' } as any);

      const result: any = await handlers.handleToolCall('create_api_token', { userId: 4, note: 'Terraform' });

      expect(mockClient.createApiToken).toHaveBeenCalledWith(4, { note: 'Terraform' });
      expect(result.accessKey).toBe('secret');

      await handlers.handleToolCall('create_api_token', { userId: 4, type: 'Bearer' });
      expect(mockClient.createApiToken).toHaveBeenLastCalledWith(4, {}, 'Bearer');
      await expect(handlers.handleToolCall('create_api_token', { userId: 4, type: 'basic' })).rejects.toThrow('type');
    });

    it('should map update_api_token status to the API value and require a change', async () => {
      mockClient.updateApiToken.mockResolvedValue({ id: 7 } as any);

      await handlers.handleToolCall('update_api_token', { userId: 4, tokenId: 7, status: 'suspended' });
      expect(mockClient.updateApiToken).toHaveBeenCalledWith(4, 7, { status: 1 });
      await handlers.handleToolCall('update_api_token', { userId: 4, tokenId: 7, status: 'active', note: 'n' });
      expect(mockClient.updateApiToken).toHaveBeenLastCalledWith(4, 7, { note: 'n', status: 2 });

      await expect(handlers.handleToolCall('update_api_token', { userId: 4, tokenId: 7 })).rejects.toThrow('note or a status');
      await expect(handlers.handleToolCall('update_api_token', { userId: 4, tokenId: 7, status: 'off' })).rejects.toThrow('status');
    });

    it('should refuse to delete an API token without confirm and delete with it', async () => {
      mockClient.deleteApiToken.mockResolvedValue({} as any);

      await expect(handlers.handleToolCall('delete_api_token', { userId: 4, tokenId: 7 })).rejects.toThrow('confirm');
      await expect(handlers.handleToolCall('delete_api_token', { userId: 4, tokenId: 7, confirm: 'false' })).rejects.toThrow('confirm');
      expect(mockClient.deleteApiToken).not.toHaveBeenCalled();

      await handlers.handleToolCall('delete_api_token', { userId: 4, tokenId: 7, confirm: 'true' });
      expect(mockClient.deleteApiToken).toHaveBeenCalledWith(4, 7);
    });

    it('should refuse to delete a user without confirm and delete with it', async () => {
      mockClient.deleteUser.mockResolvedValue({} as any);

      await expect(handlers.handleToolCall('delete_user', { userId: 9 })).rejects.toThrow('confirm');
      await expect(handlers.handleToolCall('delete_user', { userId: 9, confirm: 'false' })).rejects.toThrow('confirm');
      expect(mockClient.deleteUser).not.toHaveBeenCalled();

      await handlers.handleToolCall('delete_user', { userId: 9, confirm: 'true' });
      expect(mockClient.deleteUser).toHaveBeenCalledWith(9);
    });

    it('should create a role, coercing string booleans and validating privileges', async () => {
      mockClient.createRole.mockResolvedValue({ id: 50 } as any);
      const privileges = [{ objectType: 'host_group', objectId: '356', operation: 'read', subOperation: '' }];

      await handlers.handleToolCall('create_role', { name: 'r', twoFARequired: 'false', privileges });
      expect(mockClient.createRole).toHaveBeenCalledWith({ name: 'r', twoFARequired: false, privileges });

      await expect(handlers.handleToolCall('create_role', { name: 'r', privileges: [{ objectType: 'x' }] })).rejects.toThrow('privileges[0]');
    });

    it('should refuse update_role with nothing to change', async () => {
      await expect(handlers.handleToolCall('update_role', { roleId: 5 })).rejects.toThrow('at least one field');
    });

    it('should refuse an update_role that drops saved privileges unless allowPrivilegeRemoval', async () => {
      const a = { objectType: 'host_group', objectId: '1', operation: 'read', subOperation: '' };
      const b = { objectType: 'setting', objectId: 'alert.*', operation: 'write', subOperation: '' };
      mockClient.getRole.mockResolvedValue({ id: 5, name: 'r', privileges: [a, b] } as any);
      mockClient.updateRole.mockResolvedValue({ id: 5 } as any);

      await expect(handlers.handleToolCall('update_role', { roleId: 5, privileges: [a] })).rejects.toThrow('alert.*');
      expect(mockClient.updateRole).not.toHaveBeenCalled();

      await handlers.handleToolCall('update_role', { roleId: 5, privileges: [a], allowPrivilegeRemoval: 'true' });
      expect(mockClient.updateRole).toHaveBeenCalledWith(5, { privileges: [a] });

      await handlers.handleToolCall('update_role', { roleId: 5, privileges: [a, b, { objectType: 'logs', objectId: 'logs', operation: 'read' }] });
      expect(mockClient.updateRole).toHaveBeenCalledTimes(2);
    });

    it('should not read the role for an update_role without privileges', async () => {
      mockClient.updateRole.mockResolvedValue({ id: 5 } as any);
      mockClient.getRole.mockClear();

      await handlers.handleToolCall('update_role', { roleId: 5, description: 'd' });

      expect(mockClient.getRole).not.toHaveBeenCalled();
      expect(mockClient.updateRole).toHaveBeenCalledWith(5, { description: 'd' });
    });

    it('should refuse update_role when the saved role cannot be read', async () => {
      mockClient.getRole.mockRejectedValue(new Error('boom'));
      await expect(handlers.handleToolCall('update_role', { roleId: 5, privileges: [] })).rejects.toThrow('Could not read role');
      expect(mockClient.updateRole).not.toHaveBeenCalled();
    });

    it('should refuse delete_role without confirm, and for a role still assigned (naming users)', async () => {
      mockClient.deleteRole.mockResolvedValue({} as any);
      await expect(handlers.handleToolCall('delete_role', { roleId: 5 })).rejects.toThrow('confirm');

      mockClient.getRole.mockResolvedValue({ id: 5, name: 'r', associatedUserCount: 1 } as any);
      mockClient.listUsers.mockResolvedValue({ items: [{ username: 'alice', roles: [{ id: 5 }] }, { username: 'bob', roles: [{ id: 6 }] }] } as any);
      await expect(handlers.handleToolCall('delete_role', { roleId: 5, confirm: true })).rejects.toThrow('alice');
      expect(mockClient.listUsers).toHaveBeenCalledWith(expect.objectContaining({ filter: 'roles.name:r' }));
      expect(mockClient.deleteRole).not.toHaveBeenCalled();
    });

    it('should delete an unassigned role with confirm', async () => {
      mockClient.getRole.mockResolvedValue({ id: 5, name: 'r', associatedUserCount: 0 } as any);
      mockClient.deleteRole.mockResolvedValue({} as any);

      await handlers.handleToolCall('delete_role', { roleId: 5, confirm: 'true' });

      expect(mockClient.deleteRole).toHaveBeenCalledWith(5);
    });

    it('should list roles', async () => {
      const mockResponse = { items: [{ id: 1, name: 'test-role' }], total: 1 };
      mockClient.listRoles.mockResolvedValue(mockResponse);

      const result = await handlers.handleToolCall('list_roles', {});

      expect(result.items).toHaveLength(1);
    });

    it('should get role', async () => {
      const mockRole = { id: 1, name: 'test-role' };
      mockClient.getRole.mockResolvedValue(mockRole);

      const result = await handlers.handleToolCall('get_role', {
        roleId: 1,
      });

      expect(result).toEqual(mockRole);
    });
  });

  describe('API Tokens', () => {
    it('should list api tokens of both types unless a type is given', async () => {
      mockClient.listApiTokens.mockImplementation((async (_userId: number, params: any) => (
        params.type === 'Bearer'
          ? { items: [{ id: 2, adminId: 1, accessId: 'bbb', type: 'bearer' }], total: 1 }
          : { items: [{ id: 1, adminId: 1, accessId: 'aaa' }], total: 1 }
      )) as any);

      const both: any = await handlers.handleToolCall('list_api_tokens', { userId: 1 });
      expect(both.items.map((t: any) => [t.id, t.type])).toEqual([[1, 'lmv1'], [2, 'bearer']]);
      expect(both.total).toBe(2);

      const one: any = await handlers.handleToolCall('list_api_tokens', { userId: 1, type: 'Bearer' });
      expect(mockClient.listApiTokens).toHaveBeenLastCalledWith(1, expect.objectContaining({ type: 'Bearer' }));
      expect(one.items).toHaveLength(1);

      await expect(handlers.handleToolCall('list_api_tokens', { userId: 1, type: 'x' })).rejects.toThrow('type');
    });
  });

  describe('SDTs', () => {
    it('should list SDTs', async () => {
      const mockResponse = { items: [{ id: 1, type: 'device' }], total: 1 };
      mockClient.listSDTs.mockResolvedValue(mockResponse);

      const result = await handlers.handleToolCall('list_sdts', {});

      expect(result.items).toHaveLength(1);
    });

    it('should get SDT', async () => {
      const mockSDT = { id: 1, type: 'device' };
      mockClient.getSDT.mockResolvedValue(mockSDT);

      const result = await handlers.handleToolCall('get_sdt', {
        sdtId: 1,
      });

      expect(result).toEqual(mockSDT);
    });

    it('should create device SDT', async () => {
      const mockSDT = { id: 1, deviceId: 123 };
      mockClient.createDeviceSDT.mockResolvedValue(mockSDT);

      const result = await handlers.handleToolCall('create_resource_sdt', {
        deviceId: 123,
        type: 1,
        startDateTime: 1791494000000,
        endDateTime: 1791497600000,
      });

      expect(result).toEqual(mockSDT);
      expect(mockClient.createDeviceSDT).toHaveBeenCalledWith({
        sdtType: 1,
        deviceId: 123,
        type: 1,
        startDateTime: 1791494000000,
        endDateTime: 1791497600000,
      });
    });

    it('should create device SDT with comment', async () => {
      const mockSDT = { id: 1, deviceId: 123 };
      mockClient.createDeviceSDT.mockResolvedValue(mockSDT);

      await handlers.handleToolCall('create_resource_sdt', {
        deviceId: 123,
        type: 1,
        startDateTime: 1791494000000,
        endDateTime: 1791497600000,
        comment: 'Maintenance window',
      });

      expect(mockClient.createDeviceSDT).toHaveBeenCalledWith({
        sdtType: 1,
        deviceId: 123,
        type: 1,
        startDateTime: 1791494000000,
        endDateTime: 1791497600000,
        comment: 'Maintenance window',
      });
    });

    it('should convert epoch seconds to milliseconds for SDT times', async () => {
      mockClient.createDeviceSDT.mockResolvedValue({ id: 1 });

      await handlers.handleToolCall('create_resource_sdt', {
        deviceId: 123,
        type: 1,
        startDateTime: 1791494000,
        endDateTime: 1791497600,
      });

      expect(mockClient.createDeviceSDT).toHaveBeenCalledWith(expect.objectContaining({
        startDateTime: 1791494000000,
        endDateTime: 1791497600000,
      }));
    });

    it('should create a DeviceDataSourceSDT with deviceDataSourceId', async () => {
      mockClient.createDeviceSDT.mockResolvedValue({ id: 1 });

      await handlers.handleToolCall('create_resource_sdt', {
        deviceId: 123,
        type: 'DeviceDataSourceSDT',
        deviceDataSourceId: 456,
        startDateTime: 1791494000000,
        endDateTime: 1791497600000,
      });

      expect(mockClient.createDeviceSDT).toHaveBeenCalledWith({
        sdtType: 'oneTime',
        deviceId: 123,
        type: 'DeviceDataSourceSDT',
        deviceDataSourceId: 456,
        startDateTime: 1791494000000,
        endDateTime: 1791497600000,
      });
    });

    it('should create a DeviceDataSourceInstanceSDT with instanceId', async () => {
      mockClient.createDeviceSDT.mockResolvedValue({ id: 1 });
      mockClient.listDeviceDataSourceInstances.mockResolvedValue({
        total: 1,
        items: [{ id: 789, name: 'DS-eth0 [ID:2]', dataSourceName: 'DS' }],
      });
      mockClient.getDeviceDataSource.mockResolvedValue({ id: 456, dataSourceName: 'DS' });

      await handlers.handleToolCall('create_resource_sdt', {
        deviceId: 123,
        type: 'DeviceDataSourceInstanceSDT',
        deviceDataSourceId: 456,
        instanceId: 789,
        startDateTime: 1791494000000,
        endDateTime: 1791497600000,
      });

      expect(mockClient.createDeviceSDT).toHaveBeenCalledWith(expect.objectContaining({
        sdtType: 'oneTime',
        type: 'DeviceDataSourceInstanceSDT',
        deviceDataSourceId: 456,
        deviceDataSourceInstanceId: 789,
        dataSourceName: 'DS',
        dataSourceInstanceName: 'DS-eth0 [ID:2]',
      }));
    });

    it.each([
      ['DeviceDataSourceSDT', {}],
      ['DeviceDataSourceInstanceSDT', {}],
      ['DeviceDataSourceInstanceSDT', { instanceId: 789 }],
      ['DeviceDataSourceSDT', { instanceId: 789 }],
      ['DeviceSDT', { instanceId: 789 }],
      ['DeviceSDT', { deviceDataSourceId: 456 }],
    ])('should refuse %s with ids %j rather than create a device-wide SDT', async (type, ids) => {
      await expect(handlers.handleToolCall('create_resource_sdt', {
        deviceId: 123,
        type,
        ...ids,
        startDateTime: 1791494000000,
        endDateTime: 1791497600000,
      })).rejects.toThrow();
      expect(mockClient.createDeviceSDT).not.toHaveBeenCalled();
    });

    it('should delete SDT', async () => {
      mockClient.deleteSDT.mockResolvedValue({});

      const result = await handlers.handleToolCall('delete_sdt', {
        sdtId: 1,
      });

      expect(result).toEqual({});
    });
  });

  describe('ConfigSources', () => {
    it('should list configsources', async () => {
      const mockResponse = { items: [{ id: 1, name: 'test-config' }], total: 1 };
      mockClient.listConfigSources.mockResolvedValue(mockResponse);

      const result = await handlers.handleToolCall('list_configsources', {});

      expect(result.items).toHaveLength(1);
    });

    it('should get configsource', async () => {
      const mockConfigSource = { id: 1, name: 'test-config' };
      mockClient.getConfigSource.mockResolvedValue(mockConfigSource);

      const result = await handlers.handleToolCall('get_configsource', {
        configSourceId: 1,
      });

      expect(result).toEqual(mockConfigSource);
    });

    it('should create a configsource', async () => {
      const mockCreated = { id: 5, name: 'MyConfig' };
      mockClient.createConfigSource.mockResolvedValue(mockCreated);

      const result = await handlers.handleToolCall('create_configsource', {
        name: 'MyConfig',
        collectMethod: 'batchscript',
        collectInterval: 3600,
        collectorAttribute: { name: 'batchscript', groovyScript: 'return 0' },
      });

      expect(mockClient.createConfigSource).toHaveBeenCalledWith(expect.objectContaining({
        name: 'MyConfig',
        collectMethod: 'batchscript',
        collectInterval: 3600,
        collectorAttribute: {
          name: 'batchscript', groovyScript: 'return 0',
          linuxCmdline: '', linuxScript: '', windowsCmdline: '', windowsScript: '',
        },
      }));
      expect(result).toEqual(mockCreated);
    });

    it('defaults collectorAttribute.name from collectMethod on create, keeping what is given', async () => {
      mockClient.createConfigSource.mockResolvedValue({ id: 5 });

      await handlers.handleToolCall('create_configsource', {
        name: 'MyConfig',
        collectMethod: 'script',
        collectInterval: 3600,
        collectorAttribute: { scriptType: 'embed', groovyScript: 'println 1', windowsScript: 'x' },
      });

      expect(mockClient.createConfigSource).toHaveBeenCalledWith(expect.objectContaining({
        collectorAttribute: {
          name: 'script', scriptType: 'embed', groovyScript: 'println 1', windowsScript: 'x',
          linuxCmdline: '', linuxScript: '', windowsCmdline: '',
        },
      }));
    });

    describe('get_configsource_scripts', () => {
      it('should extract collection and discovery scripts', async () => {
        mockClient.getConfigSource.mockResolvedValue({
          id: 7,
          collectorAttribute: { name: 'script', scriptType: 'embed', groovyScript: 'println 1' },
          autoDiscoveryConfig: { method: { name: 'ad_script', groovyScript: 'println "a##b"' } },
          configChecks: [{ name: 'x', type: 'fetch' }],
        });

        const result = await handlers.handleToolCall('get_configsource_scripts', { configSourceId: 7 });

        expect(mockClient.getConfigSource).toHaveBeenCalledWith(7);
        expect(result.configSourceId).toBe(7);
        expect(result.scripts).toEqual([
          {
            location: 'collectorAttribute (collection method)',
            field: 'groovyScript',
            language: 'groovy',
            scriptType: 'embed',
            content: 'println 1',
          },
          {
            location: 'autoDiscoveryConfig.method (discovery method)',
            field: 'groovyScript',
            language: 'groovy',
            content: 'println "a##b"',
          },
        ]);
      });

      it('should return an empty list when there are no scripts', async () => {
        mockClient.getConfigSource.mockResolvedValue({ id: 8, collectorAttribute: { name: 'snmp' } });
        const result = await handlers.handleToolCall('get_configsource_scripts', { configSourceId: 8 });
        expect(result.scripts).toEqual([]);
      });

      it('should propagate API errors', async () => {
        mockClient.getConfigSource.mockRejectedValue(new Error('404 Not Found'));
        await expect(handlers.handleToolCall('get_configsource_scripts', { configSourceId: 999 }))
          .rejects.toThrow('404 Not Found');
      });
    });

    describe('update_configsource', () => {
      it('should send only the given fields, without the id', async () => {
        const mockUpdated = { id: 5, description: 'updated' };
        mockClient.updateConfigSource.mockResolvedValue(mockUpdated);

        const result = await handlers.handleToolCall('update_configsource', {
          configSourceId: 5,
          description: 'updated',
        });

        expect(mockClient.updateConfigSource).toHaveBeenCalledWith(5, { description: 'updated' });
        expect(result).toEqual(mockUpdated);
      });

      it('should pass configChecks through when it keeps every saved check', async () => {
        mockClient.getConfigSource.mockResolvedValue({ configChecks: [{ id: 1, name: 'cantRetrieve' }] });
        mockClient.updateConfigSource.mockResolvedValue({ id: 5 });
        const configChecks = [
          { id: 1, name: 'cantRetrieve', type: 'fetch' },
          { name: 'anyChange', type: 'ignore', alertLevel: 1, alertEffectiveIval: 60, ackClearAlert: true },
        ];

        await handlers.handleToolCall('update_configsource', { configSourceId: 5, configChecks });

        expect(mockClient.getConfigSource).toHaveBeenCalledWith(5, { fields: 'configChecks' });
        expect(mockClient.updateConfigSource).toHaveBeenCalledWith(5, { configChecks });
      });

      it('refuses an update that would delete saved config checks, naming them and changing nothing', async () => {
        mockClient.getConfigSource.mockResolvedValue({ configChecks: [
          { id: 1, name: 'cantRetrieve' }, { id: 2, name: 'anyChange' }, { id: 3, name: 'valueCheck' },
        ] });
        mockClient.updateConfigSource.mockReset();

        await expect(handlers.handleToolCall('update_configsource', {
          configSourceId: 5, configChecks: [{ id: 2, name: 'anyChange' }],
        })).rejects.toThrow(/would delete 2 saved config check\(s\).*cantRetrieve \(id 1\), valueCheck \(id 3\)/);
        expect(mockClient.updateConfigSource).not.toHaveBeenCalled();
      });

      it('counts a check sent without an id as dropping the saved check of the same name, and refuses an empty array', async () => {
        mockClient.getConfigSource.mockResolvedValue({ configChecks: [{ id: 1, name: 'cantRetrieve' }] });
        mockClient.updateConfigSource.mockReset();

        await expect(handlers.handleToolCall('update_configsource', {
          configSourceId: 5, configChecks: [{ name: 'cantRetrieve', type: 'fetch' }],
        })).rejects.toThrow(/would delete 1 saved config check/);
        await expect(handlers.handleToolCall('update_configsource', { configSourceId: 5, configChecks: [] }))
          .rejects.toThrow(/would delete 1 saved config check/);
        expect(mockClient.updateConfigSource).not.toHaveBeenCalled();
      });

      it('goes ahead with allowConfigCheckRemoval and does not send that flag to LogicMonitor', async () => {
        mockClient.getConfigSource.mockResolvedValue({ configChecks: [{ id: 1, name: 'a' }, { id: 2, name: 'b' }] });
        mockClient.updateConfigSource.mockReset();
        mockClient.updateConfigSource.mockResolvedValue({ id: 5 });

        await handlers.handleToolCall('update_configsource', {
          configSourceId: 5, allowConfigCheckRemoval: 'true', configChecks: '[{"id":2,"name":"b"}]',
        });

        expect(mockClient.updateConfigSource).toHaveBeenCalledWith(5, { configChecks: [{ id: 2, name: 'b' }] });
      });

      it('refuses when the saved checks cannot be read, unless removal is allowed', async () => {
        mockClient.getConfigSource.mockRejectedValue(new Error('boom'));
        mockClient.updateConfigSource.mockReset();
        mockClient.updateConfigSource.mockResolvedValue({ id: 5 });

        await expect(handlers.handleToolCall('update_configsource', {
          configSourceId: 5, configChecks: [{ id: 1, name: 'a' }],
        })).rejects.toThrow(/Could not read the saved config checks.*boom/);
        expect(mockClient.updateConfigSource).not.toHaveBeenCalled();

        await handlers.handleToolCall('update_configsource', {
          configSourceId: 5, allowConfigCheckRemoval: true, configChecks: [{ id: 1, name: 'a' }],
        });
        expect(mockClient.updateConfigSource).toHaveBeenCalledWith(5, { configChecks: [{ id: 1, name: 'a' }] });
      });

      it('does not look anything up when configChecks is not part of the update', async () => {
        mockClient.getConfigSource.mockReset();
        mockClient.updateConfigSource.mockResolvedValue({ id: 5 });
        await handlers.handleToolCall('update_configsource', { configSourceId: 5, description: 'd' });
        expect(mockClient.getConfigSource).not.toHaveBeenCalled();
      });

      it('defaults collectorAttribute.name from collectMethod on update without blanking saved scripts', async () => {
        mockClient.updateConfigSource.mockResolvedValue({ id: 5 });

        await handlers.handleToolCall('update_configsource', {
          configSourceId: 5, collectMethod: 'script', collectorAttribute: { groovyScript: 'println 2' },
        });

        expect(mockClient.updateConfigSource).toHaveBeenCalledWith(5, {
          collectMethod: 'script', collectorAttribute: { name: 'script', groovyScript: 'println 2' },
        });
      });

      it('should propagate API errors', async () => {
        mockClient.updateConfigSource.mockRejectedValue(new Error('400 Bad Request'));
        await expect(handlers.handleToolCall('update_configsource', { configSourceId: 5, fileFormat: 'bogus' }))
          .rejects.toThrow('400 Bad Request');
      });

      it('should send an empty body when only the id is given (no id leaked into the payload)', async () => {
        mockClient.updateConfigSource.mockResolvedValue({ id: 5 });
        await handlers.handleToolCall('update_configsource', { configSourceId: 5 });
        expect(mockClient.updateConfigSource).toHaveBeenCalledWith(5, {});
      });
    });

    describe('delete_configsource', () => {
      it('should delete a configsource by ID', async () => {
        mockClient.deleteConfigSource.mockResolvedValue({});
        const result = await handlers.handleToolCall('delete_configsource', { configSourceId: 5 });
        expect(mockClient.deleteConfigSource).toHaveBeenCalledWith(5);
        expect(result).toEqual({});
      });

      it('should propagate API errors', async () => {
        mockClient.deleteConfigSource.mockRejectedValue(new Error('404 Not Found'));
        await expect(handlers.handleToolCall('delete_configsource', { configSourceId: 999 }))
          .rejects.toThrow('404 Not Found');
      });
    });
  });

  describe('test_topologysource', () => {
    const good = JSON.stringify({ edges: [{ from: 'a', to: 'b', type: 'Flow' }, { from: 'b', to: 'c', type: 'Flow' }] });
    const saved = { id: 7, name: 'T', collectionMethod: 'script', collectorAttribute: { scriptType: 'embed', groovyScript: 'println edges' } };

    beforeEach(() => {
      mockClient.getDevice.mockResolvedValue({ id: 9, preferredCollectorId: 3 } as any);
      mockClient.getCollector.mockResolvedValue({ id: 3, description: 'c', isDown: false } as any);
      mockClient.getTopologySource.mockResolvedValue(saved as any);
      mockClient.executeDebugCommand.mockResolvedValue({ output: `returns 0\noutput:\n${good}\n` } as any);
    });

    it('runs the saved script on the preferred collector with hostId and returns the edges', async () => {
      const result: any = await handlers.handleToolCall('test_topologysource', { topologySourceId: 7, deviceId: 9 });
      expect(mockClient.getTopologySource).toHaveBeenCalledWith(7, expect.objectContaining({ fields: expect.stringContaining('collectorAttribute') }));
      expect(mockClient.executeDebugCommand).toHaveBeenCalledWith('!groovy hostId=9 \nprintln edges', 3);
      expect(result).toMatchObject({ topologySourceId: 7, topologySourceName: 'T', collectorId: 3, returned: true, edgeCount: 2, returnValue: 0 });
      expect(result.edges).toHaveLength(2);
      expect(result.warnings).toBeUndefined();
      expect(result.eriCheck).toBeUndefined();
    });

    it('runs an inline script and caps the edges at maxEdges', async () => {
      const result: any = await handlers.handleToolCall('test_topologysource', { script: 'println x', deviceId: 9, collectorId: 4, maxEdges: 1 });
      expect(mockClient.getTopologySource).not.toHaveBeenCalled();
      expect(mockClient.getDevice).toHaveBeenCalled();
      expect(mockClient.executeDebugCommand).toHaveBeenCalledWith('!groovy hostId=9 \nprintln x', 4);
      expect(result.edgeCount).toBe(2);
      expect(result.edges).toHaveLength(1);
      expect(result.edgesOmitted).toBe(1);
    });

    it('needs exactly one of topologySourceId and script', async () => {
      await expect(handlers.handleToolCall('test_topologysource', { deviceId: 9 })).rejects.toThrow('exactly one of topologySourceId');
      await expect(handlers.handleToolCall('test_topologysource', { topologySourceId: 7, script: 'x', deviceId: 9 })).rejects.toThrow('exactly one of topologySourceId');
    });

    it('refuses a property source and a PowerShell source, and a source with no script', async () => {
      mockClient.getTopologySource.mockResolvedValue({ id: 7, collectionMethod: 'property', collectorAttribute: { properties: '[]' } } as any);
      await expect(handlers.handleToolCall('test_topologysource', { topologySourceId: 7, deviceId: 9 })).rejects.toThrow('no script to run');
      mockClient.getTopologySource.mockResolvedValue({ id: 7, collectionMethod: 'script', collectorAttribute: { scriptType: 'powerShell', groovyScript: 'x' } } as any);
      await expect(handlers.handleToolCall('test_topologysource', { topologySourceId: 7, deviceId: 9 })).rejects.toThrow('PowerShell');
      mockClient.getTopologySource.mockResolvedValue({ id: 7, collectionMethod: 'script', collectorAttribute: { scriptType: 'embed', groovyScript: '' } } as any);
      await expect(handlers.handleToolCall('test_topologysource', { topologySourceId: 7, deviceId: 9 })).rejects.toThrow('no script');
      expect(mockClient.executeDebugCommand).not.toHaveBeenCalled();
    });

    it('fails clearly when the collector is down or missing', async () => {
      mockClient.getCollector.mockResolvedValue({ id: 3, isDown: true } as any);
      await expect(handlers.handleToolCall('test_topologysource', { topologySourceId: 7, deviceId: 9 })).rejects.toThrow('Collector 3 is down');
      mockClient.getDevice.mockResolvedValue({ id: 9 } as any);
      await expect(handlers.handleToolCall('test_topologysource', { topologySourceId: 7, deviceId: 9 })).rejects.toThrow('no preferred collector');
    });

    it('warns when only vertices are printed', async () => {
      mockClient.executeDebugCommand.mockResolvedValue({ output: 'returns 0\n{"vertices":[{"id":"x"}]}\n' } as any);
      const result: any = await handlers.handleToolCall('test_topologysource', { topologySourceId: 7, deviceId: 9 });
      expect(result.returned).toBe(false);
      expect(result.edgeCount).toBe(0);
      expect(result.warnings.join(' ')).toContain('no "edges" array');
      expect(result.warnings.join(' ')).toContain('vertices');
    });

    it('warns about edges without from, to or type, and about output that is not JSON', async () => {
      mockClient.executeDebugCommand.mockResolvedValue({ output: 'returns 0\n{"edges":[{"from":"a","to":"b"},{"from":"a","type":"t"}]}\n' } as any);
      const bad: any = await handlers.handleToolCall('test_topologysource', { topologySourceId: 7, deviceId: 9 });
      expect(bad.warnings[0]).toContain('2 edge(s) lack from, to or type');
      expect(bad.warnings[0]).toContain('edge 0 lacks type');

      mockClient.executeDebugCommand.mockResolvedValue({ output: 'returns 0\nhello\n' } as any);
      const text: any = await handlers.handleToolCall('test_topologysource', { topologySourceId: 7, deviceId: 9 });
      expect(text.returned).toBe(false);
      expect(text.warnings.join(' ')).toContain('no JSON object');
    });

    it('says so when the script printed nothing', async () => {
      mockClient.executeDebugCommand.mockResolvedValue({ output: 'returns 0\noutput:\n' } as any);
      const result: any = await handlers.handleToolCall('test_topologysource', { topologySourceId: 7, deviceId: 9 });
      expect(result.warnings).toHaveLength(1);
      expect(result.warnings[0]).toContain('printed nothing');
    });

    it('returns pending with the session id when the script is still running', async () => {
      mockClient.executeDebugCommand.mockResolvedValue({ sessionId: 's1' } as any);
      const result: any = await handlers.handleToolCall('test_topologysource', { topologySourceId: 7, deviceId: 9, waitSeconds: 0 });
      expect(result).toMatchObject({ pending: true, sessionId: 's1' });
    });

    it('with checkEris lists the edge ends no resource has registered, and says how far it looked', async () => {
      mockClient.listResources.mockResolvedValue({
        total: 3,
        items: [
          { id: 1, autoProperties: [{ name: 'predef.externalresourceid', value: 'a' }] },
          { id: 2, autoProperties: [{ name: 'predef.externalResourceID', value: 'b' }] },
          { id: 3, autoProperties: [{ name: 'other', value: 'c' }] },
        ],
      } as any);
      const result: any = await handlers.handleToolCall('test_topologysource', { topologySourceId: 7, deviceId: 9, checkEris: 'true' });
      expect(result.eriCheck.unregisteredEnds).toEqual(['c']);
      expect(mockClient.listResources).toHaveBeenCalledWith(expect.objectContaining({ filter: 'autoProperties.name:predef.externalresourceid' }));
      expect(result.eriCheck.lookedAt).toContain('the 3 resource(s) that have it');
      expect(result.eriCheck.lookedAt).toContain('Instances of other resources were not checked');
    });

    it('with checkEris also counts the ERIs on the tested resource\'s own instances', async () => {
      mockClient.listResources.mockResolvedValue({
        items: [{ id: 1, autoProperties: [{ name: 'predef.externalresourceid', value: 'a' }] }],
      } as any);
      mockClient.listDeviceDataSources.mockResolvedValue({ items: [{ id: 50, instanceNumber: 2 }, { id: 51, instanceNumber: 0 }] } as any);
      mockClient.listDeviceDataSourceInstances.mockResolvedValue({
        items: [
          { id: 1, autoProperties: [{ name: 'predef.externalResourceID', value: 'b' }] },
          { id: 2, autoProperties: [{ name: 'predef.externalResourceID', value: 'c' }] },
        ],
      } as any);
      const result: any = await handlers.handleToolCall('test_topologysource', { topologySourceId: 7, deviceId: 9, checkEris: 'true' });
      expect(result.eriCheck.unregisteredEnds).toEqual([]);
      expect(mockClient.listDeviceDataSourceInstances).toHaveBeenCalledTimes(1);
      expect(mockClient.listDeviceDataSourceInstances).toHaveBeenCalledWith(9, 50, expect.anything());
      expect(result.eriCheck.lookedAt).toContain('2 instance(s) in 1 DataSource(s) of resource 9');
    });
  });

  describe('TopologySources', () => {
    it('lists topologysources with the default fields', async () => {
      mockClient.listTopologySources.mockResolvedValue({ items: [{ id: 1, name: 't', groovyScript: 'x' }], total: 1 });
      const result = await handlers.handleToolCall('list_topologysources', {});
      expect(result.items).toEqual([{ id: 1, name: 't' }]);
    });

    it('gets a topologysource', async () => {
      mockClient.getTopologySource.mockResolvedValue({ id: 1, name: 't' });
      const result = await handlers.handleToolCall('get_topologysource', { topologySourceId: 1 });
      expect(mockClient.getTopologySource).toHaveBeenCalledWith(1, { fields: undefined });
      expect(result).toEqual({ id: 1, name: 't' });
    });

    it('creates a script source with the script nested in collectorAttribute', async () => {
      mockClient.createTopologySource.mockResolvedValue({ id: 9 });
      await handlers.handleToolCall('create_topologysource', {
        name: 'T', appliesTo: 'true()', collectInterval: 3600, script: 'println 1',
      });
      expect(mockClient.createTopologySource).toHaveBeenCalledWith({
        name: 'T', appliesTo: 'true()', collectInterval: 3600, collectionMethod: 'script',
        collectorAttribute: expect.objectContaining({ name: 'script', scriptType: 'embed', groovyScript: 'println 1' }),
      });
    });

    it('spells PowerShell as powerShell and refuses a missing script or properties', async () => {
      mockClient.createTopologySource.mockResolvedValue({ id: 9 });
      await handlers.handleToolCall('create_topologysource', { name: 'T', appliesTo: 'true()', scriptType: 'powershell', script: 'x' });
      expect(mockClient.createTopologySource).toHaveBeenCalledWith(expect.objectContaining({
        collectorAttribute: expect.objectContaining({ scriptType: 'powerShell' }),
      }));
      await expect(handlers.handleToolCall('create_topologysource', { name: 'T', appliesTo: 'true()' }))
        .rejects.toThrow('needs its Groovy or PowerShell text');
      await expect(handlers.handleToolCall('create_topologysource', { name: 'T', appliesTo: 'true()', collectionMethod: 'property' }))
        .rejects.toThrow('needs "properties"');
    });

    it('updates top-level fields without reading the current source', async () => {
      mockClient.updateTopologySource.mockResolvedValue({ id: 9 });
      await handlers.handleToolCall('update_topologysource', { topologySourceId: 9, description: 'd' });
      expect(mockClient.getTopologySource).not.toHaveBeenCalled();
      expect(mockClient.updateTopologySource).toHaveBeenCalledWith(9, { description: 'd' });
    });

    it('merges a new script into the current collectorAttribute on update', async () => {
      mockClient.getTopologySource.mockResolvedValue({ collectorAttribute: { name: 'script', groovyScript: 'old', scriptType: 'embed', properties: '', linuxScript: 'keep' } });
      mockClient.updateTopologySource.mockResolvedValue({ id: 9 });
      await handlers.handleToolCall('update_topologysource', { topologySourceId: 9, script: 'new' });
      expect(mockClient.getTopologySource).toHaveBeenCalledWith(9, { fields: 'collectorAttribute' });
      expect(mockClient.updateTopologySource).toHaveBeenCalledWith(9, {
        collectorAttribute: expect.objectContaining({ groovyScript: 'new', scriptType: 'embed', linuxScript: 'keep' }),
      });
    });

    it('warns when a created script prints no edges, and when it prints vertices without ERIs', async () => {
      mockClient.createTopologySource.mockResolvedValue({ id: 9, name: 'T' });
      const noEdges: any = await handlers.handleToolCall('create_topologysource', { name: 'T', appliesTo: 'true()', script: 'println "hello"' });
      expect(noEdges.id).toBe(9);
      expect(noEdges.warnings).toHaveLength(1);
      expect(noEdges.warnings[0]).toContain('never mentions "edges"');
      expect(noEdges.warnings[0]).toContain('lm://knowledge/topology-sources');

      const vertices: any = await handlers.handleToolCall('create_topologysource', {
        name: 'T', appliesTo: 'true()', script: 'def r = [edges: [], vertices: [[id: "a"]]]\nprintln JsonOutput.toJson(r)',
      });
      expect(vertices.warnings).toHaveLength(1);
      expect(vertices.warnings[0]).toContain('"vertices"');
      expect(vertices.warnings[0]).toContain('ERI');
    });

    it('gives no warning for a script that prints edges, or one that only comments out vertices', async () => {
      mockClient.createTopologySource.mockResolvedValue({ id: 9 });
      const ok: any = await handlers.handleToolCall('create_topologysource', {
        name: 'T', appliesTo: 'true()',
        script: "// results['vertices'] = []\ndef results = [edges: []]\nresults['edges'] << [from: 'a', to: 'b', type: 'Path']\nprintln results",
      });
      expect(ok).toEqual({ id: 9 });
      const eri: any = await handlers.handleToolCall('create_topologysource', {
        name: 'T', appliesTo: 'true()', script: 'println "edges: vertices keyed by predef.externalResourceID"',
      });
      expect(eri.warnings).toBeUndefined();
    });

    it('does not check a property source, and checks an updated script only when one is sent', async () => {
      mockClient.createTopologySource.mockResolvedValue({ id: 9 });
      const prop: any = await handlers.handleToolCall('create_topologysource', {
        name: 'T', appliesTo: 'true()', collectionMethod: 'property', properties: '[]',
      });
      expect(prop).toEqual({ id: 9 });

      mockClient.updateTopologySource.mockResolvedValue({ id: 9 });
      const rename: any = await handlers.handleToolCall('update_topologysource', { topologySourceId: 9, description: 'd' });
      expect(rename).toEqual({ id: 9 });

      mockClient.getTopologySource.mockResolvedValue({ collectorAttribute: { name: 'script', groovyScript: 'old', scriptType: 'embed' } });
      const bad: any = await handlers.handleToolCall('update_topologysource', { topologySourceId: 9, script: 'println 1' });
      expect(bad.id).toBe(9);
      expect(bad.warnings[0]).toContain('never mentions "edges"');
    });

    it('deletes a topologysource', async () => {
      mockClient.deleteTopologySource.mockResolvedValue({});
      await handlers.handleToolCall('delete_topologysource', { topologySourceId: 9 });
      expect(mockClient.deleteTopologySource).toHaveBeenCalledWith(9);
    });
  });

  describe('PropertySources', () => {
    it('should list propertysources', async () => {
      const mockResponse = { items: [{ id: 1, name: 'test-property' }], total: 1 };
      mockClient.listPropertySources.mockResolvedValue(mockResponse);

      const result = await handlers.handleToolCall('list_propertysources', {});

      expect(result.items).toHaveLength(1);
    });

    it('should get propertysource', async () => {
      const mockPropertySource = { id: 1, name: 'test-property' };
      mockClient.getPropertySource.mockResolvedValue(mockPropertySource);

      const result = await handlers.handleToolCall('get_propertysource', {
        propertySourceId: 1,
      });

      expect(result).toEqual(mockPropertySource);
    });

    describe('create_propertysource', () => {
      it('stores a Groovy script in groovyScript with scriptType embed and empty unused fields', async () => {
        mockClient.createPropertySource.mockResolvedValue({ id: 9 });
        const result = await handlers.handleToolCall('create_propertysource', {
          name: 'addProps_X', appliesTo: 'isWindows()', script: 'println "a.b=1"',
        });
        expect(mockClient.createPropertySource).toHaveBeenCalledWith({
          name: 'addProps_X', appliesTo: 'isWindows()', scriptType: 'embed', groovyScript: 'println "a.b=1"',
          windowsScript: '', linuxScript: '', windowsCmdline: '', linuxCmdline: '',
        });
        expect(result).toEqual({ id: 9 });
      });

      it('spells PowerShell as powerShell and moves windowsScript into groovyScript', async () => {
        mockClient.createPropertySource.mockResolvedValue({ id: 10 });
        await handlers.handleToolCall('create_propertysource', {
          name: 'ps', appliesTo: 'true()', scriptType: 'powershell', windowsScript: 'Write-Host "a=1"',
        });
        expect(mockClient.createPropertySource).toHaveBeenCalledWith(expect.objectContaining({
          scriptType: 'powerShell', groovyScript: 'Write-Host "a=1"', windowsScript: '',
        }));
      });

      it('refuses a PowerShell script sent in both script and windowsScript', async () => {
        await expect(handlers.handleToolCall('create_propertysource', {
          name: 'ps', appliesTo: 'true()', scriptType: 'powerShell', script: 'a', windowsScript: 'b',
        })).rejects.toThrow('both');
        expect(mockClient.createPropertySource).not.toHaveBeenCalled();
      });

      it('refuses a missing script and script text a Groovy type would drop', async () => {
        await expect(handlers.handleToolCall('create_propertysource', { name: 'x', appliesTo: 'true()' }))
          .rejects.toThrow('needs its script text');
        await expect(handlers.handleToolCall('create_propertysource', {
          name: 'x', appliesTo: 'true()', script: 'a', windowsScript: 'b',
        })).rejects.toThrow('only read by the external script type');
        expect(mockClient.createPropertySource).not.toHaveBeenCalled();
      });
    });

    describe('update_propertysource', () => {
      it('sends only the given fields, with script as groovyScript and no id in the body', async () => {
        mockClient.updatePropertySource.mockResolvedValue({ id: 9 });
        await handlers.handleToolCall('update_propertysource', { propertySourceId: 9, appliesTo: 'false()', script: 'new' });
        expect(mockClient.updatePropertySource).toHaveBeenCalledWith(9, { appliesTo: 'false()', groovyScript: 'new' });
      });

      it('sends an empty body when only the id is given', async () => {
        mockClient.updatePropertySource.mockResolvedValue({ id: 9 });
        await handlers.handleToolCall('update_propertysource', { propertySourceId: 9 });
        expect(mockClient.updatePropertySource).toHaveBeenCalledWith(9, {});
      });

      it('normalizes a PowerShell scriptType on update', async () => {
        mockClient.updatePropertySource.mockResolvedValue({ id: 9 });
        await handlers.handleToolCall('update_propertysource', { propertySourceId: 9, scriptType: 'POWERSHELL', script: 'x' });
        expect(mockClient.updatePropertySource).toHaveBeenCalledWith(9, { scriptType: 'powerShell', groovyScript: 'x' });
      });
    });

    describe('delete_propertysource', () => {
      it('deletes by id and propagates API errors', async () => {
        mockClient.deletePropertySource.mockResolvedValue({});
        expect(await handlers.handleToolCall('delete_propertysource', { propertySourceId: 9 })).toEqual({});
        expect(mockClient.deletePropertySource).toHaveBeenCalledWith(9);
        mockClient.deletePropertySource.mockRejectedValue(new Error('404 Not Found'));
        await expect(handlers.handleToolCall('delete_propertysource', { propertySourceId: 1 })).rejects.toThrow('404');
      });
    });
  });

  describe('Device Properties', () => {
    it('should list device properties', async () => {
      const mockResponse = { items: [{ name: 'prop1', value: 'val1' }], total: 1 };
      mockClient.listDeviceProperties.mockResolvedValue(mockResponse);

      const result = await handlers.handleToolCall('list_resource_properties', {
        deviceId: 1,
      });

      expect(result.items).toHaveLength(1);
    });

    it('should update device property', async () => {
      mockClient.getDevice.mockResolvedValue({ id: 1, displayName: 'web-01' });
      mockClient.updateDeviceProperty.mockResolvedValue({ action: 'updated' });

      const result = await handlers.handleToolCall('update_resource_property', {
        deviceId: 1,
        propertyName: 'test.prop',
        value: 'new-value',
      });

      expect(result).toEqual({ action: 'updated', target: { deviceId: 1, displayName: 'web-01' } });
      expect(mockClient.updateDeviceProperty).toHaveBeenCalledWith(1, 'test.prop', 'new-value');
    });

    describe('set_resource_property_bulk', () => {
      beforeEach(() => {
        mockClient.getDevice.mockImplementation(async (id: number) => ({ id, displayName: `dev${id}` }));
        mockClient.listDeviceProperties.mockImplementation(async (id: number) => ({
          items: id === 1 ? [{ name: 'p', value: 'old' }] : id === 2 ? [{ name: 'p', value: 'new' }] : [],
          total: 1,
        }));
        mockClient.updateDeviceProperty.mockResolvedValue({ action: 'updated' });
      });

      it('defaults to a dry run and writes nothing', async () => {
        const result = await handlers.handleToolCall('set_resource_property_bulk', {
          deviceIds: [1, 2, 3], propertyName: 'p', value: 'new',
        });
        expect(result.dryRun).toBe(true);
        expect(result.results.map((r: any) => [r.deviceId, r.oldValue, r.status])).toEqual([
          [1, 'old', 'would-update'], [2, 'new', 'unchanged'], [3, null, 'would-create'],
        ]);
        expect(mockClient.updateDeviceProperty).not.toHaveBeenCalled();
      });

      it('writes only changed resources with dryRun false (string "false" too)', async () => {
        const result = await handlers.handleToolCall('set_resource_property_bulk', {
          deviceIds: '[1,2]', propertyName: 'p', value: 'new', dryRun: 'false',
        });
        expect(result.results.map((r: any) => r.status)).toEqual(['updated', 'unchanged']);
        expect(mockClient.updateDeviceProperty).toHaveBeenCalledTimes(1);
        expect(mockClient.updateDeviceProperty).toHaveBeenCalledWith(1, 'p', 'new');
      });

      it('reports a per-resource error and continues', async () => {
        mockClient.updateDeviceProperty.mockRejectedValueOnce(new Error('403'));
        const result = await handlers.handleToolCall('set_resource_property_bulk', {
          deviceIds: [1, 3], propertyName: 'p', value: 'x', dryRun: false,
        });
        expect(result.results[0]).toMatchObject({ status: 'error', error: '403' });
        expect(result.results[1].deviceId).toBe(3);
      });

      it('selects resources by filter', async () => {
        mockClient.listResources.mockResolvedValue({ items: [{ id: 3, displayName: 'web' }], total: 1 });
        const result = await handlers.handleToolCall('set_resource_property_bulk', {
          filter: 'displayName~"web"', propertyName: 'p', value: 'x',
        });
        expect(result.results[0]).toMatchObject({ deviceId: 3, displayName: 'web', status: 'would-create' });
      });

      it('rejects both or neither selector and more than 100 resources', async () => {
        await expect(handlers.handleToolCall('set_resource_property_bulk', { propertyName: 'p', value: 'x' }))
          .rejects.toThrow(/exactly one of deviceIds or filter/);
        await expect(handlers.handleToolCall('set_resource_property_bulk', {
          deviceIds: [1], filter: 'a', propertyName: 'p', value: 'x',
        })).rejects.toThrow(/exactly one/);
        await expect(handlers.handleToolCall('set_resource_property_bulk', {
          deviceIds: Array.from({ length: 101 }, (_, i) => i + 1), propertyName: 'p', value: 'x',
        })).rejects.toThrow(/limited to 100/);
      });
    });

    it('should delete device property and show which resource was hit', async () => {
      mockClient.getDevice.mockResolvedValue({ id: 1, displayName: 'web-01' });
      mockClient.deleteDeviceProperty.mockResolvedValue({});

      const result = await handlers.handleToolCall('delete_resource_property', {
        deviceId: 1,
        propertyName: 'test.prop',
      });

      expect(result).toEqual({ target: { deviceId: 1, displayName: 'web-01' } });
      expect(mockClient.deleteDeviceProperty).toHaveBeenCalledWith(1, 'test.prop');
    });

    it('still writes when the displayName lookup fails', async () => {
      mockClient.getDevice.mockRejectedValue(new Error('404'));
      mockClient.deleteDeviceProperty.mockResolvedValue({});

      const result = await handlers.handleToolCall('delete_resource_property', {
        deviceId: 1,
        propertyName: 'test.prop',
      });

      expect(result).toEqual({ target: { deviceId: 1, displayName: undefined } });
      expect(mockClient.deleteDeviceProperty).toHaveBeenCalledWith(1, 'test.prop');
    });

    describe('property name guards and delete report', () => {
      beforeEach(() => {
        mockClient.getDevice.mockResolvedValue({ id: 1, displayName: 'web-01' });
        mockClient.updateDeviceProperty.mockResolvedValue({ action: 'created' });
        mockClient.deleteDeviceProperty.mockResolvedValue({});
      });

      it('update_resource_property refuses predef.* and auto.* names before writing', async () => {
        for (const name of ['predef.externalResourceID', 'PREDEF.externalresourceid', 'auto.raweris']) {
          await expect(handlers.handleToolCall('update_resource_property', { deviceId: 1, propertyName: name, value: 'x' }))
            .rejects.toThrow(/set by a PropertySource.*create_propertysource/s);
        }
        expect(mockClient.updateDeviceProperty).not.toHaveBeenCalled();
      });

      it('set_resource_property_bulk refuses predef.* before any lookup or write', async () => {
        await expect(handlers.handleToolCall('set_resource_property_bulk', {
          deviceIds: [1], propertyName: 'predef.externalResourceID', value: 'x', dryRun: false,
        })).rejects.toThrow(/predef\.externalResourceID/);
        expect(mockClient.updateDeviceProperty).not.toHaveBeenCalled();
      });

      it('update_resource_property allows system.categories and adds no warning when it is custom', async () => {
        mockClient.listDeviceProperties.mockResolvedValue({ items: [{ name: 'system.categories', type: 'custom' }], total: 1 });
        const result = await handlers.handleToolCall('update_resource_property', { deviceId: 1, propertyName: 'system.categories', value: 'NoPing' });
        expect(result).toEqual({ action: 'created', target: { deviceId: 1, displayName: 'web-01' } });
      });

      it('update_resource_property warns when the property is stored as a non-custom one', async () => {
        mockClient.listDeviceProperties.mockResolvedValue({ items: [{ name: 'system.hostname', type: 'system' }], total: 1 });
        const result = await handlers.handleToolCall('update_resource_property', { deviceId: 1, propertyName: 'system.hostname', value: 'x' });
        expect(result.warning).toMatch(/system property, not a custom one/);
        expect(result.action).toBe('created');
      });

      it('update_resource_property still returns the write result when the read-back fails', async () => {
        mockClient.listDeviceProperties.mockRejectedValue(new Error('500'));
        const result = await handlers.handleToolCall('update_resource_property', { deviceId: 1, propertyName: 'env', value: 'p' });
        expect(result).toEqual({ action: 'created', target: { deviceId: 1, displayName: 'web-01' } });
      });

      it('delete_resource_property does not call the API for an auto property and says why', async () => {
        mockClient.listDeviceProperties.mockResolvedValue({ items: [{ name: 'predef.externalresourceid', type: 'auto' }], total: 1 });
        const result = await handlers.handleToolCall('delete_resource_property', { deviceId: 1, propertyName: 'predef.externalresourceid' });
        expect(result).toMatchObject({ deleted: false, type: 'auto', target: { deviceId: 1 } });
        expect(result.reason).toMatch(/only custom properties set at this level can be deleted/);
        expect(mockClient.deleteDeviceProperty).not.toHaveBeenCalled();
      });

      it('delete_resource_property explains an inherited property without calling the API', async () => {
        mockClient.listDeviceProperties.mockResolvedValue({ items: [{ name: 'snmp.community', type: 'inherit', inheritedFrom: 'Clients' }], total: 1 });
        const result = await handlers.handleToolCall('delete_resource_property', { deviceId: 1, propertyName: 'snmp.community' });
        expect(result).toMatchObject({ deleted: false, type: 'inherit' });
        expect(result.reason).toContain('delete_resource_group_property');
        expect(mockClient.deleteDeviceProperty).not.toHaveBeenCalled();
      });

      it('delete_resource_property reports deleted: true once the custom property is gone', async () => {
        mockClient.listDeviceProperties
          .mockResolvedValueOnce({ items: [{ name: 'env', type: 'custom' }], total: 1 })
          .mockResolvedValueOnce({ items: [], total: 1 });
        const result = await handlers.handleToolCall('delete_resource_property', { deviceId: 1, propertyName: 'env' });
        expect(result).toEqual({ deleted: true, target: { deviceId: 1, displayName: 'web-01' } });
        expect(mockClient.deleteDeviceProperty).toHaveBeenCalledWith(1, 'env');
      });

      it('delete_resource_property notes an inherited value that now applies', async () => {
        mockClient.listDeviceProperties
          .mockResolvedValueOnce({ items: [{ name: 'env', type: 'custom' }], total: 1 })
          .mockResolvedValueOnce({ items: [{ name: 'env', type: 'inherit', inheritedFrom: 'Clients/WEE' }], total: 1 });
        const result = await handlers.handleToolCall('delete_resource_property', { deviceId: 1, propertyName: 'env' });
        expect(result.deleted).toBe(true);
        expect(result.note).toContain('Clients/WEE');
      });

      it('delete_resource_property reports deleted: false when the custom property is still there', async () => {
        mockClient.listDeviceProperties.mockResolvedValue({ items: [{ name: 'env', type: 'custom' }], total: 1 });
        const result = await handlers.handleToolCall('delete_resource_property', { deviceId: 1, propertyName: 'env' });
        expect(result.deleted).toBe(false);
        expect(result.reason).toMatch(/still a custom property/);
      });

      it('delete_resource_property returns the plain result when the lookups fail', async () => {
        mockClient.listDeviceProperties.mockRejectedValue(new Error('500'));
        const result = await handlers.handleToolCall('delete_resource_property', { deviceId: 1, propertyName: 'env' });
        expect(result).toEqual({ target: { deviceId: 1, displayName: 'web-01' } });
        expect(mockClient.deleteDeviceProperty).toHaveBeenCalledWith(1, 'env');
      });
    });

    it('should delete device group property', async () => {
      mockClient.deleteDeviceGroupProperty.mockResolvedValue({});

      await handlers.handleToolCall('delete_resource_group_property', {
        groupId: 2,
        propertyName: 'test.prop',
      });

      expect(mockClient.deleteDeviceGroupProperty).toHaveBeenCalledWith(2, 'test.prop');
    });

    it('schedule_group_discovery coerces string booleans, walks subgroups and schedules each device once', async () => {
      mockClient.getDeviceGroup.mockResolvedValue({ id: 10, name: 'Prod' } as any);
      mockClient.listDeviceGroupDevices.mockImplementation(async (id: number) => ({ items: id === 10 ? [{ id: 1 }, { id: 2 }] : [{ id: 2 }, { id: 3 }] }) as any);
      mockClient.listDeviceGroupSubgroups.mockImplementation(async (id: number) => ({ items: id === 10 ? [{ id: 11 }] : [] }) as any);
      mockClient.scheduleDeviceDiscovery.mockReset();
      mockClient.scheduleDeviceDiscovery.mockResolvedValue({} as any);

      const result: any = await handlers.handleToolCall('schedule_group_discovery', { groupId: 10, includeSubgroups: 'true' });

      expect(result).toMatchObject({ scheduled: 3, failed: 0, complete: true, totalDevices: 3, groupsWalked: 2, scheduledDeviceIds: [1, 2, 3] });
      expect(mockClient.scheduleDeviceDiscovery).toHaveBeenCalledTimes(3);
    });

    it('schedule_group_discovery refuses a bad groupId or maxDevices', async () => {
      await expect(handlers.handleToolCall('schedule_group_discovery', {})).rejects.toThrow(/groupId/);
      await expect(handlers.handleToolCall('schedule_group_discovery', { groupId: 1, maxDevices: 5000 })).rejects.toThrow(/maxDevices/);
    });

    it('should schedule device discovery', async () => {
      mockClient.scheduleDeviceDiscovery.mockResolvedValue({});

      const result = await handlers.handleToolCall('schedule_resource_discovery', {
        deviceId: 6415,
      });

      expect(result).toMatchObject({ scheduled: true, deviceId: 6415, response: {} });
      expect(result.hint).toContain('list_resource_instances');
      expect(mockClient.scheduleDeviceDiscovery).toHaveBeenCalledWith(6415);
    });
  });

  describe('Query Parameter in List Tools', () => {
    it('should list devices with query parameter', async () => {
      const mockResponse = { items: [], total: 0 };
      mockClient.listResources.mockResolvedValue(mockResponse);

      await handlers.handleToolCall('list_resources', {
        query: 'server',
      });

      expect(mockClient.listResources).toHaveBeenCalled();
    });

    it('should list alerts with query parameter', async () => {
      const mockResponse = { items: [], total: 0 };
      mockClient.listAlerts.mockResolvedValue(mockResponse);

      await handlers.handleToolCall('list_alerts', {
        query: 'critical',
      });

      expect(mockClient.listAlerts).toHaveBeenCalled();
    });

    it('should list audit logs with query parameter', async () => {
      const mockResponse = { items: [], total: 0 };
      mockClient.listAuditLogs.mockResolvedValue(mockResponse);

      await handlers.handleToolCall('list_audit_logs', {
        query: 'user',
      });

      expect(mockClient.listAuditLogs).toHaveBeenCalled();
    });
  });

  describe('Audit Logs', () => {
    it('should list audit logs', async () => {
      const mockResponse = { items: [{ id: 1, description: 'test log' }], total: 1 };
      mockClient.listAuditLogs.mockResolvedValue(mockResponse);

      const result = await handlers.handleToolCall('list_audit_logs', {});

      expect(result.items).toHaveLength(1);
    });

    it('should get audit log', async () => {
      const mockLog = { id: 1, description: 'test log' };
      mockClient.getAuditLog.mockResolvedValue(mockLog);

      const result = await handlers.handleToolCall('get_audit_log', {
        auditLogId: 1,
      });

      expect(result).toEqual(mockLog);
    });

    it('should throw when combining query and filter (LM API cannot mix OR-expanded query with AND filter)', async () => {
      try {
        await handlers.handleToolCall('list_audit_logs', {
          query: 'WEE',
          filter: 'happenedOn>1730851200',
        });
        throw new Error('expected handleToolCall to throw');
      } catch (error) {
        expect(error).toBeInstanceOf(MCPError);
        const mcpError = error as MCPError;
        expect(mcpError.suggestions?.join('\n')).toContain('username~"*WEE*",happenedOn>1730851200');
        expect(mcpError.suggestions?.join('\n')).toContain('description~"*WEE*",happenedOn>1730851200');
        expect(mcpError.suggestions?.join('\n')).toContain('ip~"*WEE*",happenedOn>1730851200');
      }

      expect(mockClient.listAuditLogs).not.toHaveBeenCalled();
    });
  });

  describe('Integration Logs', () => {
    it('should list integration logs', async () => {
      const mockResponse = {
        items: [{ id: 1, happenedOnMs: 1730851200000, integrationName: 'ServiceNow', alertId: 'SV1', alertInstanceId: 'inst1', httpResponseCode: 200 }],
        total: 1,
      };
      mockClient.listIntegrationLogs.mockResolvedValue(mockResponse);

      const result = await handlers.handleToolCall('list_integration_logs', {});

      expect(result.items).toHaveLength(1);
      expect(mockClient.listIntegrationLogs).toHaveBeenCalled();
    });

    it('should list integration logs with query parameter', async () => {
      const mockResponse = { items: [], total: 0 };
      mockClient.listIntegrationLogs.mockResolvedValue(mockResponse);

      await handlers.handleToolCall('list_integration_logs', {
        query: 'ServiceNow',
      });

      expect(mockClient.listIntegrationLogs).toHaveBeenCalledWith(
        expect.objectContaining({ filter: 'integrationName~"*ServiceNow*"' }),
      );
    });

    it('should pass through sort and filter for integration logs', async () => {
      const mockResponse = { items: [], total: 0 };
      mockClient.listIntegrationLogs.mockResolvedValue(mockResponse);

      await handlers.handleToolCall('list_integration_logs', {
        filter: 'httpResponseCode!:200',
        sort: '-happenedOnMs',
      });

      expect(mockClient.listIntegrationLogs).toHaveBeenCalledWith(
        expect.objectContaining({ filter: 'httpResponseCode!:200', sort: '-happenedOnMs' }),
      );
    });
  });

  describe('Access Groups', () => {
    it('should list access groups', async () => {
      const mockResponse = { items: [{ id: 1, name: 'test-group' }], total: 1 };
      mockClient.listAccessGroups.mockResolvedValue(mockResponse);

      const result = await handlers.handleToolCall('list_access_groups', {});

      expect(result.items).toHaveLength(1);
    });

    it('should get access group', async () => {
      const mockGroup = { id: 1, name: 'test-group' };
      mockClient.getAccessGroup.mockResolvedValue(mockGroup);

      const result = await handlers.handleToolCall('get_access_group', {
        accessGroupId: 1,
      });

      expect(result).toEqual(mockGroup);
    });

    it('should create access group', async () => {
      const mockGroup = { id: 1, name: 'new-group' };
      mockClient.createAccessGroup.mockResolvedValue(mockGroup);

      const result = await handlers.handleToolCall('create_access_group', {
        name: 'new-group',
        description: 'Test group',
      });

      expect(result).toEqual(mockGroup);
    });

    it('should update access group', async () => {
      const mockGroup = { id: 1, name: 'updated-group' };
      mockClient.updateAccessGroup.mockResolvedValue(mockGroup);

      const result = await handlers.handleToolCall('update_access_group', {
        accessGroupId: 1,
        name: 'updated-group',
      });

      expect(result).toEqual(mockGroup);
    });

    it('should delete access group', async () => {
      mockClient.deleteAccessGroup.mockResolvedValue({});

      const result = await handlers.handleToolCall('delete_access_group', {
        accessGroupId: 1,
      });

      expect(result).toEqual({});
    });
  });

  describe('Error Handling', () => {
    it('should throw error for unknown tool', async () => {
      await expect(
        handlers.handleToolCall('unknown_tool', {}),
      ).rejects.toThrow('Unknown tool: unknown_tool');
    });

    it('should handle LogicMonitorApiError', async () => {
      const apiError = new LogicMonitorApiError(
        'API Error',
        {
          status: 404,
          errorCode: 1404,
          errorMessage: 'Resource not found',
          errorDetail: 'Resource with ID 123 not found',
          path: '/api/v1/device/123',
          duration: 100,
        },
      );

      mockClient.getDevice.mockRejectedValue(apiError);

      await expect(
        handlers.handleToolCall('get_resource', { deviceId: 123 }),
      ).rejects.toThrow();
    });

    it('answers a 404 on a group lookup with a hint to find the id, not permission or name fixes', async () => {
      mockClient.getDeviceGroup.mockRejectedValue(new LogicMonitorApiError('API Error', {
        status: 404,
        errorCode: 1404,
        errorMessage: 'The hostgroup ID <999999> is not found.',
        path: '/device/groups/999999',
      }));

      const error: any = await handlers.handleToolCall('schedule_group_discovery', { groupId: 999999 }).catch(e => e);

      expect(error).toBeInstanceOf(MCPError);
      expect(error.code).toBe('GROUP_NOT_FOUND');
      expect(error.message).toContain('999999');
      const hint = (error.suggestions ?? []).join(' ');
      expect(hint).toContain('list_resource_groups');
      expect(hint).not.toMatch(/permissions|parent group path|unique/i);
    });

    it('keeps the parent-path and name hints for a 404 on a group create', async () => {
      mockClient.createDeviceGroup.mockRejectedValue(new LogicMonitorApiError('API Error', {
        status: 404,
        errorCode: 1404,
        errorMessage: 'Parent group not found',
        path: '/device/groups',
      }));

      const error: any = await handlers.handleToolCall('create_resource_group', { name: 'x', parentId: 999999 }).catch(e => e);

      expect(error.code).toBe('GROUP_NOT_FOUND');
      expect((error.suggestions ?? []).join(' ')).toMatch(/parent group path/);
    });

    it('reports an invalid argument as INVALID_PARAMETERS without blaming credentials', async () => {
      const error: any = await handlers.handleToolCall('create_netscan', { name: 'n', method: 'nmap', collectorId: 1 }).catch(e => e);

      expect(error).toBeInstanceOf(MCPError);
      expect(error.code).toBe('INVALID_PARAMETERS');
      expect(error.message).toMatch(/subnet is required/);
      expect((error.suggestions ?? []).join(' ')).not.toMatch(/credentials|server logs|endpoint/i);
      expect(mockClient.createNetscan).not.toHaveBeenCalled();
    });

    describe('HTTP 403 handling', () => {
      const forbidden = (message: string) => new LogicMonitorApiError('API Error', {
        status: 403, errorCode: 1403, errorMessage: message, errorDetail: null, path: '/website/groups/1', duration: 5,
      });

      it('explains a state conflict with LogicMonitor\'s own message instead of blaming the token', async () => {
        mockClient.deleteWebsiteGroup.mockRejectedValue(forbidden('Please delete all websites and subfolers in this folder first.'));

        const error: any = await handlers.handleToolCall('delete_website_group', { groupId: 1 }).catch(e => e);

        expect(error).toBeInstanceOf(MCPError);
        expect(error.code).toBe('OPERATION_NOT_ALLOWED');
        const text = (error.suggestions ?? []).join(' ');
        expect(text).toContain('Please delete all websites and subfolers in this folder first.');
        expect(text).toMatch(/Move or delete what the object still contains/);
        expect(text).not.toMatch(/LM_BEARER_TOKEN/);
      });

      it('keeps the token and permission advice for genuine permission errors', async () => {
        mockClient.deleteWebsiteGroup.mockRejectedValue(forbidden('User does not have permission to delete this group'));

        const error: any = await handlers.handleToolCall('delete_website_group', { groupId: 1 }).catch(e => e);

        expect(error.code).toBe('INSUFFICIENT_PERMISSIONS');
        expect((error.suggestions ?? []).join(' ')).toMatch(/LM_BEARER_TOKEN/);
      });

      it('treats a 403 with no message as a permission problem', async () => {
        mockClient.deleteWebsiteGroup.mockRejectedValue(forbidden(''));

        const error: any = await handlers.handleToolCall('delete_website_group', { groupId: 1 }).catch(e => e);

        expect(error.code).toBe('INSUFFICIENT_PERMISSIONS');
      });

      it('classifies messages', () => {
        expect(looksLikePermissionDenial('Forbidden')).toBe(true);
        expect(looksLikePermissionDenial('Insufficient privileges for this role')).toBe(true);
        expect(looksLikePermissionDenial('Access is denied')).toBe(true);
        expect(looksLikePermissionDenial('The token has expired')).toBe(true);
        expect(looksLikePermissionDenial('Please delete all websites and subfolers in this folder first.')).toBe(false);
        expect(looksLikePermissionDenial('The collector is in use')).toBe(false);
      });
    });

    describe('HTTP 500 handling', () => {
      const serverError = (message: string) => new LogicMonitorApiError('API Error', {
        status: 500, errorCode: 1500, errorMessage: message, errorDetail: null, path: '/dashboard/dashboards', duration: 5,
      });

      it('shows a validation message sent as HTTP 500 as that message, with no wait-and-retry advice', async () => {
        mockClient.createDashboard.mockRejectedValue(serverError('The dashboards description can contain up to 255 characters'));

        const error: any = await handlers.handleToolCall('create_dashboard', { name: 'd' }).catch(e => e);

        expect(error).toBeInstanceOf(MCPError);
        expect(error.code).toBe('INVALID_PARAMETERS');
        expect(error.message).toBe('The dashboards description can contain up to 255 characters');
        const text = (error.suggestions ?? []).join(' ');
        expect(text).toContain('The dashboards description can contain up to 255 characters');
        expect(text).toMatch(/not an outage/);
        expect(text).toMatch(/retrying the same input will fail/);
        expect(text).not.toMatch(/experiencing issues|Wait a few moments/);
      });

      it('keeps the retry advice for a 500 with no message or an infrastructure message', async () => {
        for (const message of ['', 'Internal Server Error', 'Service temporarily unavailable, please try again']) {
          mockClient.createDashboard.mockRejectedValue(serverError(message));

          const error: any = await handlers.handleToolCall('create_dashboard', { name: 'd' }).catch(e => e);

          expect(error.code).toBe('API_REQUEST_FAILED');
          expect((error.suggestions ?? []).join(' ')).toMatch(/Wait a few moments and retry/);
        }
      });

      it('classifies messages', () => {
        expect(looksLikeValidationMessage('The dashboards name can contain up to 128 characters')).toBe(true);
        expect(looksLikeValidationMessage('Name cannot be empty')).toBe(true);
        expect(looksLikeValidationMessage('Invalid value for field appliesTo')).toBe(true);
        expect(looksLikeValidationMessage('Internal Server Error')).toBe(false);
        expect(looksLikeValidationMessage('Request timed out')).toBe(false);
        expect(looksLikeValidationMessage('')).toBe(false);
      });
    });

    it('should handle generic errors', async () => {
      const error = new Error('Generic error');
      mockClient.getDevice.mockRejectedValue(error);

      await expect(
        handlers.handleToolCall('get_resource', { deviceId: 123 }),
      ).rejects.toThrow('Generic error');
    });

    it('should handle non-Error objects', async () => {
      mockClient.getDevice.mockRejectedValue('string error');

      // Non-Error rejections are re-thrown as-is
      await expect(
        handlers.handleToolCall('get_resource', { deviceId: 123 }),
      ).rejects.toBe('string error');
    });
  });

  describe('formatResponse', () => {
    it('should format response as JSON', () => {
      const data = { id: 1, name: 'test' };
      const formatted = handlers.formatResponse(data);

      expect(formatted).toContain('"id": 1');
      expect(formatted).toContain('"name": "test"');
    });

    it('should format arrays', () => {
      const data = [{ id: 1 }, { id: 2 }];
      const formatted = handlers.formatResponse(data);

      expect(formatted).toContain('[');
      expect(formatted).toContain(']');
    });

    it('should format nested objects', () => {
      const data = { user: { id: 1, profile: { name: 'test' } } };
      const formatted = handlers.formatResponse(data);

      expect(formatted).toContain('"user"');
      expect(formatted).toContain('"profile"');
    });
  });

  describe('Additional Tools', () => {
    it('should handle list_resource_datasources', async () => {
      const mockResponse = { items: [], total: 0 };
      mockClient.listDeviceDataSources.mockResolvedValue(mockResponse);

      await handlers.handleToolCall('list_resource_datasources', {
        deviceId: 1,
      });

      expect(mockClient.listDeviceDataSources).toHaveBeenCalledWith(1, {
        size: undefined,
        offset: undefined,
        filter: undefined,
        fields: undefined,
        autoPaginate: undefined,
      });
    });

    it('should handle list_datasource_resources', async () => {
      const mockResponse = { items: [], total: 0 };
      mockClient.listDataSourceDevices.mockResolvedValue(mockResponse);

      await handlers.handleToolCall('list_datasource_resources', {
        dataSourceId: 160,
        filter: 'displayName~*server*',
      });

      expect(mockClient.listDataSourceDevices).toHaveBeenCalledWith(160, {
        size: undefined,
        offset: undefined,
        filter: 'displayName~*server*',
        fields: undefined,
        autoPaginate: undefined,
      });
    });

    it('should handle get_resource_datasource', async () => {
      const mockDS = { id: 1, dataSourceId: 2 };
      mockClient.getDeviceDataSource.mockResolvedValue(mockDS);

      const result = await handlers.handleToolCall('get_resource_datasource', {
        deviceId: 1,
        deviceDataSourceId: 2,
      });

      expect(result).toEqual(mockDS);
    });

    it('should handle update_resource_datasource', async () => {
      mockClient.updateDeviceDataSource.mockResolvedValue({});

      await handlers.handleToolCall('update_resource_datasource', {
        deviceId: 1,
        deviceDataSourceId: 2,
        disableAlerting: true,
        stopMonitoring: false,
      });

      expect(mockClient.updateDeviceDataSource).toHaveBeenCalledWith(1, 2, {
        disableAlerting: true,
        stopMonitoring: false,
      });
    });

    it('update_resource_datasource coerces string booleans from MCP clients', async () => {
      mockClient.updateDeviceDataSource.mockResolvedValue({});

      await handlers.handleToolCall('update_resource_datasource', {
        deviceId: 1,
        deviceDataSourceId: 2,
        stopMonitoring: 'true',
        disableAlerting: 'false',
      });

      expect(mockClient.updateDeviceDataSource).toHaveBeenCalledWith(1, 2, {
        stopMonitoring: true,
        disableAlerting: false,
      });
    });

    it('update_resource_datasource explains a 405 from LogicMonitor', async () => {
      mockClient.updateDeviceDataSource.mockRejectedValue(new LogicMonitorApiError('LogicMonitor API Error: 405', {
        status: 405, errorCode: 1400, errorMessage: 'HTTP 405 Method Not Allowed', path: '/device/devices/1/devicedatasources/2',
      }));

      const err: any = await handlers.handleToolCall('update_resource_datasource', {
        deviceId: 1, deviceDataSourceId: 2, stopMonitoring: true,
      }).catch((e: any) => e);

      expect(err).toBeInstanceOf(Error);
      expect(err.message).toMatch(/does not allow changing a resource datasource/);
      expect(JSON.stringify(err)).toMatch(/create_resource_sdt/);
    });

    it('should handle escalation chains', async () => {
      const mockChain = { id: 1, name: 'test-chain' };
      mockClient.listEscalationChains.mockResolvedValue({ items: [mockChain], total: 1 });
      mockClient.getEscalationChain.mockResolvedValue(mockChain);
      mockClient.createEscalationChain.mockResolvedValue(mockChain);
      mockClient.updateEscalationChain.mockResolvedValue(mockChain);
      mockClient.deleteEscalationChain.mockResolvedValue({});

      await handlers.handleToolCall('list_escalation_chains', {});
      await handlers.handleToolCall('get_escalation_chain', { chainId: 1 });
      await handlers.handleToolCall('create_escalation_chain', {
        name: 'new-chain',
        description: 'Test',
      });
      await handlers.handleToolCall('update_escalation_chain', {
        chainId: 1,
        name: 'updated',
      });
      await handlers.handleToolCall('delete_escalation_chain', { chainId: 1 });

      expect(mockClient.listEscalationChains).toHaveBeenCalled();
      expect(mockClient.getEscalationChain).toHaveBeenCalled();
      expect(mockClient.createEscalationChain).toHaveBeenCalled();
      expect(mockClient.updateEscalationChain).toHaveBeenCalled();
      expect(mockClient.deleteEscalationChain).toHaveBeenCalled();
    });

    it('should handle recipients and recipient groups', async () => {
      const mockRecipient = { id: 1, type: 'email', addr: 'test@example.com' };
      const mockGroup = { id: 1, name: 'test-group' };

      mockClient.createRecipient.mockResolvedValue(mockRecipient);
      mockClient.updateRecipient.mockResolvedValue(mockRecipient);
      mockClient.deleteRecipient.mockResolvedValue({});
      mockClient.createRecipientGroup.mockResolvedValue(mockGroup);
      mockClient.updateRecipientGroup.mockResolvedValue(mockGroup);
      mockClient.deleteRecipientGroup.mockResolvedValue({});

      await handlers.handleToolCall('create_recipient', {
        type: 'email',
        addr: 'test@example.com',
      });
      await handlers.handleToolCall('update_recipient', {
        recipientId: 1,
        addr: 'new@example.com',
      });
      await handlers.handleToolCall('delete_recipient', { recipientId: 1 });
      await handlers.handleToolCall('create_recipient_group', { name: 'test-group' });
      await handlers.handleToolCall('update_recipient_group', {
        groupId: 1,
        name: 'updated',
      });
      await handlers.handleToolCall('delete_recipient_group', { groupId: 1 });

      expect(mockClient.createRecipient).toHaveBeenCalled();
      expect(mockClient.updateRecipient).toHaveBeenCalled();
      expect(mockClient.deleteRecipient).toHaveBeenCalled();
      expect(mockClient.createRecipientGroup).toHaveBeenCalled();
      expect(mockClient.updateRecipientGroup).toHaveBeenCalled();
      expect(mockClient.deleteRecipientGroup).toHaveBeenCalled();
    });

    it('should handle alert rules', async () => {
      const mockRule = { id: 1, name: 'test-rule' };
      mockClient.createAlertRule.mockResolvedValue(mockRule);
      mockClient.updateAlertRule.mockResolvedValue(mockRule);
      mockClient.deleteAlertRule.mockResolvedValue({});

      await handlers.handleToolCall('create_alert_rule', {
        name: 'test-rule',
        escalationChainId: 1,
      });
      await handlers.handleToolCall('update_alert_rule', {
        ruleId: 1,
        name: 'updated',
      });
      await handlers.handleToolCall('delete_alert_rule', { ruleId: 1 });

      expect(mockClient.createAlertRule).toHaveBeenCalled();
      expect(mockClient.updateAlertRule).toHaveBeenCalled();
      expect(mockClient.deleteAlertRule).toHaveBeenCalled();
    });

    it('sends the escalation chain under the API field name escalatingChainId', async () => {
      mockClient.createAlertRule.mockResolvedValue({ id: 1 });
      mockClient.updateAlertRule.mockResolvedValue({ id: 1 });

      await handlers.handleToolCall('create_alert_rule', { name: 'r', priority: 5, escalationChainId: 7 });
      const created = mockClient.createAlertRule.mock.calls[0][0];
      expect(created.escalatingChainId).toBe(7);
      expect(created.escalationChainId).toBeUndefined();

      await handlers.handleToolCall('update_alert_rule', { ruleId: 1, escalationChainId: 9 });
      const [ruleId, updated] = mockClient.updateAlertRule.mock.calls[0];
      expect(ruleId).toBe(1);
      expect(updated.escalatingChainId).toBe(9);
      expect(updated.escalationChainId).toBeUndefined();
    });

    it('sends alert rule matching conditions as API fields', async () => {
      mockClient.createAlertRule.mockResolvedValue({ id: 1 });
      mockClient.updateAlertRule.mockResolvedValue({ id: 1 });

      await handlers.handleToolCall('create_alert_rule', {
        name: 'r', escalationChainId: 7, deviceGroups: ['Production*'], datasource: 'CPU*', datapoint: 'Busy*', severity: 'error',
      });
      expect(mockClient.createAlertRule.mock.calls[0][0]).toMatchObject({
        escalatingChainId: 7, deviceGroups: ['Production*'], datasource: 'CPU*', datapoint: 'Busy*', levelStr: 'Error',
      });

      await handlers.handleToolCall('update_alert_rule', { ruleId: 1, severity: 'critical' });
      expect(mockClient.updateAlertRule.mock.calls[0]).toEqual([1, { levelStr: 'Critical' }]);
    });

    it('turns deviceId, deviceGroupId and websiteId into opsnote scopes', async () => {
      mockClient.createOpsNote.mockResolvedValue({ id: 1 });
      mockClient.updateOpsNote.mockResolvedValue({ id: 1 });

      await handlers.handleToolCall('create_opsnote', { note: 'n', deviceId: 5, happenOnInSec: 1699889400, tags: ['deploy'] });
      expect(mockClient.createOpsNote.mock.calls[0][0]).toEqual({
        note: 'n', scopes: [{ type: 'device', deviceId: 5 }], happenOnInSec: 1699889400, tags: [{ name: 'deploy' }],
      });

      await handlers.handleToolCall('update_opsnote', { opsNoteId: 'abc', happenOnInSec: 1699889500 });
      expect(mockClient.updateOpsNote.mock.calls[0]).toEqual(['abc', { happenOnInSec: 1699889500 }]);
    });

    it('sends sharable and widgetTokens when creating a dashboard', async () => {
      mockClient.createDashboard.mockResolvedValue({ id: 1 });
      await handlers.handleToolCall('create_dashboard', { name: 'd', sharable: false, widgetTokens: [{ name: 'a', value: 'b' }] });
      expect(mockClient.createDashboard.mock.calls[0][0]).toEqual({
        name: 'd', sharable: false, widgetTokens: [{ name: 'a', value: 'b' }],
      });
    });

    it('should handle opsnotes', async () => {
      const mockNote = { id: 1, note: 'test note' };
      mockClient.createOpsNote.mockResolvedValue(mockNote);
      mockClient.updateOpsNote.mockResolvedValue(mockNote);
      mockClient.deleteOpsNote.mockResolvedValue({});

      await handlers.handleToolCall('create_opsnote', {
        note: 'test note',
        scopes: [],
      });
      await handlers.handleToolCall('update_opsnote', {
        opsNoteId: 1,
        note: 'updated',
      });
      await handlers.handleToolCall('delete_opsnote', { opsNoteId: 1 });

      expect(mockClient.createOpsNote).toHaveBeenCalled();
      expect(mockClient.updateOpsNote).toHaveBeenCalled();
      expect(mockClient.deleteOpsNote).toHaveBeenCalled();
    });

    describe('netscans', () => {
      beforeEach(() => {
        mockClient.createNetscan.mockResolvedValue({ id: 1 });
        mockClient.updateNetscan.mockResolvedValue({ id: 1 });
      });

      it('creates an nmap scan with the body LogicMonitor expects', async () => {
        await handlers.handleToolCall('create_netscan', {
          name: 'n', method: 'nmap', collectorId: 12, subnet: '10.0.1.0/24', defaultGroup: 5,
          schedule: { type: 'daily', cron: '00 02 * * *', timezone: 'America/New_York' },
        });

        expect(mockClient.createNetscan).toHaveBeenCalledWith({
          name: 'n', method: 'nmap', collector: 12, subnet: '10.0.1.0/24',
          schedule: { type: 'daily', cron: '00 02 * * *', timezone: 'America/New_York' },
          duplicate: { type: 1 }, ports: { isGlobalDefault: true, value: '' },
          ddr: { assignment: [{ group: 5, action: 'Include', disableAlerting: false, type: 1, query: '' }] },
        });
      });

      it('rejects an invalid scan before calling the API', async () => {
        await expect(handlers.handleToolCall('create_netscan', { name: 'n', method: 'nmap', collectorId: 1 })).rejects.toThrow(/subnet is required/);
        await expect(handlers.handleToolCall('create_netscan', { name: 'n', method: 'nmap', collectorId: 1, subnet: 's', schedule: { type: 'daily' } })).rejects.toThrow(/cron/);
        expect(mockClient.createNetscan).not.toHaveBeenCalled();
      });

      it('updates without looking the method up when only common fields change', async () => {
        await handlers.handleToolCall('update_netscan', { netscanId: 3, name: 'x', reason: 'why' });

        expect(mockClient.getNetscan).not.toHaveBeenCalled();
        expect(mockClient.updateNetscan).toHaveBeenCalledWith(3, { name: 'x' }, { reason: 'why' });
      });

      it('looks the method up when a method-specific setting changes', async () => {
        mockClient.getNetscan.mockResolvedValue({ method: 'script' });

        await handlers.handleToolCall('update_netscan', { netscanId: 3, groovyScript: 'x', defaultGroup: 2 });
        expect(mockClient.getNetscan).toHaveBeenCalledWith(3, { fields: 'method' });
        expect(mockClient.updateNetscan).toHaveBeenCalledWith(3, { groovyScript: 'x', defaultGroup: 2 }, undefined);

        await expect(handlers.handleToolCall('update_netscan', { netscanId: 3, subnet: 's' })).rejects.toThrow(/does not apply to a script scan/);
      });

      it('lists, creates, updates and deletes NetScan groups', async () => {
        mockClient.listNetscanGroups.mockResolvedValue({ total: 1, items: [{ id: 1, name: '@default' }] });
        mockClient.createNetscanGroup.mockResolvedValue({ id: 20 });
        mockClient.updateNetscanGroup.mockResolvedValue({ id: 20 });
        mockClient.deleteNetscanGroup.mockResolvedValue({});

        const listed = await handlers.handleToolCall('list_netscan_groups', {});
        expect(listed.items[0].name).toBe('@default');
        await handlers.handleToolCall('create_netscan_group', { name: 'g', description: 'd' });
        expect(mockClient.createNetscanGroup).toHaveBeenCalledWith({ name: 'g', description: 'd' });
        await handlers.handleToolCall('update_netscan_group', { groupId: 20, description: 'x' });
        expect(mockClient.updateNetscanGroup).toHaveBeenCalledWith(20, { description: 'x' });
        await handlers.handleToolCall('delete_netscan_group', { groupId: 20 });
        expect(mockClient.deleteNetscanGroup).toHaveBeenCalledWith(20);
      });
    });

    it('should handle netscans and integrations', async () => {
      const mockNetscan = { id: 1, name: 'test-netscan' };
      const mockIntegration = { id: 1, name: 'test-integration' };

      mockClient.createNetscan.mockResolvedValue(mockNetscan);
      mockClient.updateNetscan.mockResolvedValue(mockNetscan);
      mockClient.deleteNetscan.mockResolvedValue({});
      mockClient.createIntegration.mockResolvedValue(mockIntegration);
      mockClient.updateIntegration.mockResolvedValue(mockIntegration);
      mockClient.deleteIntegration.mockResolvedValue({});

      await handlers.handleToolCall('create_netscan', {
        name: 'test-netscan',
        method: 'script',
        collectorId: 1,
        scriptType: 'external',
        scriptPath: 'devices.csv',
      });
      await handlers.handleToolCall('update_netscan', {
        netscanId: 1,
        name: 'updated',
      });
      await handlers.handleToolCall('delete_netscan', { netscanId: 1 });
      await handlers.handleToolCall('create_integration', {
        name: 'test-integration',
        type: 'webhook',
      });
      await handlers.handleToolCall('update_integration', {
        integrationId: 1,
        name: 'updated',
      });
      await handlers.handleToolCall('delete_integration', { integrationId: 1 });

      expect(mockClient.createNetscan).toHaveBeenCalled();
      expect(mockClient.updateNetscan).toHaveBeenCalled();
      expect(mockClient.deleteNetscan).toHaveBeenCalled();
      expect(mockClient.createIntegration).toHaveBeenCalled();
      expect(mockClient.updateIntegration).toHaveBeenCalled();
      expect(mockClient.deleteIntegration).toHaveBeenCalled();
    });

    it('should handle collector versions', async () => {
      const mockVersions = { items: [{ version: '1.0.0' }], total: 1 };

      mockClient.listCollectorVersions.mockResolvedValue(mockVersions);

      await handlers.handleToolCall('list_collector_versions', {});

      expect(mockClient.listCollectorVersions).toHaveBeenCalled();
    });
  });

  describe('get_collector_installer_command', () => {
    // Not a real token: the tests never use one.
    const TOKEN = 'FAKE0TOKEN0FOR0TESTS';
    const BASE = 'https://acme.logicmonitor.com/santaba/rest';
    const versions = { items: [
      { majorVersion: 41, minorVersion: 300, stable: false },
      { majorVersion: 41, minorVersion: 3, stable: true },
      { majorVersion: 39, minorVersion: 5, stable: true },
    ] };

    beforeEach(() => {
      mockClient.getCollector.mockReset();
      mockClient.listCollectorVersions.mockReset();
      mockClient.getCollectorDownloadToken.mockReset();
      mockClient.getRestBaseUrl.mockReturnValue(BASE);
      mockClient.listCollectorVersions.mockResolvedValue(versions as any);
      mockClient.getCollectorDownloadToken.mockResolvedValue({ token: TOKEN } as any);
    });

    it('builds the Windows URL and PowerShell block from the collector arch, size and the highest stable version', async () => {
      mockClient.getCollector.mockResolvedValue({ id: 125, arch: 'Win64', collectorSize: 'medium' } as any);

      const result: any = await handlers.handleToolCall('get_collector_installer_command', { collectorId: 125 });

      const url = `${BASE}/setting/collector/collectors/125/installers/win64?collectorVersion=41003&token=${TOKEN}&collectorSize=medium&v=3&monitorOthers=true`;
      expect(mockClient.getCollectorDownloadToken).toHaveBeenCalledWith(125);
      expect(result).toMatchObject({ collectorId: 125, platform: 'win64', version: '41.003', collectorSize: 'medium', url });
      expect(result.command).toContain(`DownloadFile("${url}", "$env:USERPROFILE\\LM125.exe")`);
      expect(result.command.endsWith('&"$env:USERPROFILE\\LM125.exe" /q')).toBe(true);
      expect(result.command).not.toMatch(/cls/);
      expect(result.warning).toMatch(/credential/);
    });

    it('builds the Linux curl line, chmod and sudo, with no monitorOthers', async () => {
      mockClient.getCollector.mockResolvedValue({ id: 129, arch: 'Linux64', collectorSize: 'small' } as any);

      const result: any = await handlers.handleToolCall('get_collector_installer_command', { collectorId: 129 });

      const url = `${BASE}/setting/collector/collectors/129/installers/linux64?collectorVersion=41003&token=${TOKEN}&collectorSize=small&v=3`;
      expect(result.platform).toBe('linux64');
      expect(result.collectorSize).toBe('small');
      expect(result.url).toBe(url);
      expect(result.command).toBe([
        `curl -o LogicmonitorSetup64_129.bin "${url}"`,
        'chmod +x LogicmonitorSetup64_129.bin',
        'sudo ./LogicmonitorSetup64_129.bin',
      ].join('\n'));
    });

    it('honours version, collectorSize and platform arguments', async () => {
      mockClient.getCollector.mockResolvedValue({ id: 129, arch: 'Linux64', collectorSize: 'small' } as any);

      const result: any = await handlers.handleToolCall('get_collector_installer_command', {
        collectorId: 129, version: '39.5', collectorSize: 'large', platform: 'win64',
      });

      expect(result).toMatchObject({ platform: 'win64', version: '39.005', collectorSize: 'large' });
      expect(result.url).toContain('installers/win64?collectorVersion=39005&token=');
      expect(result.url).toContain('collectorSize=large');
    });

    it('refuses a version the portal does not offer, without asking for a token', async () => {
      mockClient.getCollector.mockResolvedValue({ id: 129, arch: 'Linux64', collectorSize: 'small' } as any);

      await expect(handlers.handleToolCall('get_collector_installer_command', { collectorId: 129, version: '40.1' }))
        .rejects.toThrow(/40\.001 is not available.*41\.003/);
      expect(mockClient.getCollectorDownloadToken).not.toHaveBeenCalled();
    });

    it('asks for a platform when the collector arch is not recognised', async () => {
      mockClient.getCollector.mockResolvedValue({ id: 5, arch: 'Win32' } as any);

      await expect(handlers.handleToolCall('get_collector_installer_command', { collectorId: 5 }))
        .rejects.toThrow(/pass platform/);
      expect(mockClient.getCollectorDownloadToken).not.toHaveBeenCalled();
    });

    it('fails clearly when the portal returns no token', async () => {
      mockClient.getCollector.mockResolvedValue({ id: 129, arch: 'Linux64', collectorSize: 'small' } as any);
      mockClient.getCollectorDownloadToken.mockResolvedValue({} as any);

      await expect(handlers.handleToolCall('get_collector_installer_command', { collectorId: 129 }))
        .rejects.toThrow(/no download token for collector 129/);
    });
  });

  describe('required argument validation', () => {
    it('rejects update_datasource without dataSourceId before calling the client', async () => {
      await expect(handlers.handleToolCall('update_datasource', {})).rejects.toThrow(
        /Missing required argument for update_datasource: dataSourceId/,
      );
      expect(mockClient.updateDataSource).not.toHaveBeenCalled();
    });

    it('rejects null, NaN and blank required values', async () => {
      await expect(handlers.handleToolCall('delete_datasource', { dataSourceId: null })).rejects.toThrow(MCPError);
      await expect(handlers.handleToolCall('delete_datasource', { dataSourceId: NaN })).rejects.toThrow(MCPError);
      await expect(handlers.handleToolCall('delete_datasource', { dataSourceId: ' ' })).rejects.toThrow(MCPError);
      expect(mockClient.deleteDataSource).not.toHaveBeenCalled();
    });

    it('allows the call when required arguments are present, including 0', async () => {
      mockClient.updateDataSource.mockResolvedValue({ id: 1 } as any);
      await handlers.handleToolCall('update_datasource', { dataSourceId: 1, description: 'x' });
      expect(mockClient.updateDataSource).toHaveBeenCalledWith(1, { description: 'x' });
    });
  });
});

