/**
 * Tests for LogicMonitor MCP Server - Resources
 */

import { describe, it, expect } from '@jest/globals';
import { listLMResources, readLMResource } from './resources.js';

describe('LogicMonitor Resources', () => {
  describe('listLMResources', () => {
    it('should return a list of available resources', () => {
      const resources = listLMResources();

      expect(resources).toBeDefined();
      expect(Array.isArray(resources)).toBe(true);
      expect(resources.length).toBeGreaterThan(0);
    });

    it('should include the API swagger resource', () => {
      const resources = listLMResources();
      const swaggerResource = resources.find(r => r.uri === 'lm://api/swagger');

      expect(swaggerResource).toBeDefined();
      expect(swaggerResource?.name).toContain('API');
      expect(swaggerResource?.description).toBeTruthy();
      expect(swaggerResource?.mimeType).toBe('application/json');
    });

    it('should include the debug command reference resource', () => {
      const resources = listLMResources();
      const debugDocsResource = resources.find(r => r.uri === 'lm://docs/debug-commands');

      expect(debugDocsResource).toBeDefined();
      expect(debugDocsResource?.name).toContain('Debug');
      expect(debugDocsResource?.description).toBeTruthy();
      expect(debugDocsResource?.mimeType).toBe('text/markdown');
    });

    it('should include the collector script cache knowledge resource', () => {
      const resource = listLMResources().find(r => r.uri === 'lm://knowledge/collector-script-cache');

      expect(resource).toBeDefined();
      expect(resource?.description).toContain('ScriptCache');
      expect(resource?.mimeType).toBe('text/markdown');
    });

    it('should include the active discovery status knowledge resource', () => {
      const resource = listLMResources().find(r => r.uri === 'lm://knowledge/active-discovery-status');

      expect(resource).toBeDefined();
      expect(resource?.description).toContain('!adlist');
      expect(resource?.mimeType).toBe('text/markdown');
    });

    it('should have valid resource structure', () => {
      const resources = listLMResources();

      resources.forEach(resource => {
        expect(resource.uri).toBeTruthy();
        expect(resource.name).toBeTruthy();
        expect(resource.description).toBeTruthy();
      });
    });
  });

  describe('readLMResource', () => {
    it('should read the collector script cache knowledge doc', async () => {
      const result = await readLMResource('lm://knowledge/collector-script-cache');

      expect(result.contents[0].uri).toBe('lm://knowledge/collector-script-cache');
      expect(result.contents[0].text).toContain('ScriptCache.getCache()');
    });

    it('should read the active discovery status knowledge doc', async () => {
      const result = await readLMResource('lm://knowledge/active-discovery-status');

      expect(result.contents[0].uri).toBe('lm://knowledge/active-discovery-status');
      expect(result.contents[0].text).toContain('!adlist');
      expect(result.contents[0].text).toContain('!adetail');
    });

    it('should throw error for non-existent resource', async () => {
      await expect(
        readLMResource('lm://invalid/resource'),
      ).rejects.toThrow('Resource not found');
    });

    it('should fetch API swagger definition', async () => {
      const result = await readLMResource('lm://api/swagger');

      expect(result).toBeDefined();
      expect(result.contents).toBeDefined();
      expect(Array.isArray(result.contents)).toBe(true);
      expect(result.contents.length).toBe(1);

      const content = result.contents[0];
      expect(content.uri).toBe('lm://api/swagger');
      expect(content.mimeType).toBe('application/json');
      expect(content.text).toBeTruthy();

      // Verify it's valid JSON
      const swagger = JSON.parse(content.text);
      expect(swagger).toBeDefined();
      expect(swagger.swagger).toBeDefined();
      expect(swagger.paths).toBeDefined();
    }, 30000); // 30 second timeout for network request

    it('should return valid swagger structure', async () => {
      const result = await readLMResource('lm://api/swagger');
      const swagger = JSON.parse(result.contents[0].text);

      // Verify basic Swagger/OpenAPI structure
      expect(swagger.swagger || swagger.openapi).toBeDefined();
      expect(swagger.info).toBeDefined();
      expect(swagger.paths).toBeDefined();
      expect(typeof swagger.paths).toBe('object');

      // Verify LogicMonitor specific content
      expect(swagger.basePath).toBe('/santaba/rest');
      expect(swagger.schemes).toContain('https');
    }, 30000);

    it('should read the local debug command reference file', async () => {
      const result = await readLMResource('lm://docs/debug-commands');

      expect(result).toBeDefined();
      expect(result.contents).toBeDefined();
      expect(result.contents.length).toBe(1);

      const content = result.contents[0];
      expect(content.uri).toBe('lm://docs/debug-commands');
      expect(content.mimeType).toBe('text/markdown');
      expect(content.text).toContain('!groovy');
      expect(content.text).toContain('!posh');
    });
  });
});


