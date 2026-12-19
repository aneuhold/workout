# Diff sync plan

## Goal

The client keeps the full workout history locally and, after the first sync, only pulls documents that changed since its last sync. Today `WorkoutAPIService.getInitialData()` requests `all: true` for every document type on every app open, and each document map service replaces its whole map with `setMap`.

## Development setup

- `ts-libs` work happens in the worktree at `/Users/aneuhold/Development/GithubRepos/ts-libs-wt-DiffSyncUpdates`. It is already running `pnpm watch` when work starts, so each change is published to the local registry automatically.
- Each consumer only needs to subscribe once (see `ts-libs/docs/dev-tooling.md`):
  - Workout app: `pnpm sub` (subscribes to `core-ts-api-lib` and `core-ts-db-lib`).
  - `gcloud-backend`: `pnpm sub` (subscribes to `core-ts-api-lib`, `core-ts-db-lib`, `be-ts-db-lib` and `be-ts-lib`).

## Decisions

- **Deletions are soft deletes.** Deleting a workout document sets `deletedDate` and bumps `lastUpdatedDate` instead of removing it. A diff therefore returns deleted documents the same way it returns updated ones, and the client removes any document that has `deletedDate`.
- **MongoDB enforces retention.** A TTL index on `deletedDate` removes soft-deleted documents 90 days after deletion. Documents without `deletedDate` are never expired by it ([TTL indexes](https://www.mongodb.com/docs/manual/core/index-ttl/)). A client whose last sync is older than the retention window does a full sync.
- **Account deletion stays a hard delete**, including any soft-deleted documents the user already has, so the privacy policy does not change.
- **One `syncDate` per response, stored per document type.** Every response carries a required `syncDate` from the server's clock: the point up to which the documents in that response are current. Each document type has its own `updatedAfter` option. On the client, each document map stores the `syncDate` of the last response whose documents of that type it applied, and sends it back as that type's `updatedAfter` on the next sync, so device clocks never matter. Types that are always fetched in full (CTOs, `userConfig`) store none. A map's stored `syncDate` changes only when that type's own documents are applied, so a get for any subset of types, full or diff, never affects another type.
- **Migrations that change workout documents set `lastUpdatedDate`**, so the changes arrive in each client's next diff.
- **CTOs and `userConfig` are still fetched in full** on every initial data fetch.

## Steps

### 1. `core-ts-db-lib`: `deletedDate` field

`src/documents/BaseDocument.ts`:

- Rename `BaseDocumentWithUpdatedAndCreatedDatesSchema` to `BaseDocumentWithAuditDatesSchema`, and its type `BaseDocumentWithUpdatedAndCreatedDates` to `BaseDocumentWithAuditDates`. Update every reference: the workout document schemas and `src/browser.ts` in `core-ts-db-lib`, plus `DocumentCleaner.ts`, `WorkoutBaseRepository.ts` and `WorkoutBaseWithUserIdRepository.ts` in `be-ts-db-lib`. Neither the workout app nor `gcloud-backend` references these names.
- Add an optional `deletedDate` (`z.date().nullish()`) to `BaseDocumentWithAuditDatesSchema`. Every workout document uses this schema and nothing else does. In its JSDoc, say that it marks a soft-deleted document and that the database removes the document 90 days later.

### 2. `core-ts-api-lib`: request and response shape

`src/types/project/workout/ProjectWorkout.ts`:

- Add `updatedAfter?: Date` to `GetOptionsBase`. When set, the server returns only documents whose `lastUpdatedDate` is later than it, soft-deleted ones included.
- Export `GetOptionsBase`, because the client's document map service takes it as a parameter (step 6).
- Add a required `syncDate: Date` to `ProjectWorkoutPrimaryOutput`.

### 3. `be-ts-db-lib`: soft delete in the repositories

`BaseRepository.ts`:

- Move the collection removal in `delete` and `deleteList` into one protected method. By default it hard-deletes with `deleteMany`, and both methods call it after running subscribers as they do today. Subclasses can then change how documents are removed without reimplementing subscriber handling.
- Widen the `defaultFilter` type from `Partial<TBaseType>` to `Filter<TBaseType>`, so it can hold a query operator.

`workout/WorkoutBaseRepository.ts`:

- Override the new protected removal method to soft delete: one `updateMany` that sets `deletedDate` and `lastUpdatedDate` to now. Cascades still run, because subscribers fire exactly as before.
- Add `deletedDate: { $exists: false }` to the default filter. This covers `get`, `getAll`, `getList`, `getListWithFilter` and `WorkoutUserConfigRepository.getForUser`.
- Add `getListWithFilterIncludingDeleted(filter)`, which applies only the `docType` part of the default filter. The diff query in step 4 uses it.
- Make `insertManyIfAbsent` match on `_id` and `docType` only, ignoring `deletedDate`. A retried insert for a document that was soft-deleted in the meantime then does nothing, instead of failing with a duplicate key error.
- In `insertNew`, `insertMany` and `insertManyIfAbsent`, set `lastUpdatedDate` to the server's time, as `update` and `updateMany` already do. Inserts currently keep the client's timestamp, which would let a device with a slow clock create documents that fall before another device's `syncDate`.

`workout/WorkoutBaseWithUserIdRepository.ts`:

- `deleteAllForUsers` (the account-deletion path, called by every workout repository's user listener) becomes a hard `deleteMany` on `{ docType, userId: { $in: userIds } }`. This removes soft-deleted documents too. It no longer goes through `deleteList`, because each workout repository already listens for user deletion itself, so the cascade adds nothing. Keep the `meta` bookkeeping it does today.

Queries that skip the default filter need the `deletedDate: { $exists: false }` condition added:

- `WorkoutExerciseRepository`: the `$match` and `$lookup` stages in all three CTO pipelines.
- `WorkoutMuscleGroupRepository`: the volume CTO pipeline.
- The raw `.find()` calls in the cascade helpers of `WorkoutMicrocycleRepository`, `WorkoutSessionRepository`, `WorkoutSessionExerciseRepository`, `WorkoutSetRepository` and `WorkoutExerciseCalibrationRepository`. Without it, a cascade would soft-delete existing tombstones again and push their expiry back.

`services/Migration.service.ts`: add a line to the class JSDoc that any migration changing workout documents must set `lastUpdatedDate` to now.

Tests, in the existing repository specs:

- Delete and deleteList soft-delete, and cascades soft-delete the children.
- Soft-deleted documents are missing from the normal getters and from both CTO builders, and present in `getListWithFilterIncludingDeleted`.
- `deleteAllForUser` hard-deletes live and soft-deleted documents.
- Inserts set `lastUpdatedDate` on the server.
- `insertManyIfAbsent` does nothing for an ID that was soft-deleted.

### 4. `gcloud-backend`: diff retrieval

This step assumes [retire-unused-get-filters-plan.md](retire-unused-get-filters-plan.md) is done first. That plan collapses the nine document branches into one shared helper.

`src/routes/project/workout/WorkoutRetrieval.service.ts`:

- In the shared helper, when `updatedAfter` is set, query `{ userId, lastUpdatedDate: { $gt: updatedAfter } }` with `getListWithFilterIncludingDeleted`. Otherwise keep the normal getter, which excludes soft-deleted documents.
`src/routes/project/workout/Workout.service.ts`:

- In `handleWorkoutOperations`, capture the time after the writes and just before `handleGet`, subtract a fixed overlap of about one minute, and return it as `syncDate` on every response. A write's `lastUpdatedDate` is set slightly before the write commits, so a concurrent request could commit a document stamped before the read. The overlap makes the next diff pick it up. The client merges the response by upserting, so receiving a document twice is harmless.
- Now that `syncDate` is required, `WorkoutCreationService`, `WorkoutUpdateService` and `WorkoutRetrievalService` can no longer type their partial results as `ProjectWorkoutPrimaryOutput`. Have them return it without `syncDate` (`Omit<ProjectWorkoutPrimaryOutput, 'syncDate'>`), and let `handleWorkoutOperations` add it.

Tests in `WorkoutRetrievalService.spec.ts`:

- `updatedAfter` returns only changed documents, soft-deleted ones included.
- Without `updatedAfter`, soft-deleted documents are excluded.
Tests in `Workout.service` (or the controller spec, wherever responses are covered today): every response, including write-only ones, has a `syncDate`.

### 5. Atlas (manual)

On the `workout` collection:

- A TTL index on `{ deletedDate: 1 }` with `expireAfterSeconds: 7776000` (90 days).
- Check the existing indexes for one that serves `{ userId, docType, lastUpdatedDate }`, and add a compound index if none does.

### 6. Workout app

`src/util/LocalData/LocalData.ts` and `storagePrefix.ts`:

- `setDocumentMap` / `getDocumentMap` store and return a map together with its optional `syncDate` as one value. The CTO maps, which use the same methods, store none. Because the map and the date it is synced to go in the same write, they can never disagree, even if the app is killed partway through persisting.
- Bump `STORAGE_PREFIX`, since the stored format changes. `#cleanupOldVersions` already removes the old entries, and each client does one full sync after updating.

`src/services/DocumentMapStoreService/` (`DocumentMapStore.service.svelte.ts`, `AbstractDocumentMapStore.service.ts`, `types.ts`):

- In `DocumentMapStoreConfig`, replace `persistToLocalData` and `loadFromLocalData` with one `localDataKey` (the `LocalData.storedKeyNames` entry), and let the base class make the `LocalData` calls. Each of the nine services currently passes the same key in two closures that are otherwise identical.
- Keep a private `#syncDate` next to `#mapState`: the `syncDate` of the last response whose documents of this type were applied. `hydrate()` loads both from the same stored value, and every map write persists both.
- Add a public method named in the queue's "get output" terms (e.g. `applyGetOutput(docs, getOptions, syncDate)`). If `getOptions?.all` is not set, it does nothing. With `updatedAfter`, it upserts documents without `deletedDate` and removes those with it. Without `updatedAfter`, it replaces the map as `setMap` does today. Either way it stores the response's `syncDate` and persists.
- In each of the nine map services, replace the `handleApiOutput` body with one call, e.g. `this.applyGetOutput(output.sets, input.get?.sets, output.syncDate)`. `ExerciseMap` and `MuscleGroupMap` keep their CTO lines.
- Add two abstract methods to `AbstractDocumentMapStoreService`, next to `hydrate`, `persistDocumentMap` and `handleApiOutput`:
  - `getInitialDataGetOptions()`: this service's part of the initial data get. `DocumentMapStoreService` returns `{ [key]: { all: true, updatedAfter } }`, where `updatedAfter` is its `#syncDate` only when that is younger than the retention window. The window is a static constant set a little under 90 days, with a comment saying it must stay below the Atlas TTL. `ExerciseMap` and `MuscleGroupMap` add their CTO get, and `UserConfigService` returns `{ userConfig: true }`.
  - `reset()`: forgets this service's cached state for the current user, the in-memory map and `#syncDate` included. Today, logging out clears the stored maps but leaves the previous user's documents in memory until the next full response replaces them. With diff sync, a leftover `#syncDate` would make the next user's first sync a diff against the previous user's data.

`src/services/WorkoutAPIService/WorkoutAPI.service.ts`:

- `getInitialData` builds its get by merging `getInitialDataGetOptions()` from `#apiOutputHandlers`, replacing the hard-coded list. A document type whose cache was missing has no `syncDate`, so that type alone does a full sync. `workoutDataReady` therefore needs no involvement.
- Fix how the get output handler recognizes the initial data response. Today it treats any get containing `input.get?.mesocycles?.all` as the initial data get, then sets `workoutDataReady` and the `HydrationNetworkComplete` perf mark. A fetch of only mesocycles would mark all data ready. Instead, `getInitialData` keeps the keys of the get it built. The handler marks data ready only when the applied input's get contains every one of those keys. The queue merges gets key by key, so a merged get that includes the initial data get still contains all of them.
- `reset()` also calls `reset()` on each handler and clears the stored initial data keys.

`src/services/MockBackendService/MockAPIBackend.ts` and specs: every place that builds a `ProjectWorkoutPrimaryOutput` (`createWorkoutApiSuccessResponse`, `createWorkoutApiFailureResponse` and test fixtures) must now include `syncDate`.
- The `syncDate`s live only in the map services, so this service holds no sync state.
- Merging gets in `WorkoutAPIQueueService` needs no change. A type only gets a `syncDate` when its full output is applied, and that also removes the full get from the pending get. A diff get for a type therefore can never replace a pending full get for it.

Tests:

- `DocumentMapStore.service.spec.svelte.ts`:
  - `applyGetOutput` replaces the map on a full get, upserts on a diff, removes soft-deleted documents, and stores the `syncDate`.
  - `getInitialDataGetOptions` sends `updatedAfter` only for a `syncDate` inside the window.
  - `reset` clears the map and `syncDate`.
- `LocalData.spec.ts`: a map and its `syncDate` round-trip together.
- `WorkoutAPIService`: a get output covering only some of the initial data keys (for example, only `mesocycles`) does not set `workoutDataReady`, and one covering all of them does.

## Release order

1. Publish the `ts-libs` packages.
2. Deploy `gcloud-backend`, then create the Atlas indexes.
3. Release the app.

Older app versions keep working against the new backend: they never send `updatedAfter`, so they get full lists without soft-deleted documents. The new app is released after the backend, so every response it receives has a `syncDate`.

## Validation

- `ts-libs`: `pnpm check`, `pnpm test`, `pnpm lint` in each changed package.
- `gcloud-backend`: its check, test and lint scripts.
- Workout app: `pnpm lint --fix`, `pnpm check`, `pnpm test`.

## Open questions

- **Naming:** `syncDate`, `getListWithFilterIncludingDeleted`, `applyGetOutput`, `getInitialDataGetOptions`, `localDataKey` and the handler `reset()` are new names. Change them if anything reads better against the existing code.

## Follow-up

`docs/planned-improvements/analytics-page.md` ("Data and computation") still says the client will stop loading all history and describes chart CTOs. Update it if analytics moves to computing charts on the client.
