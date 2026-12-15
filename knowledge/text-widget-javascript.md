<!--
AI-assisted tools generated or optimized code for a LogicMonitor knowledge resource on JavaScript text widgets; human developers reviewed, tested, and validated it for security and reproducibility.
-->
# Text widgets with HTML and JavaScript that call the LogicMonitor API

A dashboard widget of type `text` renders HTML, and a `<script>` in it can call the portal's REST API **as the person viewing the dashboard**: the browser's own login session does the authentication, so no API token is stored in the widget. That lets a dashboard pull data straight from the API and show it your way (a table, a computed number) instead of being limited to the stock widget types.

Everything below was read from working widgets on haservicestest (dashboard 2953: widgets 39417 "Test JS code", 43131 "WEE Technology Direct Group Count", 42337 "WEE Technology Groups") or tested on a throwaway dashboard there. Both examples below were created from this text with `create_widget` and opened in a browser on haservicestest (2026-12-03): the table listed the group's three sub-groups and the number showed 3, so they render live API data. "Not tested" marks what was not.

## Creating and changing the widget

The HTML and script are the widget's `content` field. Pass it in `config`:

```text
create_widget   dashboardId, name, type: "text", interval: 3, config: { "content": "<div id=\"x\">...</div><script>...</script>" }
update_widget   widgetId, config: { "content": "..." }      (send the whole new content)
get_widget      widgetId                                    (content comes back as stored)
```

- `type` is `text` (not `html`; `html` is another type that `list_widgets` shows). `interval` is the refresh in minutes (the working widgets use 3); `theme` and `timescale` can be left to their defaults.
- **Stored as sent.** A body with `<style>`, inline `<script>`, an external `<script src>`, `<link>`, `<iframe>`, `<input>`, `<button onclick>`, `<img onerror>`, entities (`&amp;`, `&hellip;`) and non-ASCII characters came back from `get_widget` byte for byte. The API does not sanitise it. What the browser then does with them was checked on haservicestest (a signed-in viewer in a browser; the browser was not recorded): the widget is rendered in an **iframe on the portal's own origin** (`location.origin` is the portal, `window.top !== window`), which is why `fetch("/santaba/rest/...")` carries the viewer's session. **Nothing was stripped or blocked:** an inline `<script>`, an external `<script src>` (a `data:` URL was used), an `<iframe srcdoc>` (its content loaded), an `<img onerror>` handler and an inline `<button onclick>` all ran; a `<style>` block and a `<link rel="stylesheet">` (a `data:` URL) were both applied (a 3px border from each showed). **One catch is text colour:** the portal's theme sets it, and a stylesheet rule that sets only `color` (even an id selector with `!important`) lost to it, while an inline `style="color:..."` attribute won (also with `!important`, and on a nested span). Set text colours with inline `style` attributes, or check a stylesheet colour in the browser before relying on it. Other properties (border, background, font, layout) took effect from a stylesheet.
- A rename or other `update_widget` without `config` leaves `content` untouched.
- To change a few characters, pass `contentEdits: [{ "find": "...", "replace": "...", "replaceAll": false }]` instead of `config.content`. The tool reads the saved content, applies the edits in order and saves it; a `find` that matches zero times, or several times without `replaceAll`, refuses the call and changes nothing. The result reports the number of replacements, not the content.
- Size: the working widgets are 7-9 KB. Bodies of 20,000, 200,000 and 400,000 characters were stored intact (checked on haservicestest). The limit is LogicMonitor's request size, not a content field: a body that pushes the request past 409,600 bytes is refused with HTTP 400 `Request content is too large, max allowed size is 409600` (the "received payload size" it quotes is not reliably the content length), so keep a widget body well under 400 KB; real widgets never come near it.
- Put the widget on a dashboard you can open and look at it in the portal: `get_widget_data` does not render a text widget, so the only way to see the result is the browser. Wrap everything in one `<div id="...">` with a unique id and scope the CSS to that id so styles do not leak to other widgets.
- Dashboard `description` is limited to 255 characters (`create_dashboard` refuses more). A dashboard in a folder must be public (sharable).

## How the script authenticates and calls the API

