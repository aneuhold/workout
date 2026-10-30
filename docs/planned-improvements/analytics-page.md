# Analytics Page + Analytics in General

## Goal

Analytics show information the user can't get anywhere else in the app. Looking good is part of it, but every chart has to be useful. Not fluff.

## Access

Supporter only (`WorkoutEntitlement.Supporter`), including the plan explanations shown during a session.

## "Why this target" / plan explanations

- For any planned set, the user can see the full chain of reasoning behind its planned weight, reps, and set count.
- An explanation has two parts:
  - the volume decision: set count per muscle group per microcycle
  - the load decision: weight and reps per exercise
- The planner (`WorkoutMesocycleService.generateOrUpdateMesocycle`, `WorkoutVolumePlanningService`) produces the explanation during generation. No separate service rebuilds it afterwards, so it always matches the algorithm.
- The explanation is saved every time the plan is generated, and the latest one replaces the previous one. What the user sees always matches the values they were given, even if the algorithm code changes partway through a microcycle.
  - This will be done via a common interface for portions of the calculation, where each must return the value, and the steps that it took to get there so they can be accumulated as it goes.
- Shown in the mesocycle plan view, and during a session behind a popup button.
- Must be able to include the per-muscle-group MRV adjustment, which comes after this work. That may not be relevant, but feels worth pointing out.

## Data and computation

- Domain logic lives in `core-ts-db-lib`. Heavy aggregation goes in `be-ts-db-lib`, which can query Mongo directly.
- The client will stop loading all history on every app open (about 1 MB today for the main account). Chart data must not depend on the client holding full history.
- The payload the charts require will come back from the same endpoint that is already being used for retrieving other data. It will work similar to the existing CTOs. They will just be CTOs for specific charts, possibly with extra GET parameters that specify a time range or something similar. Just depends on the chart.

## Page layout

- The page is a scrollable list of charts.
- Each chart in the list shows a small preview: less detail, but the general shape over a time axis where one makes sense.
- A chart can have sub-charts.
- "Favorited" (actual term TBD) charts appear at the top of the page in full. The rest of the list follows below them.
- Each chart decides its own time range if applicable, filters, etc.
- With zero data points, a chart says there isn't enough data yet. With one or more, it shows the chart.

### Initial charts

1. Average sets per muscle group per microcycle over time, across mesocycles. Shows whether the user's overall volume is going up.
2. Exercises that haven't deviated from the plan for more than 2 mesocycles, which may mean the load is too low. The exact heuristic is still to be decided.
3. Exercise recovery rate: recovery sessions as a fraction of all sessions for that exercise.

### Future charts

- Relationship between poor fatigue scores and proximity to specific exercises, which would suggest an exercise is more taxing than expected. What "proximity" and "poor fatigue" mean needs exploring on real data first.
