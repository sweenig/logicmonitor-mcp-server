// AI-assisted tools generated or optimized code for find-and-replace edits of a text widget's content; human developers reviewed, tested, and validated it for security and reproducibility.

/**
 * Find-and-replace edits of a text widget's saved content for update_widget, so a one-token change does
 * not mean resending (and possibly mistyping) the whole HTML and script. The edits are applied in order;
 * if any of them does not match exactly once (or at all, with replaceAll) the whole set is refused and
 * nothing is changed.
 */

import { parseJsonArray, isTrue } from './coerce.js';
import { InvalidArgumentError } from '../core/error-handler.js';

export interface ContentEdit {
  find: string;
  replace: string;
  replaceAll: boolean;
}

/** Validate the contentEdits argument (an array, or a JSON string of one) and normalise each entry. */
export function parseContentEdits(value: unknown): ContentEdit[] {
  const list = parseJsonArray(value);
  if (!Array.isArray(list) || list.length === 0) {
    throw new InvalidArgumentError('contentEdits must be a non-empty array of {find, replace} objects');
  }
  return list.map((entry, i) => {
    const where = `contentEdits[${i}]`;
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
      throw new InvalidArgumentError(`${where} must be an object {find, replace}`);
    }
    const e = entry as Record<string, unknown>;
    if (typeof e.find !== 'string' || e.find === '') {
      throw new InvalidArgumentError(`${where}.find must be the exact, non-empty text to replace`);
    }
    if (typeof e.replace !== 'string') {
      throw new InvalidArgumentError(`${where}.replace must be a string (use "" to delete the found text)`);
    }
    return { find: e.find, replace: e.replace, replaceAll: isTrue(e.replaceAll) };
  });
}

/**
 * Apply the edits, in order, to the saved content. Returns the new content and the number of replacements.
 * Throws, having changed nothing, when an edit's text is not found, or is found more than once without replaceAll.
 */
export function applyContentEdits(saved: unknown, edits: ContentEdit[]): { content: string; replacements: number } {
  if (typeof saved !== 'string' || saved === '') {
    throw new InvalidArgumentError('the widget has no saved content to edit');
  }
  let current = saved;
  let replacements = 0;
  edits.forEach((edit, i) => {
    const where = `contentEdits[${i}]`;
    const matches = current.split(edit.find).length - 1;
    if (matches === 0) {
      throw new InvalidArgumentError(
        `${where}: the text to find was not found in the widget content (${current.length} characters, 0 matches); nothing was changed. ` +
        'The match is exact, including whitespace and line endings; read the widget with get_widget and copy the text from it.',
      );
    }
    if (matches > 1 && !edit.replaceAll) {
      throw new InvalidArgumentError(
        `${where}: the text to find matches ${matches} times in the widget content; nothing was changed. ` +
        'Add surrounding text to make it match once, or set replaceAll:true to replace every match.',
      );
    }
    current = current.split(edit.find).join(edit.replace);
    replacements += matches;
  });
  return { content: current, replacements };
}
