<!--
AI-assisted tools generated or optimized code for a LogicMonitor knowledge resource on writing TopologySource scripts; human developers reviewed, tested, and validated it for security and reproducibility.
-->
# Writing a TopologySource that draws a map

A TopologySource reports **relationships (edges)** between things LogicMonitor already knows. It does not create the things. Read this before "create_topologysource" or "update_topologysource".

Everything below was read from built-in and custom sources on haservicestest (TopologySources 37, 76, 77; PropertySources 91, 94, 330 and the other addERI_* ones) and tested there with a working Santa Tracker map.

## The rule that decides everything: every end is an ERI

Each edge's `from` and `to` is an **external resource ID (ERI)**: a string that a resource or an instance has registered. An edge draws only when both ends match an ERI that exists. An id you make up (a "vertex" with an invented name) matches nothing and the map stays empty, with no error. A first version that printed custom vertices mapped nothing; the same script printing ERIs mapped at once.

## What the script prints

Edges only, as JSON on standard output, then `return 0`:

```json
{"edges": [
  {"from": "santa-claus", "to": "santa-sleigh", "type": "Rides"},
  {"from": "santa-sleigh", "to": "santa-dasher", "type": "Hitch"}
]}
```

- `from` and `to`: ERIs. `type`: the edge label shown on the map (any text; reuse the same text for the same kind of relationship).
- The same pair can appear in both directions (an edge is directed). Print duplicates once (a `LinkedHashSet` in Groovy).
- Reading its own resource's properties works (`hostProps.get("name")`); the script runs on the collector once per matching resource every `collectInterval`.
- Do not print `vertices` with ids of your own. Older sources show a commented-out `results['vertices']`; leave it out.
- "create_topologysource" and "update_topologysource" save any script but add `warnings` to the result when it never mentions `edges`, or prints `vertices` and never mentions an ERI. It is a text check (comments ignored), so a script that builds the `edges` key dynamically can ignore the first warning.

## Where the ERIs come from