Use paths under `/santaba/rest` on the portal's own origin (relative URLs). Send `credentials: "same-origin"` and the header `X-Version: 3`. A GET needs a CSRF token that you fetch first:

1. `GET /santaba/rest/functions/dummy` with headers `X-Version: 3` and `X-CSRF-Token: Fetch`; read the token from the `X-CSRF-Token` response header.
2. Send it as `X-CSRF-Token` on every call. LogicMonitor may rotate it: keep the newest value from each response.
3. On HTTP 401 or 403, drop the token and retry once (the session may have refreshed).

Minimal helper (used by all the working widgets):

```js
var lmApi = (function () {
  var csrfToken;
  async function refreshCsrfToken() {
    var response = await fetch("/santaba/rest/functions/dummy", {
      credentials: "same-origin",
      headers: { "X-Version": "3", "X-CSRF-Token": "Fetch" }
    });
    if (!response.ok) throw new Error("CSRF bootstrap failed: HTTP " + response.status);
    csrfToken = response.headers.get("X-CSRF-Token");
    if (!csrfToken) throw new Error("No X-CSRF-Token header returned");
  }
  async function request(path, retry) {
    if (retry === undefined) retry = true;
    if (!csrfToken) await refreshCsrfToken();
    var response = await fetch(path, {
      credentials: "same-origin",
      headers: { "X-Version": "3", "X-CSRF-Token": csrfToken }
    });
    var refreshed = response.headers.get("X-CSRF-Token");
    if (refreshed) csrfToken = refreshed;
    if ((response.status === 401 || response.status === 403) && retry) {
      csrfToken = null;
      return request(path, false);
    }
    return response;
  }
  return { request: request };
})();
```

The calls are the same as the REST API's, so the filter, fields, size and offset rules of the tools apply (`filter=fullPath:"A/B"`, `fields=id,name`, URL-encode them with `encodeURIComponent`). The response body is `{ "items": [...] }` at the top level for the list endpoints used here.

### Paging

`size` is at most 1000. Page with `size` and `offset`, and stop when a page returns fewer rows than `size`: **`total` is unreliable** (often negative on the alerts endpoint), so never page on it. The "Test JS code" widget (39417) pages the active alerts this way (`/santaba/rest/alert/alerts?filter=cleared:"false"&size=1000&offset=N&sort=-startEpoch`) with a cap of 50 pages as a safety stop.

### Errors and permissions

The script sees what **the viewer** may see: the API answers with the viewer's permissions. Show failures in the widget instead of leaving "Loading...": check `response.ok`, put `"HTTP " + response.status` and the endpoint in a visible status line, and treat an empty `items` as "not found" (as the examples do). What a viewer without access to an endpoint sees was checked on haservicestest with a user whose only role ("No Access") grants read on that one dashboard and nothing else: the CSRF bootstrap still worked (HTTP 200, token received), and the list endpoints for devices, admins and roles answered **HTTP 200 with `{"total": 0, "items": []}`**, not 403 and not a login redirect; the dashboards list returned only the dashboard being viewed. So an empty `items` can mean "nothing matches" or "you may not see it": say so in the widget instead of "not found". A 403 was not seen on these endpoints; keep handling it anyway.

## Escaping

Anything from the API that you put into `innerHTML` must be escaped (resource names, group names and alert text can contain `<`, `&` and quotes), or set with `textContent`. Escape all five characters, `&` first-class:

```js
function esc(v) {
  if (v === null || v === undefined) return "";
  return String(v).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
  });
}
```

