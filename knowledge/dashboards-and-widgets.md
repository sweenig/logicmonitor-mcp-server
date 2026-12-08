# Dashboards and alert list widgets

Create a dashboard with `create_dashboard`, add widgets with `create_widget`, and arrange them with the dashboard's `widgetsConfig`. Read an existing dashboard and its widgets (`get_dashboard`, `list_widgets`, `get_widget` with `fields:"*"`) and copy what works: the UI's own settings are the best reference.

## Dashboards

- **Folder needs public.** Only a public (`sharable:true`) dashboard can be in a folder; for a private one LogicMonitor silently ignores `groupId` and leaves it in the root group. `create_dashboard` therefore defaults `sharable` to true when `groupId` is given, and `update_dashboard` refuses to move a private dashboard unless `sharable:true` is passed.
- **Layout.** `widgetsConfig` is a 12-column grid, `{ "<widgetId>": { col, row, sizex, sizey } }`. A tall narrow widget on the left (`col:1, sizex:2`) with alert lists at `col:3, sizex:10` is a common layout; an alert list of `sizey:4` shows a handful of rows. Give the tall widget a `sizey` equal to the stacked widgets' heights added up (eight alert lists of `sizey:4` next to a `sizey:32` widget), so both columns end together. Rows start at 1.
- **Dashboard-level property filters.** `defaultDashboardFilters` is a list of `{name, type}`, type `RESOURCE_PROPERTY` (for example `system.displayname`) or `INSTANCE_PROPERTY` (for example `auto.sdt.admin`). Sending the list replaces the existing filters. Whether a given widget honors an instance property filter is not something the API tells you; check in the UI.
- **Dashboard variables.** `widgetTokens` is `[{name, value}]`, for example `defaultResourceGroup`.

## Alert list widget (`type:"alert"`)

`filters` (what alerts) and `displaySettings` (how they look) are the two parts that matter.

- **`filters.dataSource`** is the DataSource's **display name** (`LogicMonitor Portal SDTs`), not its internal name. Wildcards work (`Collector*`). A widget that names a DataSource keeps naming it as plain text: renaming the DataSource later does not update the widget, and the widget silently shows nothing.
- **`filters.dataPoint`** is a datapoint name, a wildcard (`policy*`), or a comma-separated list of names (`collectorStructure,collectorStale,collectorMismatch`), which lets one widget cover the checks of one area. Wildcards can match more than you mean (`collector*` also matches `collectorHostViolations`), so list the names when they overlap. **`filters.severity`** takes `warn`, `error`, `critical` (not `warning`), comma separated for several, empty for all. **`cleared:"no"`** means open alerts only.
- **Time range.** Unless `displaySettings.isShowAll` is `true`, the widget only shows alerts inside the dashboard's time range. Set it to `true` to list every matching open alert whatever its age. (Found by comparing widgets that behave this way; it is not documented by LogicMonitor.)
- **`displaySettings.columns`** is the whole column list, each with `columnKey`, `visible`, `columnLabel`, `columnSize`. Keep the standard entries and hide the ones you do not want (`visible:false`) rather than deleting them. Standard keys include `alert-severity`, `alert-began` (Reported At), `alert-device`, `alert-datasource-instance`, `alert-datapoint`, `alert-value`, `alert-static-threshold`, `alert-notes`.
- **Custom columns** show an alert token or a property:

  ```json
  { "isDynamic": true, "visible": true, "columnLabel": "##ALERTVALUEDISPLAYSTATUSNAME##", "columnSize": 160,
    "isSortable": false, "componentName": "AlertList",
    "columnKey": "_23_23ALERTVALUEDISPLAYSTATUSNAME_23_23",
    "dataPath": ["customColumns", "##ALERTVALUEDISPLAYSTATUSNAME##"] }
  ```

  **The label is what LogicMonitor looks up**: the value comes back under the column's `columnLabel` and is resolved from it, so a custom column's label must be the token itself (`##auto.sdt.admin##`). Give it a friendly label and every cell is blank (tested). The `columnKey` and `dataPath` do not affect the result; the UI writes the key with `#` as `_23` and the first `.` as `_`.

  What resolves (tested on alerts of a DataSource with instance properties): `##auto.report.owner.name##` (an instance property, with its `auto.` prefix) and `##INSTANCE##` fill in; `##system.hostname##` and bare `system.hostname` (resource property) fill in; `##report.owner.name##` (no `auto.` prefix) and `##INSTANCE.PROPERTY.auto...##` come back blank. `##ALERTVALUEDISPLAYSTATUSNAME##` is the status display name of the value.