**Instances (a DataSource's instances)** get theirs from Active Discovery. Each discovery line ends with `####` followed by instance properties, and two of them are the ERI:

```
<wildvalue>##<display name>##<description>####predef.externalResourceID=santa-dasher&predef.externalResourceType=SantaCrew
```

After the next discovery, `list_resource_instances` shows the properties on each instance. A resource that is not a DataSource instance cannot take ERIs this way.

**Resources (devices)** need an **addERI_\*** PropertySource, a PropertySource in group `ERI` that applies to the resource. LogicMonitor's own (addERI_Linux, addERI_Windows, addERI_Device, addERI_Cisco and about fifty more) use the `lm.topo` snippet (collector 30.000 or later). A minimal one for a resource that should be known as `santa-sleigh`:

```groovy
import org.json.JSONArray
import com.logicmonitor.common.sse.utils.GroovyScriptHelper as GSH
import com.logicmonitor.mod.Snippets

def eri = "santa-sleigh"
def ert = "SantaSleigh"

def modLoader = GSH.getInstance()._getScript("Snippets", Snippets.getLoader()).withBinding(getBinding())
def lmtopo = modLoader.load("lm.topo", "0")

def keyNamespace = hostProps.get(hostProps.get("topo.namespace", ""), "")
def keyBlacklist = hostProps.get("topo.blacklist", "").tokenize(",")

def eriArray = new JSONArray()
lmtopo.emitEri("santa", 1, [eri], ert, eriArray)      // category, priority, ERIs, type, target array
lmtopo.printEriArray(eriArray, keyNamespace, keyBlacklist)
println "predef.externalResourceID=${eri}"
println "predef.externalResourceType=${ert}"
return 0
```

- `emitEri` and `printEriArray` write the raw ERI array LogicMonitor reads (it ends up as the auto property `auto.raweris`). The two `println` lines also set `predef.externalResourceID` and `predef.externalResourceType` on the resource, which is what made the Santa sleigh map.
- **Do not set `predef.externalResourceID` with "update_resource_property".** LogicMonitor stores it as an auto property with a lower-cased name (`predef.externalresourceid`) and no PropertySource, and it cannot be deleted afterwards. Only a PropertySource's output counts.
- A built-in source for the same device already sets ERIs from MAC addresses, LLDP or CDP (addERI_Device, addERI_Linux, ...). Use those ERIs when you connect to real network gear or servers; invent your own ERIs only for things nothing else knows about.

## The ERT (external resource type)

`predef.externalResourceType` and the `ert` argument of `emitEri` label what kind of thing the ERI is. Values used by the built-in sources on haservicestest: `PhysicalServer` (the default of addERI_Linux and addERI_Windows), `VirtualMachineResource` (a VM, found by its MAC prefix or model), `LoadBalancer` (addERI_F5) and `KubernetesNode`. A name of your own (`SantaSleigh`, `SantaCrew`) was accepted and mapped. LogicMonitor publishes a fixed list at https://www.logicmonitor.com/support/external-resource-types; its body is not readable through a plain fetch, so ask the user for it when the type matters (for example to get an icon or to merge with a built-in source's resource).

## The "property" collection method (no script)

`collectionMethod: "property"` maps a resource property that already lists related ERIs to edges, with no script. Pass `properties`, a JSON array **string**, to "create_topologysource" (the tool stores it in `collectorAttribute.properties`; a source created this way keeps `scriptType` `embed` and an empty script, where LogicMonitor's own property sources show `scriptType` `property`, and the portal accepted it). AWS_EC2_Topology (id 37) reads:

```json
[
  {"edgeType": "Elastic Beanstalk", "isIncomingOrOutgoing": "outgoing", "propertyName": "system.aws.tag.elasticbeanstalk:environment-id", "propertyType": "simple", "jsonPropertyField": ""},
  {"edgeType": "EBS", "isIncomingOrOutgoing": "outgoing", "propertyName": "system.aws.blockDeviceMappings", "propertyType": "json_array", "jsonPropertyField": "volumeId"}
]
```

- `propertyType` `"simple"`: the property's value is one ERI. `"json_array"`: the value is a JSON array of objects and `jsonPropertyField` names the field in each that holds the ERI.
- `isIncomingOrOutgoing`: whether the edge points at the related ERI (`outgoing`) or from it (`incoming`).
- The property must exist on the resource and its values must be ERIs another resource has registered. Created from the tool, one with `collectionMethod: "property"` was stored with the properties and no script.

## Timing and checking

- **Test the script in seconds.** "test_topologysource" runs a saved source (`topologySourceId`) or a draft (`script`) on the resource's collector with `hostId` set and checks what it printed: JSON with an `edges` array, every edge with `from`, `to` and `type`, no `vertices` of your own invention, and with `checkEris: true` the edge ends no resource has registered (instance ERIs are not checked). To see or change the raw run, use "execute_groovy_script" as below.
- **The same by hand.** Run it with "execute_groovy_script" using the source's script as `scriptBody`, the resource it applies to as `hostId`, and that resource's collector as `collectorId`. The resource's properties are bound as `hostProps`, exactly as in a real collection. Checked on haservicestest: the Santa Tracker script run this way printed the same 36 edges the collector stored for the resource. Print what you need with `println` (standard error does not come back) and read the first line `returns N`. This tests the script's output, not the map.
- **See what the real collection did.** On the resource's collector run "execute_debug_command" with `!tplist ts=<TopologySource name>` (add `h=<system.hostname>`; it matches the resource's `system.hostname`, not its display name) to list the runs with status and run time, then `!tpdetail <id from the list>` for one run: the host properties it saw (including `PREDEF.EXTERNALRESOURCEID` and `AUTO.RAWERIS`), `Error message`, the `Discovered Topology` edges it produced and the collector log lines.
- **The real collection** runs on `collectInterval` (3600 seconds by default). No documented API forces it, so a new or changed source, or a changed ERI, can take up to an hour to show on the map. Lower `collectInterval` while developing and raise it again.
- ERIs set by Active Discovery or an addERI_* PropertySource appear only after that discovery or PropertySource run; check the instance or resource properties first (`list_resource_instances`, `list_resource_properties`), then the map.
- A resource's drawn map cannot be read back through this server (APIv3 has no endpoint for it); check the map in the LogicMonitor portal.
