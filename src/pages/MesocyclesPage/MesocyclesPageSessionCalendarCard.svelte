<!--
  @component

  Card displaying a monthly session calendar showing all workout sessions
  across mesocycles and free-form workouts.
-->
<script lang="ts">
  import SessionCalendar from '#components/WorkoutCalendar/SessionCalendar/WorkoutSessionCalendar.svelte';
  import exerciseMapService from '#services/documentMapServices/ExerciseMapService/ExerciseMap.service.svelte.ts';
  import sessionExerciseMapService from '#services/documentMapServices/SessionExerciseMapService/SessionExerciseMap.service.svelte.ts';
  import sessionMapService from '#services/documentMapServices/SessionMapService/SessionMap.service.svelte.ts';
  import setMapService from '#services/documentMapServices/SetMapService/SetMap.service.svelte.ts';
  import Card from '#ui/Card/Card.svelte';
  import CardContent from '#ui/Card/CardContent.svelte';
  import CardHeader from '#ui/Card/CardHeader.svelte';
  import CardTitle from '#ui/Card/CardTitle.svelte';
</script>

<Card>
  <CardHeader>
    <CardTitle>Session Calendar</CardTitle>
  </CardHeader>
  <CardContent>
    <SessionCalendar
      sessions={sessionMapService.allDocs}
      sessionExercises={sessionExerciseMapService.allDocs}
      sets={setMapService.allDocs}
      exercises={exerciseMapService.allDocs}
    />
  </CardContent>
</Card>
