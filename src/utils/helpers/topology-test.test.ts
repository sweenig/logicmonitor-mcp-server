/**
 * AI-assisted tools generated or optimized code for tests of the TopologySource output checks; human developers reviewed, tested, and validated it for security and reproducibility.
 */

import { parseTopologyOutput, checkTopologyJson, edgeEnds, eriValuesFromProperties, mentionsEri } from './topology-test.js';

describe('parseTopologyOutput', () => {
  it('finds the JSON after the console header', () => {
    expect(parseTopologyOutput('returns 0\noutput:\n{"edges":[]}\n').json).toEqual({ edges: [] });
  });

  it('finds an object among log lines', () => {
    const out = 'returns 0\nstarting\n{"edges":[{"from":"a","to":"b","type":"t"}]}\ndone\n';
    expect(parseTopologyOutput(out).json?.edges).toHaveLength(1);
  });

  it('prefers the object with edges over another object', () => {
    const out = '{"note":1}\n{"edges":[]}\n';
    expect(parseTopologyOutput(out).json).toEqual({ edges: [] });
  });

  it('reports empty and non-JSON output', () => {
    expect(parseTopologyOutput('returns 0\n').problem).toContain('printed nothing');
    expect(parseTopologyOutput('returns 0\nhello\n').problem).toContain('no JSON object');
    expect(parseTopologyOutput('[1,2]').json).toBeUndefined();
  });
});

describe('checkTopologyJson', () => {
  it('is clean for well-formed edges', () => {
    const r = checkTopologyJson({ edges: [{ from: 'a', to: 'b', type: 't' }] }, true);
    expect(r.warnings).toEqual([]);
    expect(r.edges).toHaveLength(1);
  });

  it('warns on a missing or empty edges array', () => {
    expect(checkTopologyJson({}, true).warnings[0]).toContain('no "edges" array');
    expect(checkTopologyJson({ edges: [] }, true).warnings[0]).toContain('empty');
  });

  it('lists incomplete edges, at most five', () => {
    const r = checkTopologyJson({ edges: Array.from({ length: 7 }, () => ({ from: 'a' })) }, true);
    expect(r.warnings[0]).toContain('7 edge(s) lack');
    expect(r.warnings[0]).toContain('...');
  });

  it('warns on vertices only when the script never mentions an ERI', () => {
    expect(checkTopologyJson({ edges: [], vertices: [{}] }, false).warnings.join(' ')).toContain('vertices');
    expect(checkTopologyJson({ edges: [{ from: 'a', to: 'b', type: 't' }], vertices: [{}] }, true).warnings).toEqual([]);
  });
});

describe('ERI helpers', () => {
  it('collects distinct ends and detects an ERI mention', () => {
    expect(edgeEnds([{ from: 'a', to: 'b' }, { from: 'b', to: 'c' }, {}]).sort()).toEqual(['a', 'b', 'c']);
    expect(mentionsEri('def eri = 1')).toBe(true);
    expect(mentionsEri('def x = 1')).toBe(false);
  });

  it('reads predef.externalResourceID in any case from property lists', () => {
    expect(eriValuesFromProperties(
      [{ name: 'predef.externalresourceid', value: 'x' }],
      [{ name: 'PREDEF.EXTERNALRESOURCEID', value: 'y' }, { name: 'other', value: 'z' }],
      undefined,
    )).toEqual(['x', 'y']);
  });
});
