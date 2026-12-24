import { useCallback, useRef, useState } from 'react';
import { BottomSheet } from '@/components/BottomSheet';
import { Button } from '@/components/Button';
import { guard } from '@/components/guard';
import { PageHeader } from '@/components/PageHeader';
import { Segmented } from '@/components/Segmented';
import { useToastStore } from '@/components/toastStore';
import { db } from '@/db';
import {
  createBackup,
  exportSetsCsv,
  importBackup,
  parseBackup,
  serializeBackup,
  type BackupSummary,
} from '@/db/backup/backup';
import type { Backup } from '@/db/backup/schema';
import { datedFilename, downloadText } from '@/features/settings/download';
import { usePreferencesStore } from '@/features/settings/preferencesStore';
import { useDemoData } from '@/features/settings/useDemoData';
import { useStorageStatus } from '@/features/settings/useStorageStatus';
import { RestSelect } from '@/features/workout/RestSelect';
import { buildInfo } from '@/lib/buildInfo';
import { formatBytes } from '@/lib/bytes';
import { CSV_FORMATS } from '@/lib/csv';
import { strings } from '@/lib/strings';
import { WEIGHT_UNITS } from '@/lib/units';

const REPOSITORY_URL = 'https://github.com/alexandrusolovei8/my-gym';

interface PendingImport {
  backup: Backup;
  summary: BackupSummary;
}

