import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/Button';
import { guard } from '@/components/guard';
import { PlayIcon } from '@/components/icons';
import { useStartWorkout } from '@/features/workout/useStartWorkout';
import { strings } from '@/lib/strings';
import { useDemoData } from './useDemoData';

/** Calls to action of the empty screens: train now, or look around with the demo. */
export function StartActions() {
  const navigate = useNavigate();
  const start = useStartWorkout();
  const demo = useDemoData();

  return (
    <>
      <Button block onClick={start}>
        <PlayIcon width={18} height={18} /> {strings.home.startWorkout}
      </Button>
      {demo.empty && (
        <Button
          variant="ghost"
          block
          onClick={() => void guard(demo.load().then(() => navigate('/progress')))}
        >
          {strings.home.tryDemo}
        </Button>
      )}
    </>
  );
}