Inside the `<script>` body, never write the text `</script>`; split it (`"</scr" + "ipt>"`) if you must. Inside a `create_widget` call the content is a JSON string, so every `"` and `\` in it must be escaped for JSON.

## Example 1: a table from a list endpoint

Direct sub-groups of a resource group, with their sub-group and resource counts. Set `PARENT_GROUP_PATH` to a group's full path (from `list_resource_groups`). Verified shape on haservicestest: `fields=id,name,fullPath,subGroups` returns the group with a `subGroups` array whose items have `name`, `numOfDirectSubGroups` and `numOfHosts`.

```html
<div id="lm-groups"><style>
    #lm-groups { font-family: Arial, Helvetica, sans-serif; font-size: 12px; color: #eee; }
    #lm-groups table { border-collapse: collapse; width: 100%; }
    #lm-groups th, #lm-groups td { border: 1px solid #444; padding: 4px 8px; text-align: left; white-space: nowrap; }
    #lm-groups th { background: #222; position: sticky; top: 0; }
    #lm-groups tr:nth-child(even) td { background: rgba(255,255,255,0.03); }
    #lm-groups .status { padding: 6px 0; }
    #lm-groups .status.error { color: #ff5c5c; }
    #lm-groups .wrap { max-height: 100%; overflow: auto; }
  </style><div class="status" id="lm-groups-status">Loading groups&hellip;</div><div class="wrap"><table id="lm-groups-table" style="display: none; width: 100%;"><thead><tr><th>Group</th><th>Sub-groups</th><th>Resources</th></tr></thead><tbody></tbody></table></div></div><script>
