import { isRouteErrorResponse, Link, useRouteError } from 'react-router-dom';
import { Button } from '@/components/Button';
import { buildInfo } from '@/lib/buildInfo';
import { strings } from '@/lib/strings';

/**
 * Replaces React Router's developer error screen: an unknown address (404) or an
 * unexpected render error, always with a way back and a reminder that data is safe.
 */
export function ErrorPage() {
  const error = useRouteError();
  const notFound = isRouteErrorResponse(error) && error.status === 404;

  if (!notFound) console.error(error);

  return (
    <main className="flex min-h-dvh flex-col justify-center gap-4 p-6 pt-[calc(1.5rem+env(safe-area-inset-top))]">
      <h1 className="text-2xl font-bold text-slate-100">
        {notFound ? strings.errors.notFoundTitle : strings.errors.unexpectedTitle}
      </h1>
      <p className="text-slate-300">
        {notFound ? strings.errors.notFoundHint : strings.errors.unexpectedHint}
      </p>
      <Link
        to="/"
        className="inline-flex min-h-14 w-full items-center justify-center rounded-xl bg-emerald-500 px-4 text-lg font-semibold text-slate-950 hover:bg-emerald-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
      >
        {strings.errors.goHome}
      </Link>
      {!notFound && (
        <Button
          variant="secondary"
          block
          onClick={() => {
            window.location.reload();
          }}
        >
          {strings.errors.reload}
        </Button>
      )}
      <p className="text-sm text-slate-500 tabular-nums">{strings.settings.version(buildInfo)}</p>
    </main>
  );
}