describe('dashboards-and-widgets knowledge resource', () => {
  it('explains the dynamic table topX limit, shape and row identity', async () => {
    const content = await readLMResource('lm://knowledge/dashboards-and-widgets');
    const text = typeof content === 'string' ? content : JSON.stringify(content);
    for (const term of ['dynamicTable', 'topX', '-1', 'invalid top', 'device-name-1', 'dataSourceFullName', 'deviceDisplayName', 'hostName', 'sortOrder']) {
      expect(text).toContain(term);
    }
  });

  it('explains colouring a whole table cell by state with a colorBar of min -1 and max 0', async () => {
    const content = await readLMResource('lm://knowledge/dashboards-and-widgets');
    const text = typeof content === 'string' ? content : JSON.stringify(content);
    for (const term of ['Colour the whole cell by state', 'colorBar', 'minValue', 'maxValue', 'colorThresholds', 'colorLevel', 'rawValue', 'Only two columns can show percentage bars']) {
      expect(text).toContain(term);
    }
  });

  it('explains the table column limit and that a column rpn only sees its own datapoint', async () => {
    const content = await readLMResource('lm://knowledge/dashboards-and-widgets');
    const text = typeof content === 'string' ? content : JSON.stringify(content);
    for (const term of ['max allowed column size is 10', 'only sees its own datapoint', 'virtual datapoints', 'emitted by the collection script']) {
      expect(text).toContain(term);
    }
  });

  it('has a worked example of instance property columns on a dynamic table with its quirks', async () => {
    const content = await readLMResource('lm://knowledge/dashboards-and-widgets');
    const text = typeof content === 'string' ? content : JSON.stringify(content);
    for (const term of ['Worked example: a one-datapoint DataSource as a detail table', 'auto.alertingdisabled.level', 'tableColumns', 'schedule_resource_discovery', 'lower-cased', 'after the datapoint columns', 'only datapoint cells', 'lm://knowledge/script-datasource']) {
      expect(text).toContain(term);
    }
  });

  it('explains how to build a percentage gauge', async () => {
    const content = await readLMResource('lm://knowledge/dashboards-and-widgets');
    const text = typeof content === 'string' ? content : JSON.stringify(content);
    for (const term of ['Gauge widget', 'aggregateFunction', 'AVERAGE', '* 100', 'denominator', 'No Data', '(1 - ', 'all three `colorThresholds` levels', 'after the AVERAGE', '600']) {
      expect(text).toContain(term);
    }
  });
});

describe('gauge dataSeries knowledge', () => {
  it('states the valid dataSeries values, the Name is null symptom and a complete working gauge', async () => {
    const content = await readLMResource('lm://knowledge/dashboards-and-widgets');
    const text = typeof content === 'string' ? content : JSON.stringify(content);
    for (const term of ['`average`, `max` or `min`', 'Name is null', 'A complete working gauge', 'planDeliveredPercent']) {
      expect(text).toContain(term);
    }
  });
});

