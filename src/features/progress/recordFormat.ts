import type { WeightFormat } from '@/features/settings/useWeightFormat';
import { formatDuration } from '@/lib/format';
import type { RecordEvent, RecordKind } from '@/lib/personalRecords';
import { strings } from '@/lib/strings';

/** 45 -> "45 s"; 90 -> "1:30". */
export const formatHold = (seconds: number): string =>
  seconds < 60 ? `${String(seconds)} s` : formatDuration(seconds * 1000);

/**
 * How a record reads: the headline and the set behind it. A best set is shown
 * as weight × reps, with its volume apart, so neither looks like a lifted weight.
 */
export function formatRecord(
  record: Pick<RecordEvent, 'kind' | 'value' | 'weightKg' | 'reps'>,
  weight: WeightFormat,
  timed: boolean,
): { value: string; detail?: string } {
  const lifted = weight.withUnit(record.weightKg);
  switch (record.kind) {
    case 'weight':
      return {
        value: weight.withUnit(record.value),
        detail: timed
          ? `${lifted} × ${formatHold(record.reps)}`
          : strings.progress.recordDetail(lifted, record.reps),
      };
    case 'oneRepMax':
      return {
        value: weight.withUnit(record.value),
        detail: strings.progress.recordDetail(lifted, record.reps),
      };
    case 'setVolume':
      return {
        value: strings.progress.recordDetail(lifted, record.reps),
        detail: strings.progress.volumeDetail(weight.withUnit(record.value)),
      };
    case 'reps':
      return { value: strings.progress.repsValue(record.value) };
    case 'duration':
      return {
        value: formatHold(record.value),
        ...(record.weightKg > 0 && { detail: strings.progress.addedWeight(lifted) }),
      };
  }
}

/** The value a record beat, in the same terms. */
export function formatPrevious(kind: RecordKind, value: number, weight: WeightFormat): string {
  switch (kind) {
    case 'setVolume':
      return strings.progress.volumeDetail(weight.withUnit(value)).toLowerCase();
    case 'reps':
      return strings.progress.repsValue(value);
    case 'duration':
      return formatHold(value);
    default:
      return weight.withUnit(value);
  }
}
