# Contributing

Use Corepack and the package manager version declared in `package.json`.

## Schema sources

Website builds read schema files from adjacent `builder`, `ui` and `bds-runner`
checkouts. Set `BEDROCK_SCHEMA_SOURCE_ROOT` to a different parent directory when
those repositories are stored elsewhere. The deployment workflow checks them out
under `.schema-sources/` and sets this variable.

`yarn schemas:build` writes beta schemas under `static/schemas/` and adds stable
snapshots from published npm package archives. It verifies archive integrity and
package identities. Stable snapshots start at `1.0.0`; `0.x` and prerelease versions
use beta URLs. Existing stable files cannot be overwritten with different bytes.
The schema index records a SHA-256 digest for every file. Schema generation needs
access to the public npm registry. The source checkouts need no dependency
installation for this step.

## Checks

Run `yarn test:schemas`, `yarn typecheck`, `yarn build` and `yarn schemas:check`.
The schema tests use the system `tar` command to create package fixtures. Run `yarn schemas:build`
before `yarn start` when previewing schema URLs locally.

`yarn schemas:check` verifies the built catalog, file digests and relative schema
references. The deployment workflow runs the same check against the public site
and requires its index to match the built artifact. To check a deployed site
directly, run `node scripts/check-schema-site.mjs https://bedrock-core.drav.dev/`.

Follow [STYLE.md](STYLE.md) for documentation pages.
