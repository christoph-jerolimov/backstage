# Allow plugins to add their own connection types

> Template: 💡 Suggest a change (`.github/ISSUE_TEMPLATE/03_suggestion.yaml`)
> Labels: `type:suggestion`, `needs:triage`

## 🔎 Search Terms

```
connections, connection type, createConnectionType, connectionsServiceRef, declareConnection, BEP-14, extension point, custom connection
```

## 🗃️ Project Area

Core Framework

## 🔖 Need

Connections ([BEP-14](https://github.com/backstage/backstage/tree/master/beps/0014-connection-service)) give plugins one shared way to configure and look up external systems. However, only types built into `@backstage/connections` can be used:

- `createConnectionType` and the type registry are internal. The docs say: "Adopter-defined connection type registration is not exposed as a public API."
- BEP-14 lists this as a non-goal: "Connection types are not extensible by ecosystem plugins." It allows adopters to register types at app level, but no public API exists for that either.

As a result, every provider has to go into core. Recent PRs added more than 15 types this way: Grafana, Argo CD, Jira, Jenkins, Datadog, Snyk, SonarQube and PagerDuty, with eight more open in #37149. Meanwhile, plugins outside this repository can't use connections at all, for example these community plugins:

- `jfrog-artifactory`: reaches the service through `proxy.endpoints` and picks an instance with the `jfrog-artifactory/target-proxy` annotation.
- `servicenow`: has its own config with `servicenow.instanceUrl` and `servicenow.basicAuth`.
- `acr` and `nexus-repository-manager`.

Each of these keeps its own config shape, credential handling and support for multiple instances.

Plugin authors could ship and evolve a connection type with their plugin, without waiting for a core release. Adopters would get one consistent `connections` config for all external systems.

**Hard requirement:** a type added by a plugin must never cause core or other plugins to fail. Today, the whole `connections` config is validated against the built-in types at startup, and any invalid entry throws.

## 📝 Proposal

### 1. Registration API

Plugins and modules register types, for example `connectionTypesExtensionPoint.addType(...)`. The same pattern is used by other registries; see the reference list below.

Backend extension points are owned by plugins, and a module can extend only one plugin. Connections is a core service, so it can't offer a classic extension point. Alternatives:

- **a. Registration hook.** Add a helper like `declareConnectionType(reg, type)`, used during `register`. It works like `declareConnection`, whose declarations are already collected before any plugin initializes.
- **b. A plugin that owns the types.** Add a `connections` backend plugin that offers `connectionTypesExtensionPoint`. Provider modules (e.g. `connections-backend-module-artifactory`) add types to it. This fits the existing architecture, but adopters have to install an extra plugin.
- **c. Plugin-scoped registry service.** Add a service like `connectionTypesRegistryServiceRef.register(...)`, similar to `ActionsRegistryService.register`. However, types would only be known after `init`, which is too late for startup validation.

### 2. Typed handle

The registration returns, or is itself, a typed handle. The plugin passes the same handle to `find()`, so the query, authentication methods and result are typed without changing core types.

```ts
// @backstage-community/plugin-jfrog-artifactory-node
export const artifactoryConnectionType = createConnectionType({
  type: 'artifactory', // final key: see section 3
  title: 'JFrog Artifactory',
  ...withBaseUrl(z.object({})),
  authMethods: [
    { method: 'token', title: 'Token', configSchema: z.object({ token: z.string() }) },
  ],
});

// In the plugin or module
declareConnectionType(reg, artifactoryConnectionType); // or addType(...)
const conn = await connections.find({
  type: artifactoryConnectionType,
  query: { url },
  authMethods: ['token'],
});
```

Alternatives for typing:

- **a.** Make `createConnectionType` public and pass the definition object as the handle.
- **b.** Have `addType` return a separate handle (a "ref").
- **c.** Use TypeScript module augmentation of a registry interface. This is global and can collide, so it's less preferred.

### 3. Type key naming

To avoid clashes with core types and between plugins:

- **a.** Prefix the key with the plugin ID.
- **b.** Use a `plugin:<pluginId>` namespace.
- **c.** Use plain keys and treat a duplicate as a startup error that only the registering plugin gets.

### 4. Validation and failure isolation

- Validate config against the type's Zod schema **at startup**, not only when `find()` is called.
- An invalid entry for a plugin's type fails **only the registering plugin**. That plugin then follows the existing `onPluginBootFailure` handling, and core and other plugins keep working.
- A config entry whose type nobody registered (for example, the plugin isn't installed) logs a warning and is ignored. It doesn't fail the backend.
- Publish the type's JSON schema so config tooling can show plugin types next to built-in ones.

## Reference: existing registration APIs

| Package | Extension point (id) | API |
| --- | --- | --- |
| `@backstage/backend-plugin-api/alpha` | `actionsRegistryServiceRef` (service) | `register(options)` with Zod `schema.input`, `schema.output` and `schema.secrets` |
| `@backstage/plugin-scaffolder-node` | `scaffolderActionsExtensionPoint` (`scaffolder.actions`) | `addActions(...actions)` |
| `@backstage/plugin-auth-node` | `authProvidersExtensionPoint` (`auth.providers`) | `registerProvider(options)` |
| `@backstage/plugin-catalog-node` | `catalogProcessingExtensionPoint` (`catalog.processing`) | `addProcessor`, `addEntityProvider`, `addPlaceholderResolver(key, resolver)`, `setOnProcessingErrorHandler` |
| | `catalogModelExtensionPoint` (`catalog.model`) | `setFieldValidators`, `setEntityDataParser`, `addModelSource` |
| | `catalogLocationsExtensionPoint` (`catalog.locations`) | `setAllowedLocationTypes` |
| | `catalogAnalysisExtensionPoint` (`catalog.analysis`) | `setLocationAnalyzer`, `addScmLocationAnalyzer` |
| `@backstage/plugin-events-node` | `eventsExtensionPoint` (`events`) | `setEventBroker`, `addPublishers`, `addSubscribers`, `addHttpPostIngress`, `addHttpPostBodyParser` |
| `@backstage/plugin-permission-node` | `policyExtensionPoint` (`permission.policy`) | `setPolicy(policy)` |
| `@backstage/plugin-search-backend-node/alpha` | `searchIndexRegistryExtensionPoint` (`search.index.registry`) | `addCollator`, `addDecorator` |
| | `searchEngineRegistryExtensionPoint` (`search.engine.registry`) | `setSearchEngine` |
| `@backstage/plugin-kubernetes-node` | `kubernetes.*` (6 extension points) | `addObjectsProvider`, `addClusterSupplier`, `addAuthStrategy(key, strategy)`, `addFetcher`, `addServiceLocator`, `addRouter` |
| `@backstage/plugin-techdocs-node` | `techdocs.*` (4 extension points) | `setBuildStrategy`, `setBuildLogTransport`, `setTechdocsGenerator`, `registerGenerator(key, g)`, `registerPreparer(protocol, p)`, `registerPublisher(type, p)`, `registerPublisherSettings` |
| `@backstage/plugin-notifications-node` | `notificationsProcessingExtensionPoint` (`notifications.processing`) | `addProcessor`, `setNotificationRecipientResolver` |
| `@backstage/plugin-proxy-node/alpha` | `proxyEndpointsExtensionPoint` (`proxy.endpoints`) | `addProxyEndpoints(endpoints)` |
| `@backstage/plugin-app-node` | `staticFallbackHandlerExtensionPoint`, `configSchemaExtensionPoint` | `setStaticFallbackHandler`, `setConfigSchema` |

Two patterns stand out:

- `add*` and `register*` add to a collection, while `set*` replaces a single value.
- None of these APIs returns a value, so a typed handle would be a new pattern.

`addAuthStrategy(key, ...)` and `registerPublisher(type, ...)` are the closest models, because they register an implementation under a key that config refers to.

## 🔄 Alternatives

- **Keep every type in core** (current BEP-14 approach). This gives one canonical set and predictable evolution. However, core becomes the bottleneck for every provider, and core maintainers have to review provider-specific details. #37149 and #37260 already show such discussions about hosts, subdomains and API paths.
- **Register types at app level only**, as BEP-14 describes. Adopters register types when overriding the service. This avoids conflicts, but plugin authors still can't ship a type with their plugin.
- **Keep provider-specific config** such as `proxy.endpoints` or `servicenow.*`. This is the status quo, with no shared configuration, scoping or tooling.

## 🔗 Related issues and PRs

- **Design:**
  - #33921 (merged): BEP-0014 Connection Service. Its non-goal "not extensible by ecosystem plugins" is what this issue revisits.
  - #34026 (merged): implementing BEP-0014.
- **Experimental public API:**
  - #36050 (merged): expose experimental backend service wiring.
  - #35612 (merged): clean up public API surface.
  - #35238 (closed): export `declareConnection` from `@backstage/connections`.
- **Connection lookup:**
  - #37310 (open issue): match content and API URLs on different hosts.
  - #37309 (open draft): adds `match()` to connection types. A maintainer noted that making it required "breaks anyone who implements it by hand".
  - #37260 (open): base URL identity for lookup.
  - #37258 (closed): lookup identity guidance.
  - #35029 (merged): adds `lookupStrategy`.
- **Types added to core:**
  - #37018 (merged): seven types, combining #36608–#36614.
  - #37149 (open): eight more types.
  - #36607 (merged): Grafana.
  - #35059 (merged): AWS.
  - #35338 (closed): Vault.
  - #36628 (merged): shared base URL schema.
- **Adoption in plugins:**
  - #34718 (merged): GitHub credentials.
  - #34719, #34720 and #34936 (closed): catalog GitHub, catalog GitLab and AWS.

## ❓ Open questions

- **BEP-14 non-goal:** are the maintainers open to revisiting "not extensible by ecosystem plugins"? Or should this start with the app-level registration that BEP-14 already allows?
- **Lookup:** do plugin types also need their own lookup strategies, or are `host` and the `match()` from #37309 enough?
- **Duplicates:** what happens when two plugins register the same type? For example, two Artifactory plugins.

## Are you willing to submit a PR?

<!-- TODO: pick one option from the template -->
