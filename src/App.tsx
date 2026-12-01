import { useExerciseCount } from './features/exercises/useExerciseCount';
import { strings } from './lib/strings';

function App() {
  const exerciseCount = useExerciseCount();

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-3 bg-slate-950 p-6 text-center text-slate-100">
      <h1 className="text-4xl font-bold tracking-tight">{strings.appName}</h1>
      <p className="max-w-xs text-lg text-slate-400">{strings.tagline}</p>
      <p className="text-sm text-emerald-400" role="status">
        {exerciseCount === undefined ? strings.catalogLoading : strings.catalogCount(exerciseCount)}
      </p>
    </main>
  );
}

export default App;
