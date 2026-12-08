// AI-assisted tools generated or optimized code for a LogicMonitor MCP server widget name check; human developers reviewed, tested, and validated it for security and reproducibility.

/** Characters LogicMonitor refuses in a widget name (checked on a portal: the others tried were accepted). */
const REFUSED_NAME_CHARACTERS = [',', ';', '*', '?', '`'];

/**
 * LogicMonitor refuses a widget name that contains a comma, semicolon, asterisk, question mark or
 * backtick, answering only "name \, is not allowed in widget name" (it shows the character with a
 * backslash). Catch it first with a message that lists the characters.
 */
export function widgetNameError(name: unknown): string | undefined {
  if (typeof name !== 'string') return undefined;
  const found = REFUSED_NAME_CHARACTERS.filter(character => name.includes(character));
  if (found.length === 0) return undefined;
  return `The widget name "${name}" contains ${found.map(c => `"${c}"`).join(', ')}, which LogicMonitor does not allow in a widget name `
    + `(it also refuses ${REFUSED_NAME_CHARACTERS.map(c => `"${c}"`).join(' ')}). Remove or replace it (a dash or the word "and" works) and retry.`;
}
