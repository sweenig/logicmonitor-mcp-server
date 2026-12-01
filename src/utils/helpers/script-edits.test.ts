// AI-assisted tools generated or optimized code for tests of DataSource script find-and-replace edits; human developers reviewed, tested, and validated it for security and reproducibility.

import { describe, it, expect } from '@jest/globals';
import {
  parseScriptEdits,
  applyScriptEdits,
  editedFields,
  COLLECTION_SCRIPT_FIELD,
  DISCOVERY_SCRIPT_FIELD,
} from './script-edits.js';

describe('parseScriptEdits', () => {
  it('accepts full and short field names, and a JSON string', () => {
    const edits = parseScriptEdits([
      { field: 'collectorAttribute.groovyScript', find: 'a', replace: 'b' },
      { field: 'discovery', find: 'c', replace: '', replaceAll: 'true' },
    ]);
    expect(edits).toEqual([
      { field: COLLECTION_SCRIPT_FIELD, find: 'a', replace: 'b', replaceAll: false },
      { field: DISCOVERY_SCRIPT_FIELD, find: 'c', replace: '', replaceAll: true },
    ]);
    expect(parseScriptEdits('[{"field":"collection","find":"x","replace":"y"}]')[0].field).toBe(COLLECTION_SCRIPT_FIELD);
    expect(editedFields(edits)).toEqual([COLLECTION_SCRIPT_FIELD, DISCOVERY_SCRIPT_FIELD]);
  });

  it('refuses malformed edits, naming the entry', () => {
    expect(() => parseScriptEdits([])).toThrow(/non-empty array/);
    expect(() => parseScriptEdits('nope')).toThrow(/non-empty array/);
    expect(() => parseScriptEdits([{ field: 'x', find: 'a', replace: 'b' }])).toThrow(/scriptEdits\[0\]\.field/);
    expect(() => parseScriptEdits([{ field: 'collection', find: '', replace: 'b' }])).toThrow(/scriptEdits\[0\]\.find/);
    expect(() => parseScriptEdits([{ field: 'collection', find: 'a' }])).toThrow(/scriptEdits\[0\]\.replace/);
  });
});

describe('applyScriptEdits', () => {
  const saved = {
    [COLLECTION_SCRIPT_FIELD]: 'line1\n// old header\nline3\n',
    [DISCOVERY_SCRIPT_FIELD]: 'x = 1\nx = 1\n',
  };
  const edit = (over: any) => ({ field: COLLECTION_SCRIPT_FIELD, find: 'a', replace: 'b', replaceAll: false, ...over });

  it('replaces one match and changes nothing else', () => {
    const { scripts, summary } = applyScriptEdits(saved, [edit({ find: '// old header', replace: '// new header' })]);
    expect(scripts[COLLECTION_SCRIPT_FIELD]).toBe('line1\n// new header\nline3\n');
    expect(scripts[DISCOVERY_SCRIPT_FIELD]).toBeUndefined();
    expect(summary).toEqual([{ field: COLLECTION_SCRIPT_FIELD, replacements: 1 }]);
  });

  it('refuses no match, with the script length and nothing changed', () => {
    expect(() => applyScriptEdits(saved, [edit({ find: 'missing' })])).toThrow(/not found in collectorAttribute\.groovyScript \(\d+ characters\)/);
  });

  it('refuses several matches unless replaceAll, naming the count', () => {
    expect(() => applyScriptEdits(saved, [edit({ field: DISCOVERY_SCRIPT_FIELD, find: 'x = 1' })])).toThrow(/matches 2 times/);
    const { scripts, summary } = applyScriptEdits(saved, [edit({ field: DISCOVERY_SCRIPT_FIELD, find: 'x = 1', replace: 'x = 2', replaceAll: true })]);
    expect(scripts[DISCOVERY_SCRIPT_FIELD]).toBe('x = 2\nx = 2\n');
    expect(summary).toEqual([{ field: DISCOVERY_SCRIPT_FIELD, replacements: 2 }]);
  });

  it('applies edits in order and is all-or-nothing', () => {
    const { scripts } = applyScriptEdits(saved, [edit({ find: 'line1', replace: 'first' }), edit({ find: 'first', replace: 'FIRST' })]);
    expect(scripts[COLLECTION_SCRIPT_FIELD]).toBe('FIRST\n// old header\nline3\n');
    expect(() => applyScriptEdits(saved, [edit({ find: 'line1', replace: 'z' }), edit({ find: 'missing' })])).toThrow(/scriptEdits\[1\]/);
  });

  it('treats $ in the replacement literally and refuses a field with no saved script', () => {
    const { scripts } = applyScriptEdits(saved, [edit({ find: 'line3', replace: "$& $1 $$" })]);
    expect(scripts[COLLECTION_SCRIPT_FIELD]).toContain('$& $1 $$');
    expect(() => applyScriptEdits({}, [edit({})])).toThrow(/no saved collectorAttribute\.groovyScript/);
  });
});
