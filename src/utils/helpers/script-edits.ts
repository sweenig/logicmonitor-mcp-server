// AI-assisted tools generated or optimized code for find-and-replace edits of DataSource scripts; human developers reviewed, tested, and validated it for security and reproducibility.

/**
 * Find-and-replace edits of a DataSource's collection or discovery script for update_datasource, so a
 * one-line change does not mean resending (and possibly mistyping) the whole script. The edits are
 * applied to the saved text in order; if any of them does not match exactly once (or at all, with
 * replaceAll) the whole set is refused and nothing is changed.
 */

import { parseJsonArray, isTrue } from './coerce.js';
import { InvalidArgumentError } from '../core/error-handler.js';

export const COLLECTION_SCRIPT_FIELD = 'collectorAttribute.groovyScript';
export const DISCOVERY_SCRIPT_FIELD = 'autoDiscoveryConfig.method.groovyScript';

export type ScriptField = typeof COLLECTION_SCRIPT_FIELD | typeof DISCOVERY_SCRIPT_FIELD;

export interface ScriptEdit {
  field: ScriptField;
  find: string;
  replace: string;
  replaceAll: boolean;
}

export interface ScriptEditSummary {
  field: ScriptField;
  replacements: number;
}

const FIELD_NAMES: Record<string, ScriptField> = {
  'collectorattribute.groovyscript': COLLECTION_SCRIPT_FIELD,
  collection: COLLECTION_SCRIPT_FIELD,
  collectionscript: COLLECTION_SCRIPT_FIELD,
  'autodiscoveryconfig.method.groovyscript': DISCOVERY_SCRIPT_FIELD,
  discovery: DISCOVERY_SCRIPT_FIELD,
  discoveryscript: DISCOVERY_SCRIPT_FIELD,
};

/** Validate the scriptEdits argument (an array, or a JSON string of one) and normalise each entry. */
export function parseScriptEdits(value: unknown): ScriptEdit[] {
  const list = parseJsonArray(value);
  if (!Array.isArray(list) || list.length === 0) {
    throw new InvalidArgumentError('scriptEdits must be a non-empty array of {field, find, replace} objects');
  }
  return list.map((entry, i) => {
    const where = `scriptEdits[${i}]`;
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
      throw new InvalidArgumentError(`${where} must be an object {field, find, replace}`);
    }
    const e = entry as Record<string, unknown>;
    const field = typeof e.field === 'string' ? FIELD_NAMES[e.field.trim().toLowerCase()] : undefined;
    if (!field) {
      throw new InvalidArgumentError(
        `${where}.field must be "${COLLECTION_SCRIPT_FIELD}" or "${DISCOVERY_SCRIPT_FIELD}" ("collection" and "discovery" are accepted as short names)`,
      );
    }
    if (typeof e.find !== 'string' || e.find === '') {
      throw new InvalidArgumentError(`${where}.find must be the exact, non-empty text to replace`);
    }
    if (typeof e.replace !== 'string') {
      throw new InvalidArgumentError(`${where}.replace must be a string (use "" to delete the found text)`);
    }
    return { field, find: e.find, replace: e.replace, replaceAll: isTrue(e.replaceAll) };
  });
}

/** The fields that a list of edits touches. */
export function editedFields(edits: ScriptEdit[]): ScriptField[] {
  return [...new Set(edits.map(e => e.field))];
}

/**
 * Apply the edits, in order, to the saved scripts. Returns the new text of each script that was edited and
 * a summary (field, number of replacements, summed over that field's edits). Throws, having changed
 * nothing, when an edit's text is not found, or is found more than once without replaceAll.
 */
export function applyScriptEdits(
  saved: Partial<Record<ScriptField, string | undefined>>,
  edits: ScriptEdit[],
): { scripts: Partial<Record<ScriptField, string>>; summary: ScriptEditSummary[] } {
  const scripts: Partial<Record<ScriptField, string>> = {};
  const counts = new Map<ScriptField, number>();

  edits.forEach((edit, i) => {
    const where = `scriptEdits[${i}]`;
    const current = scripts[edit.field] ?? saved[edit.field];
    if (typeof current !== 'string' || current === '') {
      throw new InvalidArgumentError(`${where}: the DataSource has no saved ${edit.field} to edit`);
    }
    const matches = current.split(edit.find).length - 1;
    if (matches === 0) {
      throw new InvalidArgumentError(
        `${where}: the text to find was not found in ${edit.field} (${current.length} characters); nothing was changed. ` +
        'The match is exact, including whitespace, indentation and line endings; read the script with get_datasource_scripts and copy the text from it.',
      );
    }
    if (matches > 1 && !edit.replaceAll) {
      throw new InvalidArgumentError(
        `${where}: the text to find matches ${matches} times in ${edit.field}; nothing was changed. ` +
        'Add surrounding text to make it match once, or set replaceAll:true to replace every match.',
      );
    }
    scripts[edit.field] = current.split(edit.find).join(edit.replace);
    counts.set(edit.field, (counts.get(edit.field) ?? 0) + matches);
  });

  return {
    scripts,
    summary: [...counts.entries()].map(([field, replacements]) => ({ field, replacements })),
  };
}
