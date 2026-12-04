// AI-assisted tools generated or optimized code for a LogicMonitor MCP server saved map widget check; human developers reviewed, tested, and validated it for security and reproducibility.

/**
 * A savedMap widget shows a map saved in the portal UI (Maps) and needs config.savedMapId, the id of that
 * map. Without it, or with the wrong field name (mapId), LogicMonitor answers only "invalid savedMapId".
 * Catch it first with a message that names the field.
 */
export function savedMapIdError(config: { savedMapId?: unknown; mapId?: unknown }, isUpdate: boolean): string | undefined {
  const id = typeof config.savedMapId === 'string' && config.savedMapId.trim() !== '' ? Number(config.savedMapId) : config.savedMapId;
  if (typeof id === 'number' && Number.isInteger(id) && id > 0) return undefined;
  if (isUpdate && config.savedMapId === undefined && config.mapId === undefined) return undefined; // an update that leaves the map alone
  const hint = config.mapId !== undefined && config.savedMapId === undefined
    ? ' The field is named savedMapId; "mapId" is not a widget field.'
    : '';
  return `A savedMap widget needs config.savedMapId, the id of a saved map created in the portal UI under Maps.${hint} No tool lists or creates maps (the public API has no maps endpoint), so take the id from the map's URL in the UI or from "get_widget" on an existing savedMap widget (it also returns savedMapName and savedMapGroupName).`;
}
