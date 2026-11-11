---
sidebar_position: 2
description: "Follow a build through temporary files, ordered stages and plugins, validation and pack export."
---
# How builds run

A build runs an ordered pipeline over temporary files on disk.

## Run a profile

<PackageCommands
  npm="npx bc-builder build config.json development"
  yarn="yarn bc-builder build config.json development"
  pnpm="pnpm exec bc-builder build config.json development"
/>

Builder reads `config.json` and selects the named profile. The profile supplies stage settings, plugin steps and each pack's export destination. Omitting the profile name selects `default`.

## Temporary workspace

Every build creates a fresh `bedrock-core-build-<id>` directory in the operating system's temporary directory, normally `%TEMP%` on Windows. Selected [staging inputs](./configuration.md#staging-inputs) are copied into its `project` folder, preserving source paths:

```text
bedrock-core-build-<id>/
  project/
    config.json
    packs/
      BP/
      RP/
  generated/
```

Pack names and paths come from `config.json`; `packs/BP` and `packs/RP` are examples. Shared imports and explicit staging inputs retain their project-relative locations. Unrelated directories, export destinations, `.git`, `node_modules` and `.bedrock-core` are excluded from the copy. Installed project dependencies remain available to build tools.

Stages and module plugins edit the copied files. `context.stagedRoot` points to `project`, `context.packs` contains the copied pack directories, and `context.generatedDir` points to `generated` for intermediate files. Ordinary build edits leave authored pack files intact.

## Pipeline order

1. **Prepare** copies selected project inputs into the workspace, then runs steps placed after `prepare`.
2. **Transform** runs the selected built-in stages in order: manifest, generator, guides, i18n, UI compiler and bundler. Plugin steps run at their configured before or after boundaries. Each operation finishes before the next starts, so later operations see earlier file edits.
3. **Validate** checks registered artifacts, manifests and pack JSON after the last modifying step, including steps placed before `export`.
4. **Export** publishes each staged pack to the destination configured for its ID. Intermediate files outside pack directories are not exported.
5. **Clean up** removes the temporary workspace when the build finishes or fails. A failed transformation or validation leaves previous exports intact.

Automatic stage detection reads the current staged files after that stage's before hooks. A plugin can therefore generate an input that a later stage discovers. [Stages](./stages.md) describes each transformation.

## Pack publication

Builder locks each pack and API-package destination before preparing the build. Locks live under `bedrock-core-export-locks` in the operating system's temporary directory, keyed by the absolute destination path. Each lock records the owning process ID and destination. Builds targeting the same directory cannot publish concurrently.

Publication prepares snapshots of all new and existing outputs before changing any destination. It updates changed files in place, leaves identical files untouched and removes stale files. Existing pack root directories remain in place. Locks, candidate snapshots and rollback copies stay outside the exported pack folders.

If publication fails or is canceled, Builder restores the previous output contents. If restoration also fails, the error identifies a retained temporary directory containing recovery snapshots. Normal completion removes the snapshots and releases the locks.

Files and packs update sequentially, so a running reader can observe an intermediate state. Reload or restart the consuming application after a successful build when it needs to read the complete new output.

## Plugin file access

| Definition | Execution | Files to edit |
| --- | --- | --- |
| `module` | Builder calls the exported `run(context, settings)` function in its process | Staged paths from `context.packs` or `context.pack.path` |
| `script` | Builder starts a Node process with a temporary working directory | Relative `BP`, `RP` and `data` folders |

A script's working directory is inside the build workspace. Before an invocation, builder copies the selected staged packs into its `BP` and `RP` folders. After a successful invocation, those folders replace the corresponding staged packs, including file additions, modifications and deletions. Later stages, scripts and module plugins see the result.

Scripts use `folders` to map one selected pack set into this conventional view. Steps using the same data source share its temporary working copy; distinct data sources stay separate. Opted-in persistent data is published with the successful pack output. [Node scripts](./node-scripts.md) describes mapping and arguments.

## Rebuilds

Each watch rebuild creates a fresh workspace. Verified compiler outputs can be restored from the project's `.bedrock-core/cache` into staging; participating plugin steps still execute. Generated editor declarations and cache records persist under `.bedrock-core`, independently of the temporary workspace.

## Next steps

- [Configuration](./configuration.md) — profiles, pack IDs and export destinations
- [Plugins](./plugins.md) — module and script definitions
- [Stages](./stages.md) — transformations and input detection
