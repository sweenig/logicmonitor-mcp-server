/**
 * AI-assisted tools generated or optimized code for LogicMonitor PropertySource create and update request bodies; human developers reviewed, tested, and validated it for security and reproducibility.
 *
 * Request-body checks for create_propertysource / update_propertysource.
 *
 * A PropertySource is a flat object. Groovy ("embed") and PowerShell ("powerShell", capital S) both keep the
 * script text in groovyScript; windowsScript/linuxScript are only used by the external script type. Sending
 * PowerShell text in windowsScript, or any script text in a field the chosen scriptType does not read,
 * is silently dropped by LogicMonitor, so these checks turn those cases into errors or move the text.
 */

import { InvalidArgumentError } from '../core/error-handler.js';
import { POWERSHELL_TYPE, isPowerShellType } from './datasource-payload.js';

function hasText(value: unknown): boolean {
  return typeof value === 'string' && value !== '';
}

/**
 * Build the body for POST/PATCH /setting/propertyrules from the tool arguments.
 * "script" is the script body whatever the language; it is stored in groovyScript.
 */
export function buildPropertySourceBody(args: Record<string, any>, forCreate: boolean): Record<string, any> {
  const { script, ...body } = args;
  if (forCreate && body.scriptType === undefined) body.scriptType = 'embed';
  const powerShell = isPowerShellType(body.scriptType);
  if (powerShell) body.scriptType = POWERSHELL_TYPE;

  if (script !== undefined) {
    if (hasText(body.groovyScript) && body.groovyScript !== script) {
      throw new InvalidArgumentError('Send the script in "script" only (it is stored in groovyScript), not in both "script" and "groovyScript"');
    }
    body.groovyScript = script;
  }

  const internal = powerShell || body.scriptType === 'embed' || (body.scriptType === undefined && !forCreate);
  if (powerShell && hasText(body.windowsScript)) {
    if (hasText(body.groovyScript)) {
      throw new InvalidArgumentError('A PowerShell script was sent in both "script" (groovyScript) and windowsScript; LogicMonitor stores PowerShell in groovyScript, so send it in "script" only');
    }
    body.groovyScript = body.windowsScript;
    body.windowsScript = '';
  }
  if (internal && (hasText(body.windowsScript) || hasText(body.linuxScript))) {
    throw new InvalidArgumentError('windowsScript and linuxScript are only read by the external script type; LogicMonitor would drop them. Send Groovy or PowerShell text in "script" with scriptType "embed" or "powerShell"');
  }

  if (forCreate) {
    if ((body.scriptType === 'embed' || powerShell) && !hasText(body.groovyScript)) {
      throw new InvalidArgumentError(`A ${powerShell ? 'PowerShell' : 'Groovy'} PropertySource needs its script text in "script"`);
    }
    for (const field of ['windowsScript', 'linuxScript', 'windowsCmdline', 'linuxCmdline']) {
      if (body[field] === undefined || body[field] === null) body[field] = '';
    }
  }
  return body;
}