- **Do not hand-edit the column list.** `update_widget` with `displaySettings` should be treated as replacing the whole object, so send all of it. Use `update_widget`'s `columns` instead: it reads the current list and applies changes such as `[{"columnKey":"alert-static-threshold","visible":false},{"token":"##auto.sdt.admin##","columnSize":200}]`.
- **Which columns earn their space.** An alert list is read at a glance, so show the few that answer "what is wrong, where, and what do I fix" and hide the rest (`visible:false`). The usual answers, from building the portal group standard dashboard:
  - *Show almost always:* Reported At (`alert-began`), Resource/Website (`alert-device`), Instance (`alert-datasource-instance`), and `##ALERTVALUEDISPLAYSTATUSNAME##` when the DataSource defines status display names (it is the plain-language message).
  - *Show only when it adds something:* Datapoint (`alert-datapoint`) when the widget spans several datapoints, hide it when the filter leaves one; Alert Value (`alert-value`) when the number means something (a metric, a count of problems) and the status text does not already say it; Severity (`alert-severity`) when the widget spans severities, hide it on a single-severity widget; LogicModule (`alert-datasource`) when the widget spans DataSources; Static Threshold (`alert-static-threshold`) only when readers compare the value to it.
  - *Hide by default:* ServiceNow, ConnectWise, PagerDuty, JSM, Custom HTTP and Autotask incident (show only an integration the portal really has; a ticket link never fills in on a portal that is not integrated with that system), Dynamic Threshold (unless anomaly thresholds are used), Group, Instance Description (usually repeats Instance), Full Path, ACK By, ACK At, Notes, Cleared At (always empty on an open-alerts widget), Is In SDT, Historical SDT, Alert Rule, Escalation Chain, Notification State, Dependency Role, Suppression Type, Dependent Alerts Count, Alert Grouping Criteria, Log Metadata and Logs Partition. Show one of these on the widget that exists to look at it (for example ACK By on a shift-handover view, Is In SDT on an SDT audit).
  - *Property columns (`##auto.…##` instance properties and resource properties):* any property the DataSource sets or reads can be worth a column, depending on what the property tells the reader. Add the ones that say where to fix the problem (for example a property listing the groups to correct), and leave out those that would be blank on every alert the widget shows.
- **A new alert list gets the standard columns.** LogicMonitor creates an alert widget with no columns, so `create_widget` starts a `type:"alert"` widget from the UI's standard list (Severity, Reported At, Resource/Website, Instance, Datapoint and Alert Value shown, the rest hidden) and applies its `columns` argument (the same changes as `update_widget`) on top, unless `config.displaySettings.columns` is given.
- **A widget only stores the columns it was created with.** A widget created with a short column list does not carry the hidden standard columns, so `update_widget`'s `columns` cannot hide one that is not in the list (it fails with "no column with columnKey"). To hide standard columns on such a widget, send its complete `displaySettings` once (every standard column with `visible` set), after which `columns` works.
- **Custom column values are captured with the alert.** A property column fills in for an alert raised or refreshed after the property existed; an alert opened earlier shows blank until it updates, clears and reopens (seen after adding instance properties to a DataSource that already had open alerts).
- Other settings worth copying from a widget you like: `theme`, `fontsize`, `sort` (`-startEpoch` newest first), `playSound`.

## Checking that a widget shows what you meant

`get_widget_data` returns the widget's current rows. For an alert list, look at each row's `customColumns`: its keys are the column labels, and an empty value for a property that you know is set means the column is mislabelled or the alert predates the property. For a NOC widget, check which resources appear. Do this after building a widget; the UI may also show a stale copy until the page is refreshed, so refresh before concluding that a saved widget is wrong.

## NOC widget (`type:"noc"`)

Status tiles per resource for one DataSource: `items:[{type:"device", deviceGroupFullPath:"*", deviceDisplayName:"*", dataSourceDisplayName:"<display name>", instanceName:"*", dataPointName:"*", groupBy:"device", name:"##RESOURCENAME##"}]`. As with alert widgets, `dataSourceDisplayName` is plain text and is not updated when the DataSource is renamed. To show only some resources, give `deviceGroupFullPath` a resource group's full path (`2. Technology/SaaS/LogicMonitor`) instead of `"*"`; only members of that group appear. Find the path with `list_resource_groups` (`fullPath`).

## Dynamic table widget (`type:"dynamicTable"`)

