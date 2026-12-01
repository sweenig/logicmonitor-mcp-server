/**
 * Parsing for test_datasource: turns the raw output of a DataSource's discovery and collection scripts
 * into instances and datapoint values, applying each datapoint's post-processor the way the collector
 * would. Only the post-processors a script DataSource normally uses are simulated (namevalue, and "none"
 * on the whole output); any other is reported as not simulated rather than guessed at.
 */

export interface DiscoveredInstance {
  wildvalue: string;
  wildalias: string;
  description: string;
  properties: Record<string, string>;
}

export interface DatapointResult {
  name: string;
  value?: number | string;
  note?: string;
}

/**
 * The debug console prefixes script output with "returns N" (the script's return value) and then an
 * "output:" label on a line of its own; neither is script output. Only an "output:" that stands alone
 * at the start is the label, so a script that prints "output: 5" keeps its line.
 */
export function stripReturnHeader(output: string): string {
  return (output ?? '')
    .replace(/^\s*returns\s+-?\d+[ \t]*\r?\n?/i, '')
    .replace(/^\s*output:[ \t]*(\r?\n|$)/i, '');
}

function decode(text: string): string {
  try {
    return decodeURIComponent(text.replace(/\+/g, ' '));
  } catch {
    return text;
  }
}

/** Active Discovery output: one instance per line, "wildvalue##wildalias##description##wildvalue2##url-encoded props". */
export function parseDiscoveryOutput(output: string): DiscoveredInstance[] {
  const instances: DiscoveredInstance[] = [];
  for (const line of stripReturnHeader(output).split(/\r?\n/)) {
    if (line.trim() === '' || !line.includes('##')) continue;
    const [wildvalue, wildalias = '', description = '', , props = ''] = line.split('##');
    const properties: Record<string, string> = {};
    for (const pair of props.split('&')) {
      const eq = pair.indexOf('=');
      if (eq > 0) properties[decode(pair.slice(0, eq))] = decode(pair.slice(eq + 1));
    }
    instances.push({ wildvalue: wildvalue.trim(), wildalias: wildalias.trim(), description: description.trim(), properties });
  }
  return instances;
}

function asValue(text: string): number | string {
  const trimmed = text.trim();
  return trimmed !== '' && Number.isFinite(Number(trimmed)) ? Number(trimmed) : trimmed;
}

/**
 * The script's return value from the debug console's "returns N" header, if the output has one. It is
 * the value of the script's last statement: "return 1" and a final "def x = 5" report "returns 1" and
 * "returns 5" with no failure (checked on a collector). It is also the value the collector records in an
 * exitCode datapoint (checked live: return 3 gave ExitCode 3, return 0 gave 0), so by itself a non-zero
 * value says the script ended that way, not that it failed.
 */
export function returnValueOf(output: string): number | undefined {
  const match = /^\s*returns\s+(-?\d+)/i.exec(output ?? '');
  return match ? Number(match[1]) : undefined;
}

/**
 * What a debug-command result says about how a script run went: its return value and any error text the
 * collector returned (stderr, error, errorMessage, exception fields). The collector's answer to
 * "!groovy" carries only the combined output, so stderr is usually absent; a script that printed
 * nothing is reported so the caller does not mistake it for a clean run.
 */
export function describeScriptRun(run: any): { returnValue?: number; error?: string; empty: boolean } {
  const output = String(run?.output ?? '');
  const returnValue = returnValueOf(output);
  const errors = ['stderr', 'error', 'errorMessage', 'exception']
    .map(field => run?.[field])
    .filter((v: unknown) => typeof v === 'string' && v.trim() !== '' && !/^0$/.test(v.trim()));
  return {
    ...(returnValue !== undefined ? { returnValue } : {}),
    ...(errors.length > 0 ? { error: errors.join('\n') } : {}),
    // stripReturnHeader also drops the console's "output:" label, so an empty remainder means nothing was printed.
    empty: stripReturnHeader(output).trim() === '',
  };
}

/**
 * name=value or name: value lines of the output, first occurrence of a name winning. LogicMonitor's
 * namevalue parser accepts either separator, so the earlier of "=" and ":" splits the line.
 */
function nameValueLines(output: string): Map<string, string> {
  const values = new Map<string, string>();
  for (const line of stripReturnHeader(output).split(/\r?\n/)) {
    const positions = [line.indexOf('='), line.indexOf(':')].filter(i => i > 0);
    if (positions.length === 0) continue;
    const sep = Math.min(...positions);
    const key = line.slice(0, sep).trim();
    if (!values.has(key)) values.set(key, line.slice(sep + 1));
  }
  return values;
}

/**
 * Apply each datapoint's post-processor to collection output. `wildvalue` is set for one instance of a
 * batchscript DataSource, where ##WILDVALUE## in a postProcessorParam stands for it.
 */
export function evaluateDatapoints(dataPoints: any[], output: string, wildvalue?: string, returnValue?: number): DatapointResult[] {
  const lines = nameValueLines(output);
  return (dataPoints ?? []).map((dp: any): DatapointResult => {
    const name = String(dp?.name);
    const method = dp?.postProcessorMethod ?? '';
    // Datapoints the collector fills itself, not parsed from the output (verified live: the script's own
    // return value is the exit code, and responseTime is the whole script's run time in milliseconds)
    if (dp?.rawDataFieldName === 'exitCode') {
      return returnValue !== undefined
        ? { name, value: returnValue }
        : { name, note: 'exit code: the collector did not report a return value for this run; check this datapoint on a real resource' };
    }
    if (dp?.rawDataFieldName === 'responseTime') {
      return { name, note: 'response time is not simulated: on the collector it is the run time of the whole script in milliseconds; check this datapoint on a real resource' };
    }
    if (method === 'namevalue') {
      const param = String(dp.postProcessorParam ?? '');
      const key = wildvalue === undefined ? param : param.split('##WILDVALUE##').join(wildvalue);
      return lines.has(key)
        ? { name, value: asValue(lines.get(key)!) }
        : { name, note: `no "${key}=value" or "${key}: value" line in the output (NaN/no data)` };
    }
    if (method === 'none' || method === '') {
      const whole = stripReturnHeader(output).trim();
      return whole !== '' ? { name, value: asValue(whole) } : { name, note: 'empty output' };
    }
    return { name, note: `post-processor "${method}" is not simulated; check this datapoint on a real resource` };
  });
}

/**
 * Warnings about the saved datapoints that this test cannot see in its own results. A script or
 * batchscript datapoint reads the collection output through rawDataFieldName ("output"); when it is
 * empty LogicMonitor reports 'The datapoint X ... uses an unknown raw datapoint' and collects no data,
 * yet evaluateDatapoints still shows values because it reads the output directly. Expression
 * datapoints compute from other datapoints and do not use the field.
 */
export function datapointWarnings(dataPoints: any[]): string[] {
  const missing = (dataPoints ?? [])
    .filter((dp: any) => dp && dp.postProcessorMethod !== 'expression' && (dp.rawDataFieldName === undefined || dp.rawDataFieldName === null || dp.rawDataFieldName === ''))
    .map((dp: any) => String(dp.name));
  if (missing.length === 0) return [];
  const shown = missing.length > 10 ? `${missing.slice(0, 10).join(', ')} and ${missing.length - 10} more` : missing.join(', ');
  return [
    `${missing.length} datapoint(s) have no rawDataFieldName (${shown}). A script DataSource needs rawDataFieldName "output" on each datapoint, or LogicMonitor reports "uses an unknown raw datapoint" and collects no data, even though the values below look right. Fix it with update_datasource (send each datapoint's id and rawDataFieldName:"output").`,
  ];
}
