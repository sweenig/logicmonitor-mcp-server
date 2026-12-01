// AI-assisted tools generated or optimized code for a LogicMonitor alert filter checker test; human developers reviewed, tested, and validated it for security and reproducibility.

import { describe, it, expect } from '@jest/globals';
import {
  normalizeAlertFilter,
  resourceTemplateNameValues,
  resourceTemplateNameHint,
  withoutNegativeTotal,
} from './alert-filter.js';

describe('normalizeAlertFilter', () => {
  it('turns severity words into numbers, quoted or not', () => {
    expect(normalizeAlertFilter('severity:critical')).toBe('severity:4');
    expect(normalizeAlertFilter('severity:"critical"')).toBe('severity:"4"');
    expect(normalizeAlertFilter('severity:"Error"')).toBe('severity:"3"');
    expect(normalizeAlertFilter('severity:warn')).toBe('severity:2');
    expect(normalizeAlertFilter('severity:warning')).toBe('severity:2');
    expect(normalizeAlertFilter('severity:"critical"|"error",acked:"false"')).toBe('severity:"4"|"3",acked:"false"');
  });

  it('leaves numbers and other clauses alone', () => {
    const f = 'severity:"4",acked:"false",monitorObjectName~"*web*"';
    expect(normalizeAlertFilter(f)).toBe(f);
    expect(normalizeAlertFilter('severity>:3')).toBe('severity>:3');
    expect(normalizeAlertFilter(undefined)).toBeUndefined();
  });

  it('refuses another non-numeric severity, naming the numbers', () => {
    expect(() => normalizeAlertFilter('severity:"high"')).toThrow(/2 = warning, 3 = error, 4 = critical/);
  });

  it('refuses resourceId and monitorObjectId, pointing to the alternatives', () => {
    expect(() => normalizeAlertFilter('resourceId:"98907"')).toThrow(/monitorObjectName/);
    expect(() => normalizeAlertFilter('severity:4,monitorObjectId:"12"')).toThrow(/monitorObjectGroups/);
  });
});

describe('resourceTemplateName hint', () => {
  it('finds the values a filter uses', () => {
    expect(resourceTemplateNameValues('resourceTemplateName:"A_B"|"C",acked:"false"')).toEqual(['A_B', 'C']);
    expect(resourceTemplateNameValues('severity:4')).toEqual([]);
  });

  it('names the display name when it is known', () => {
    const hint = resourceTemplateNameHint(['X_Y'], 'X Y');
    expect(hint).toContain('resourceTemplateName:"X Y"');
    expect(hint).toContain('DISPLAY name');
  });

  it('suggests a wildcard filter when the display name is unknown', () => {
    expect(resourceTemplateNameHint(['Portal_Group_Standard'])).toContain('resourceTemplateName~"*Portal Group Standard*"');
  });
});

describe('withoutNegativeTotal', () => {
  it('replaces a negative total with the item count and a note', () => {
    const r = withoutNegativeTotal({ total: -2, items: [{ id: 1 }] });
    expect(r).not.toHaveProperty('total');
    expect(r.count).toBe(1);
    expect(r.totalNote).toMatch(/negative total/);
  });

  it('keeps a normal total', () => {
    const r = { total: 0, items: [] };
    expect(withoutNegativeTotal(r)).toBe(r);
  });
});