One row per instance of a DataSource, one column per datapoint. Shape that works: `dataSourceId`, `dataSourceFullName` (`"<display name> (<internal name>)"`), `columns:[{columnName, dataPointId, dataPointName, unitLabel, enableForecast, roundingDecimal, rpn, displayType:"raw", colorThresholds:[]}]`, `displaySettings.columns:[{visible, columnLabel, columnSize, columnKey}]` (the first column is keyed `"device-name-1"` and shows the row name; the datapoint columns are keyed `"0"`, `"1"`, ... in order), `rows:[{label:"##INSTANCE##", groupFullPath:"*", deviceDisplayName:"*", instanceName:"*"}]`, `topX`, `sortOrder`.

- **`topX` is the row limit.** A positive number up to 25 is accepted and `-1` means all rows (the UI's "all (no limit)"). Anything else, such as 26, 50 or 100, is rejected with HTTP 400 "invalid top", so use `-1` and let `displaySettings.pageSize` (for example `"50"`) paginate. `create_widget` and `update_widget` refuse other values before calling LogicMonitor.
- Rows are ordered by the first datapoint column, descending when `sortOrder` is `"descending"`.
- **Colour the whole cell by state.** For a status view, use a bar column as a cell fill instead of a progress bar or percentage: `displayType:"colorBar"`, `minValue:-1`, `maxValue:0` and `colorThresholds` such as `[{relation:">", threshold:0, level:4}]`. A datapoint value of 0 or more is at or beyond `maxValue`, so the bar is always full and fills the whole cell; the colour is the signal. `level` is the severity: 2 yellow (warn), 3 orange (error), 4 red (critical); below every threshold the cell is green. `get_widget_data` shows `value` 100 for every filled cell, the real number in `rawValue` and the colour in `colorLevel` (a 0/1 flag showed `rawValue` 0 with `colorLevel` 1 and `rawValue` 1 with `colorLevel` 4). Do not use a 0..N range here: that turns the cell back into a progress bar, which is not what a status view wants. LogicMonitor allows only two `colorBar` columns per table (HTTP 400 "Only two columns can show percentage bars at once"), so give them to the two most important states, for example "account missing" (red) and a count of failing checks (orange), and keep the other columns `displayType:"raw"`.
- **Instance property columns.** A property of the instance (`auto.lm.token.owner`) shows as a column through `displaySettings.instanceColumns`, `[{"<property>": {"index": N, "columnName": "Owner"}}]`, with `index` continuing after the datapoint columns (two datapoints use 0 and 1, so the first property is 2), a matching entry in `displaySettings.columns` and the datapoint columns kept in step across the top-level `columns` and `displaySettings.columnsV4`. Use `update_widget` with `tableColumns` (`[{"instanceProperty":"auto.lm.token.owner","columnName":"Owner"}]`) instead of writing these by hand; it also changes a datapoint column's `colorThresholds`, `displayType` and range without resending `displaySettings`, and adds or removes datapoint columns. The shape matches what the UI writes (compare widget 1756 on amsobservability).
- **A row label does not resolve property tokens.** `rows[].label` takes `##RESOURCENAME##` and `##INSTANCE##`; `##auto.lm.token.type##` prints literally. Show a property as an instance property column. `get_widget_data` returns only the datapoint cells, so look at property columns in the UI.
- **At most 10 columns.** A table accepts 10 datapoint columns; an 11th is refused with HTTP 400 "max allowed column size is 10". Choose the columns that matter and leave the rest to the alert list.
- **A column's `rpn` only sees its own datapoint.** The expression runs on that column's datapoint (LogicMonitor's schema: "the Column name should be referenced as the datapoint"); naming other datapoints in it returns NaN for every row, and the table widget has no virtual datapoints. To show a derived value (for example the number of failing checks out of eight), make it a datapoint of the DataSource, emitted by the collection script as one more line, and point a column at it. Give it no alert threshold when each check already alerts on its own.
- For a multi-instance DataSource, `get_widget_data` identifies a row by `deviceDisplayName` (which holds the instance name) and `hostName` (the resource); the row `label` stays null.

## Gauge widget (`type:"gauge"`)

One number for the whole dashboard, for example "% of portals violating a check". Shape that works (copy an existing gauge with `get_widget` to see more): `legend`, `minValue:0`, `maxValue:100`, `dataPoint:{deviceGroupFullPath:"*", deviceDisplayName:"*", dataSourceFullName:"<display name> (<internal name>)", dataSourceId, instanceName:"*", dataPointName, dataPointId, aggregateFunction:"AVERAGE", dataSeries:"average", rpn:"<datapoint> * 100"}`, `colorThresholds` with all three levels (see below), `displayType:0`, `showPeak:false`.

- **`dataSeries` must be `average`, `max` or `min`.** Checked on haservicestest on 2026-12-08: a gauge saved with `dataSeries:"avg"` (and with `last`, `sum`, `first` or `count`) is accepted by the API and `get_widget_data` returns its value, but the dashboard shows the error **"Name is null"** instead of the gauge, and only a person looking at the dashboard sees it. `create_widget` and `update_widget` therefore refuse any other value. `timescale` may be `day` or `1day`, `displaySettings` may be `{}`, and `rpn` may be the datapoint name or an expression; none of those caused the error.
- **A complete working gauge** (use with `create_widget`, `type:"gauge"`, `interval:3`, `timescale:"1day"`):

```json
{"legend":"Plan delivered","minValue":0,"maxValue":100,"showPeak":false,"displayType":1,"displayUnit":"%",
 "displaySettings":{"showFilter":false,"overrideFilter":false},
 "dataPoint":{"deviceGroupFullPath":"*","deviceDisplayName":"Santa's Sleigh","dataSourceFullName":"Santa Tracker (Santa_Tracker)","dataSourceId":116799576,
   "instanceName":"Santa_Tracker-Santa Claus","dataPointName":"planDeliveredPercent","dataPointId":52904,"aggregateFunction":"SUM","dataSeries":"max","rpn":""},
 "colorThresholds":[{"relation":"<=","threshold":80,"level":2},{"relation":"<=","threshold":50,"level":3},{"relation":"<=","threshold":40,"level":4}]}
```

- **A percentage of a 0/1 datapoint** is the average across the matching resources times 100: `aggregateFunction:"AVERAGE"` with `rpn:"<datapoint> * 100"` (one of 26 portals failing reads 3.8). The `rpn` names the datapoint it works on, as in the table.
- **The denominator is the instances that report.** An instance with No Data for that datapoint is left out of the average, so a check that is only reported while an account exists can be a percentage of fewer portals than a check that is always reported. Keep that in mind when gauges for different datapoints sit side by side.
- **Colour direction.** `colorThresholds` use `relation` and `level` (2 yellow, 3 orange, 4 red). For "higher is worse" use `>`; for "lower is worse", as an up percentage is, use `<=` with the lowest threshold at the worst level.
- **Make every gauge in a set point the same way**, so a full gauge always means compliant. For a 0/1 "bad" datapoint use `rpn:"(1 - <datapoint>) * 100"`; for a 0/1 "good" datapoint use `rpn:"<datapoint> * 100"`. Mixed orientation (some bad when full, some bad when empty) is the first thing a reader trips over.
- **Always send all three `colorThresholds` levels** (2 warning, 3 error, 4 critical). A level that is left out gets `> 0`, which colours the gauge wrongly, so `create_widget` and `update_widget` refuse a gauge with a level missing. The standard for a "full is good" gauge is `[{relation:"<=", threshold:80, level:2}, {relation:"<=", threshold:50, level:3}, {relation:"<=", threshold:40, level:4}]`.
- **The `rpn` runs after the AVERAGE across instances, not per instance.** `if(eq(...))` returned 0 although 3 of 188 locations matched, and `==` is refused ("Invalid virtual datapoint expression"). Only expressions that are linear in the average (`x * 100`, `(1 - x) * 100`, `(4 - x) * 25`) give a true percentage, so to count a state the DataSource must emit a 0/1 helper datapoint for it.
- **The 600-instance limit.** A gauge shows no data when its aggregate spans more than 600 instances, and `get_widget_data` on it can time out. Filter the dashboard by a resource property (for example `system.displayname`) or an instance property to bring it back under the limit; a dashboard-level filter is the fix, not a different widget.
- `get_widget_data` returns `currentValue` plus a long `historyValues` array. Pipe it through a script instead of printing it whole.

## Saved map widget (`type:"savedMap"`)

Shows a map saved in the portal UI (Maps). `config.savedMapId`, the id of that map, is required; the field is not `mapId`, and `create_widget` refuses a savedMap widget without it (LogicMonitor itself only says `invalid savedMapId`). Example: `create_widget` with `type:"savedMap"` and `config:{"savedMapId":2}`; `get_widget` then returns `savedMapId:2`, `savedMapName:"SANTA"` and `savedMapGroupName:"WEE"`, so read the name and group back to confirm it is the map you meant.

- **No tool lists or creates maps.** The public API has no maps endpoint, so the id comes from the map's URL in the UI, or from `get_widget` on a savedMap widget that already shows it.
- **The id is per portal.** The same id can be a different map on another portal and LogicMonitor shows it without an error; `import_dashboard` warns when the names differ.

## After renaming a DataSource

Run `find_widgets_using_datasource` with the old display name (and the old internal name, for graph widgets), then fix `filters.dataSource` / `items[].dataSourceDisplayName`, and any dashboard description that names it.