describe('saved map widget knowledge', () => {
  it('names savedMapId, the read-back fields and the missing map tools', async () => {
    const content = await readLMResource('lm://knowledge/dashboards-and-widgets');
    const text = typeof content === 'string' ? content : JSON.stringify(content);
    for (const term of ['Saved map widget', 'savedMapId', 'savedMapName', 'savedMapGroupName', 'No tool lists or creates maps']) {
      expect(text).toContain(term);
    }
  });
});

describe('text widget JavaScript knowledge resource', () => {
  async function readText(): Promise<string> {
    const content: any = await readLMResource('lm://knowledge/text-widget-javascript');
    return content.contents[0].text;
  }

  it('is listed and covers the widget shape, authentication, paging and escaping', async () => {
    const resource = listLMResources().find(r => r.uri === 'lm://knowledge/text-widget-javascript');
    expect(resource).toBeDefined();
    expect(resource!.mimeType).toBe('text/markdown');

    const text = await readText();
    for (const term of ['config', 'content', 'X-CSRF-Token', '/santaba/rest/functions/dummy', 'credentials: "same-origin"', '`total` is unreliable', 'esc(', 'numOfDirectSubGroups', 'create_widget']) {
      expect(text).toContain(term);
    }
  });

  it('explains third-party library widgets and datapoint history reads', async () => {
    const text = await readText();
    for (const term of ['## Third-party libraries (maps, charts)', '## Reading datapoint history', 'inline in a `<style>` block', '!important', 'document.body.contains(root)', 'nextPageParams', 'newest first']) {
      expect(text).toContain(term);
    }
  });

  it('has example scripts that parse and an escaping helper that maps & to &amp;', async () => {
    const text = await readText();
    // The two examples are the <script> blocks that start with the IIFE; prose mentions of <script> are not matched.
    const scripts = [...text.matchAll(/<script>\n(\(function[\s\S]*?)<\/script>/g)].map(m => m[1]);
    expect(scripts.length).toBe(2);
    for (const script of scripts) {
      // Parses (does not run) the async IIFE, so a syntax slip in an example fails the build.
      expect(() => new Function(script)).not.toThrow();
    }
    expect(scripts[0]).toContain('"&": "&amp;"');
  });
});

describe('topology sources knowledge resource', () => {
  async function readText(): Promise<string> {
    const content: any = await readLMResource('lm://knowledge/topology-sources');
    return content.contents[0].text;
  }

  it('is listed and covers edges, ERIs, the addERI_* example, the ERT and the property method', async () => {
    const resource = listLMResources().find(r => r.uri === 'lm://knowledge/topology-sources');
    expect(resource).toBeDefined();
    expect(resource!.mimeType).toBe('text/markdown');

    const text = await readText();
    for (const term of ['edges', 'ERI', '####predef.externalResourceID=', 'addERI_', 'emitEri', 'printEriArray', 'predef.externalResourceType', 'PhysicalServer', 'json_array', 'collectInterval', 'update_resource_property', 'execute_groovy_script', '!tpdetail', 'hostProps']) {
      expect(text).toContain(term);
    }
  });

  it('has JSON examples that parse', async () => {
    const text = await readText();
    const blocks = [...text.matchAll(/```json\n([\s\S]*?)```/g)].map(m => m[1]);
    expect(blocks.length).toBe(2);
    for (const block of blocks) expect(() => JSON.parse(block)).not.toThrow();
    expect(JSON.parse(blocks[0]).edges[0]).toEqual(expect.objectContaining({ from: expect.any(String), to: expect.any(String), type: expect.any(String) }));
  });
});

describe('website knowledge resource', () => {
  it('is listed and explains types, locations and groups', async () => {
    const resource = listLMResources().find(r => r.uri === 'lm://knowledge/websites');
    expect(resource).toBeDefined();
    expect(resource!.mimeType).toBe('text/markdown');

    const content = await readLMResource('lm://knowledge/websites');
    const text = typeof content === 'string' ? content : JSON.stringify(content);
    for (const term of ['webcheck', 'pingcheck', 'isInternal', 'collectorIds', 'smgIds', 'website group', 'create_website']) {
      expect(text).toContain(term);
    }
  });
});

describe('netscan knowledge resource', () => {
  it('is listed and explains the methods, schedules and groups', async () => {
    const resource = listLMResources().find(r => r.uri === 'lm://knowledge/netscans');
    expect(resource).toBeDefined();

    const content = await readLMResource('lm://knowledge/netscans');
    const text = typeof content === 'string' ? content : JSON.stringify(content);
    for (const term of ['nmap', 'enhancedScript', 'embeded', 'cron', 'nsgId', 'create_netscan']) {
      expect(text).toContain(term);
    }
  });
});

describe('script datasource knowledge resource', () => {
  it('is listed and covers the build recipe', async () => {
    const resource = listLMResources().find(r => r.uri === 'lm://knowledge/script-datasource');
    expect(resource).toBeDefined();

    const content = await readLMResource('lm://knowledge/script-datasource');
    const text = typeof content === 'string' ? content : JSON.stringify(content);
    for (const term of ['namevalue', '##WILDVALUE##', 'wildvalue##wildalias##description####', 'embeded', 'warning', 'verticalLabel', 'test_datasource', '__NUXT__']) {
      expect(text).toContain(term);
    }
  });
});

describe('SNMP datasource from MIB knowledge resource', () => {
  it('is listed and covers the recipe', async () => {
    const resource = listLMResources().find(r => r.uri === 'lm://knowledge/snmp-datasource-from-mib');
    expect(resource).toBeDefined();

    const content = await readLMResource('lm://knowledge/snmp-datasource-from-mib');
    const text = typeof content === 'string' ? content : JSON.stringify(content);
    for (const term of ['ad_snmp', 'descriptionOID', '##WILDVALUE##', 'statusDisplayNames', 'statusDisplayName', 'metricValue', 'alertExpr', '!snmpwalk', 'schedule_resource_discovery', 'wildalias', 'discoveryType', '`lookup`']) {
      expect(text).toContain(term);
    }
  });
});

describe('property-driven discovery knowledge resource', () => {
  it('is listed and covers the pattern', async () => {
    const resource = listLMResources().find(r => r.uri === 'lm://knowledge/property-driven-discovery');
    expect(resource).toBeDefined();

    const content = await readLMResource('lm://knowledge/property-driven-discovery');
    const text = typeof content === 'string' ? content : JSON.stringify(content);
    for (const term of ['includeRegEx', 'excludeRegEx', '##WILDALIAS##', 'RegexMatch', 'RegexNotMatch', 'appliesTo', 'update_resource_group_property', 'root resource group', 'a^']) {
      expect(text).toContain(term);
    }
  });
});

describe('dynamic groups and auto properties knowledge resource', () => {
  it('is listed and covers the lag and the verification order', async () => {
    const resource = listLMResources().find(r => r.uri === 'lm://knowledge/dynamic-groups-and-auto-properties');
    expect(resource).toBeDefined();

    const content = await readLMResource('lm://knowledge/dynamic-groups-and-auto-properties');
    const text = typeof content === 'string' ? content : JSON.stringify(content);
    for (const term of ['PropertySource', 'auto.', 'appliesTo', 'list_resource_properties', 'get_resource_group_membership', 'schedule_resource_discovery']) {
      expect(text).toContain(term);
    }
  });
});

describe('alert thresholds knowledge resource', () => {
  it('is listed and states the poll-cycle rule with examples', async () => {
    const resource = listLMResources().find(r => r.uri === 'lm://knowledge/alert-thresholds');
    expect(resource).toBeDefined();
    expect(resource!.mimeType).toBe('text/markdown');

    const content = await readLMResource('lm://knowledge/alert-thresholds');
    const text = typeof content === 'string' ? content : JSON.stringify(content);
    for (const term of ['poll **cycles after the first poll**', 'N+1 consecutive polls', 'alertTransitionInterval', 'alertClearTransitionInterval', '**any occurrence**']) {
      expect(text).toContain(term);
    }
  });
});