(function () {
  "use strict";

  var PARENT_GROUP_PATH = "Customers/Acme";

  var lmApi = (function () {
    var csrfToken;
    async function refreshCsrfToken() {
      var response = await fetch("/santaba/rest/functions/dummy", {
        credentials: "same-origin",
        headers: { "X-Version": "3", "X-CSRF-Token": "Fetch" }
      });
      if (!response.ok) throw new Error("CSRF bootstrap failed: HTTP " + response.status);
      csrfToken = response.headers.get("X-CSRF-Token");
      if (!csrfToken) throw new Error("No X-CSRF-Token header returned");
    }
    async function request(path, retry) {
      if (retry === undefined) retry = true;
      if (!csrfToken) await refreshCsrfToken();
      var response = await fetch(path, {
        credentials: "same-origin",
        headers: { "X-Version": "3", "X-CSRF-Token": csrfToken }
      });
      var refreshed = response.headers.get("X-CSRF-Token");
      if (refreshed) csrfToken = refreshed;
      if ((response.status === 401 || response.status === 403) && retry) {
        csrfToken = null;
        return request(path, false);
      }
      return response;
    }
    return { request: request };
  })();

  function el(id) { return document.getElementById(id); }

  function esc(v) {
    if (v === null || v === undefined) return "";
    return String(v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function setStatus(msg, isError) {
    var s = el("lm-groups-status");
    s.textContent = msg;
    s.className = "status" + (isError ? " error" : "");
  }

  function renderRows(groups) {
    var tbody = el("lm-groups-table").querySelector("tbody");
    tbody.innerHTML = "";
    groups.forEach(function (g) {
      var tr = document.createElement("tr");
      tr.innerHTML =
        "<td>" + esc(g.name) + "</td>" +
        "<td>" + esc(g.numOfDirectSubGroups) + "</td>" +
        "<td>" + esc(g.numOfHosts) + "</td>";
      tbody.appendChild(tr);
    });
    el("lm-groups-table").style.display = groups.length ? "" : "none";
  }

  async function loadGroups() {
    var filter = encodeURIComponent('fullPath:"' + PARENT_GROUP_PATH + '"');
    var fields = encodeURIComponent("id,name,fullPath,subGroups");
    var path = "/santaba/rest/device/groups?filter=" + filter + "&fields=" + fields;
    try {
      var response = await lmApi.request(path);
      if (!response.ok) throw new Error("HTTP " + response.status + " fetching groups");
      var body = await response.json();
      var items = (body && Array.isArray(body.items)) ? body.items : [];
      if (!items.length) {
        setStatus('Group not found: "' + PARENT_GROUP_PATH + '"', true);
        return;
      }
      var subGroups = items[0].subGroups || [];
      subGroups.sort(function (a, b) { return a.name.localeCompare(b.name); });
      setStatus("Sub-groups: " + subGroups.length + " (updated " + new Date().toLocaleTimeString() + ")");
      renderRows(subGroups);
    } catch (err) {
      setStatus("Error loading groups: " + err.message, true);
    }
  }

  loadGroups();
})();
</script>
```

## Example 2: a computed number

A big number: how many direct sub-groups a group has (`numOfDirectSubGroups` from the same endpoint). The same pattern works for any single value the API returns or you compute from `items`.

```html
<div id="lm-group-count"><style>
    #lm-group-count { font-family: Arial, Helvetica, sans-serif; color: #eee; text-align: center; padding-top: 10px; }
    #lm-group-count .big-number { font-size: 96px; font-weight: bold; line-height: 1; }
    #lm-group-count .label { font-size: 12px; color: #aaa; margin-top: 4px; }
    #lm-group-count .status.error { color: #ff5c5c; font-size: 12px; }
  </style><div class="big-number" id="lm-group-count-value">&hellip;</div><div class="label">Direct sub-groups</div><div class="status" id="lm-group-count-status"></div></div><script>
(function () {
  "use strict";

  var PARENT_GROUP_PATH = "Customers/Acme";

  var lmApi = (function () {
    var csrfToken;
    async function refreshCsrfToken() {
      var response = await fetch("/santaba/rest/functions/dummy", {
        credentials: "same-origin",
        headers: { "X-Version": "3", "X-CSRF-Token": "Fetch" }
      });
      if (!response.ok) throw new Error("CSRF bootstrap failed: HTTP " + response.status);
      csrfToken = response.headers.get("X-CSRF-Token");
      if (!csrfToken) throw new Error("No X-CSRF-Token header returned");
    }
    async function request(path, retry) {
      if (retry === undefined) retry = true;
      if (!csrfToken) await refreshCsrfToken();
      var response = await fetch(path, {
        credentials: "same-origin",
        headers: { "X-Version": "3", "X-CSRF-Token": csrfToken }
      });
      var refreshed = response.headers.get("X-CSRF-Token");
      if (refreshed) csrfToken = refreshed;
      if ((response.status === 401 || response.status === 403) && retry) {
        csrfToken = null;
        return request(path, false);
      }
      return response;
    }
    return { request: request };
  })();

  function el(id) { return document.getElementById(id); }

  function fail(msg) {
    el("lm-group-count-value").textContent = "—";
    el("lm-group-count-status").textContent = msg;
    el("lm-group-count-status").className = "status error";
  }

  async function loadGroupCount() {
    var filter = encodeURIComponent('fullPath:"' + PARENT_GROUP_PATH + '"');
    var fields = encodeURIComponent("id,name,fullPath,numOfDirectSubGroups");
    var path = "/santaba/rest/device/groups?filter=" + filter + "&fields=" + fields;
    try {
      var response = await lmApi.request(path);
      if (!response.ok) throw new Error("HTTP " + response.status + " fetching group");
      var body = await response.json();
      var items = (body && Array.isArray(body.items)) ? body.items : [];
      if (!items.length) {
        fail('Group not found: "' + PARENT_GROUP_PATH + '"');
        return;
      }
      el("lm-group-count-value").textContent = items[0].numOfDirectSubGroups;
    } catch (err) {
      fail("Error: " + err.message);
    }
  }

  loadGroupCount();
})();
</script>
```

## Third-party libraries (maps, charts)

A widget can load a library such as Leaflet, with two portal quirks (found building a map widget; the API stores `config.content` verbatim, so what goes wrong happens in the browser at render time):

- **A script from a CDN runs; a stylesheet link does not.** `<script src="https://unpkg.com/..." integrity="sha384-..." crossorigin="">` works (keep the integrity hash). An external `<link rel="stylesheet" href="https://unpkg.com/...">` had no effect (Leaflet's tiles computed `display: inline`), although a `data:` URL stylesheet link applied in the test above; not tested: why they differ. **Paste the library's CSS inline in a `<style>` block** inside the widget.
- **Portal CSS overrides plain class rules.** `.leaflet-tile { position: absolute }` computed `position: relative`. Scope every rule that matters to the widget's wrapper id and add `!important`: `#my-map .leaflet-tile { position: absolute !important; }`. Check each positioning rule the library depends on (tiles, panes, markers, controls).
- **Debug panel.** When something renders wrong, write a temporary `<pre>` into the widget that prints `getComputedStyle(el).position` / `.display` and `el.outerHTML` for the failing elements, then screenshot the dashboard. That found both causes above; remove the panel afterwards.
- **A refresh re-runs the script.** A `setInterval` in it needs a "still attached" check (`if (!document.body.contains(root)) { clearInterval(timer); return; }`) or the timers pile up with each refresh.
- **Maps without a library.** A keyless `https://maps.google.com/maps?q=<lat>,<lng>&z=1&output=embed` iframe works but cannot draw a path.

## Reading datapoint history

`GET /santaba/rest/device/devices/{deviceId}/devicedatasources/{ddsId}/instances/{instanceId}/data?datapoints=a,b&start=<seconds>&end=<seconds>` (same `lmApi` helper as above). The response has:

- `dataPoints`: the datapoint names, **not necessarily in the order requested**; map columns by name.
- `values`: one row per sample, **newest first**, in the `dataPoints` column order.
- `time`: the sample times in milliseconds, matching `values` row for row.
- `nextPageParams`: a query string (empty or absent on the last page); merge it into the next request to page.

## Limits and cautions

- **Prefer read-only calls.** The script runs with the viewer's own session, so it can do whatever that user can, including writes. A widget that sends anything other than GET is a risk on a shared dashboard; do not build one unless that is the point.
- **Everyone who opens the dashboard runs the script** and sees what their own permissions allow. On a public (sharable) dashboard that is a wide audience; do not put secrets, tokens or customer-identifying constants in the widget body (anyone who can open the widget definition can read the source).
- **Rate limits.** Every viewer and every refresh makes its own API calls, and REST API rate limits apply (the server logs show 500 calls per 60 seconds on haservicestest for an API token). **The session is limited too, and differently** (measured on haservicestest, one signed-in user, sequential `GET /dashboard/dashboards?size=1`): the response headers `x-rate-limit-limit`, `x-rate-limit-remaining` and `x-rate-limit-window` read 200, 0 and 60 (200 calls per 60 seconds), yet 265 and 347 calls got through in two runs of 19 and 44 seconds before it refused, so treat 200 per minute as the safe ceiling. **The refusal is HTTP 400, not 429**: the body is `{"errorMessage":"You have exceeded the rate limit for this API...","errorCode":429}` and there is no `Retry-After` header. A script that retries only on `response.status === 429` will miss it; also check `errorCode === 429` in the body of a 400, and back off for a minute. Keep the widget `interval` long, request only the `fields` you need and page with the largest useful `size`.
- **Shared links and embedding** do not work for a script that uses the viewer's session (measured on haservicestest). The portal has no public link for a whole dashboard, only for a single widget (a `sharedwidget?auth=...` URL). Opened in a private window with no login, the widget renders and its script runs, but the cookie list shows only `sessionTrackerUuid`, the CSRF call (`GET /santaba/rest/functions/dummy`) still answers HTTP 200 with a token, and **every REST call then answers HTTP 401** (a JSON body, `{"errorMessage":"HTTP 401 Unauthorized","errorCode":1400}`). The same link inside an `<iframe>` on a local page (`file://`, a different origin) loaded and ran too (no frame-blocking header stopped it), with no cookies visible to the script, and the 401s came back as an **HTML error page** (`text/html`, title "error page") instead of JSON, so `response.json()` throws there. Do not use the CSRF call succeeding as proof of a session; check `response.ok` and the content type, and show the status in the widget. A text widget that needs API data therefore works for signed-in viewers only. Not recorded: whether the embedding page was opened signed in or out of the portal.
- This is dashboard content, not a DataSource script: the examples may be committed and shared.

## Checklist

1. One wrapper `<div id="unique-id">` and CSS scoped to it; a status line that shows errors.
2. The `lmApi` helper with the CSRF handshake; relative `/santaba/rest/...` paths; `encodeURIComponent` on filter and fields.
3. `esc()` (or `textContent`) for every API value shown.
4. Page on returned count, not on `total`.
5. Create with `create_widget` (`type: "text"`, `config.content`), read back with `get_widget`, then open the dashboard in the portal: the browser is the only place the result shows.