export function SettingsPage() {
  const showToast = useToastStore((state) => state.show);
  const storage = useStorageStatus();
  const demo = useDemoData();
  const weightUnit = usePreferencesStore((state) => state.weightUnit);
  const setWeightUnit = usePreferencesStore((state) => state.setWeightUnit);
  const restSeconds = usePreferencesStore((state) => state.restSeconds);
  const setRestSeconds = usePreferencesStore((state) => state.setRestSeconds);
  const csvFormat = usePreferencesStore((state) => state.csvFormat);
  const setCsvFormat = usePreferencesStore((state) => state.setCsvFormat);
  const fileInput = useRef<HTMLInputElement>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [pending, setPending] = useState<PendingImport | null>(null);
  const closeImport = useCallback(() => {
    setPending(null);
  }, []);

  const exportJson = async () => {
    const text = serializeBackup(await createBackup(db));
    downloadText(datedFilename('gymlog-copia', 'json'), text, 'application/json');
    showToast({ message: strings.settings.exported });
  };

  const exportCsv = async () => {
    downloadText(
      datedFilename('gymlog-series', 'csv'),
      await exportSetsCsv(db, weightUnit, csvFormat),
      'text/csv',
    );
    showToast({ message: strings.settings.exported });
  };

  const readFile = async (file: File) => {
    setImportError(null);
    const result = parseBackup(await file.text());
    if (result.ok) setPending({ backup: result.backup, summary: result.summary });
    else setImportError(result.error);
  };

  const confirmImport = async () => {
    if (!pending) return;
    setPending(null);
    let result;
    try {
      result = await importBackup(db, pending.backup);
    } catch (error) {
      console.error(error);
      // The import is one transaction: nothing was written.
      setImportError(strings.errors.importFailed);
      showToast({ message: strings.errors.importFailed, tone: 'error' });
      return;
    }
    const totals = Object.values(result).reduce(
      (sum, counts) => ({ added: sum.added + counts.added, updated: sum.updated + counts.updated }),
      { added: 0, updated: 0 },
    );
    showToast({ message: strings.settings.importDone(totals.added, totals.updated) });
  };

  const storageText = {
    granted: strings.settings.storageGranted,
    denied: strings.settings.storageDenied,
    unsupported: strings.settings.storageUnsupported,
  };

  return (
    <div className="mx-auto min-h-dvh max-w-md pb-28">
      <PageHeader title={strings.settings.title} backTo="/" />
      <main className="flex flex-col gap-6 p-3">
        <section aria-labelledby="settings-units" className="flex flex-col gap-2">
          <h2
            id="settings-units"
            className="text-sm font-semibold tracking-wide text-slate-400 uppercase"
          >
            {strings.settings.units}
          </h2>
          <Segmented
            label={strings.settings.weightUnit}
            options={WEIGHT_UNITS}
            value={weightUnit}
            onChange={setWeightUnit}
            format={(unit) => unit}
          />
          <p className="text-sm text-slate-400">{strings.settings.weightUnitHint}</p>
        </section>

        <section aria-labelledby="settings-rest" className="flex flex-col gap-2">
          <h2
            id="settings-rest"
            className="text-sm font-semibold tracking-wide text-slate-400 uppercase"
          >
            {strings.settings.rest}
          </h2>
          <RestSelect
            label={strings.settings.restLabel}
            value={restSeconds}
            onChange={(seconds) => {
              if (seconds !== undefined) setRestSeconds(seconds);
            }}
          />
          <p className="text-sm text-slate-400">{strings.settings.restHint}</p>
        </section>

        <section aria-labelledby="settings-data" className="flex flex-col gap-2">
          <h2
            id="settings-data"
            className="text-sm font-semibold tracking-wide text-slate-400 uppercase"
          >
            {strings.settings.data}
          </h2>
          <p className="text-sm text-slate-400">{strings.settings.dataHint}</p>
          <Button
            variant="secondary"
            block
            onClick={() => void guard(exportJson(), strings.errors.exportFailed)}
          >
            {strings.settings.exportJson}
          </Button>
          <Button
            variant="secondary"
            block
            onClick={() => void guard(exportCsv(), strings.errors.exportFailed)}
          >
            {strings.settings.exportCsv}
          </Button>
          <Segmented
            label={strings.settings.csvFormat}
            options={CSV_FORMATS}
            value={csvFormat}
            onChange={setCsvFormat}
            format={(format) => strings.settings.csvFormats[format]}
          />
          <p className="text-sm text-slate-400">{strings.settings.csvHint[csvFormat]}</p>
          <Button
            variant="secondary"
            block
            onClick={() => {
              fileInput.current?.click();
            }}
          >
            {strings.settings.importJson}
          </Button>
          <input
            ref={fileInput}
            type="file"
            accept="application/json,.json"
            className="sr-only"
            aria-label={strings.settings.importJson}
            tabIndex={-1}
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = '';
              if (file) void guard(readFile(file), strings.errors.readFailed);
            }}
          />
          {importError && (
            <div
              role="alert"
              className="rounded-xl border border-rose-500/50 bg-rose-950/50 p-3 text-sm text-rose-200"
            >
              <p className="font-semibold">{strings.settings.importError}</p>
              <p className="whitespace-pre-line">{importError}</p>
            </div>
          )}
        </section>

        <section aria-labelledby="settings-demo" className="flex flex-col gap-2">
          <h2
            id="settings-demo"
            className="text-sm font-semibold tracking-wide text-slate-400 uppercase"
          >
            {strings.settings.demo}
          </h2>
          <p className="text-sm text-slate-400">{strings.settings.demoHint}</p>
          {demo.loaded === true && (
            <Button
              variant="secondary"
              block
              onClick={() =>
                void guard(
                  demo.remove().then(() => {
                    showToast({ message: strings.settings.demoRemoved });
                  }),
                )
              }
            >
              {strings.settings.demoRemove}
            </Button>
          )}
          {demo.loaded === false && (
            <Button
              variant="secondary"
              block
              onClick={() =>
                void guard(
                  demo.load().then(() => {
                    showToast({ message: strings.settings.demoLoaded });
                  }),
                )
              }
            >
              {strings.settings.demoLoad}
            </Button>
          )}
        </section>

        <section aria-labelledby="settings-storage" className="flex flex-col gap-2">
          <h2
            id="settings-storage"
            className="text-sm font-semibold tracking-wide text-slate-400 uppercase"
          >
            {strings.settings.storage}
          </h2>
          {storage.persistence && (
            <p className="text-slate-300">{storageText[storage.persistence]}</p>
          )}
          {storage.usageBytes !== undefined && (
            <p className="text-sm text-slate-400">
              {strings.settings.storageUsage(formatBytes(storage.usageBytes))}
            </p>
          )}
          {storage.persistence === 'denied' && (
            <Button variant="secondary" block onClick={() => void guard(storage.request())}>
              {strings.settings.storageRequest}
            </Button>
          )}
        </section>

        <section aria-labelledby="settings-about" className="flex flex-col gap-2">
          <h2
            id="settings-about"
            className="text-sm font-semibold tracking-wide text-slate-400 uppercase"
          >
            {strings.settings.about}
          </h2>
          <a
            href={REPOSITORY_URL}
            target="_blank"
            rel="noreferrer"
            className="text-emerald-400 underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-emerald-400"
          >
            {strings.settings.sourceCode}
          </a>
          <p className="text-sm text-slate-400 tabular-nums">
            {strings.settings.version(buildInfo)}
          </p>
        </section>
      </main>

      <BottomSheet
        open={pending !== null}
        title={strings.settings.importTitle}
        onClose={closeImport}
      >
        {pending && (
          <div className="flex flex-col gap-3">
            <p className="text-slate-200">
              {strings.settings.importSummary(
                pending.summary.workouts,
                pending.summary.sets,
                pending.summary.routines,
                pending.summary.customExercises,
              )}
            </p>
            <p className="text-sm text-slate-400">{strings.settings.importMergeHint}</p>
            <Button block onClick={() => void guard(confirmImport())}>
              {strings.settings.importConfirm}
            </Button>
            <Button variant="ghost" block onClick={closeImport}>
              {strings.common.cancel}
            </Button>
          </div>
        )}
      </BottomSheet>
    </div>
  );
}
