import { Row } from '@/components/ui/frame';
import Skyline from '@/components/skyline/Skyline';
import { contributionsText } from '@/components/skyline/format';

/* A year of GitHub contributions drawn as one line, a rooftop for every week. The
   figures are worked out here; the drawing engine is fetched only once the section is
   nearly in view. */
export default function SkylineSection({ contributions }) {
  const { start, counts } = contributions;
  const total = counts.reduce((sum, n) => sum + n, 0);
  let streak = 0;
  for (let i = 0, run = 0; i < counts.length; i++) {
    run = counts[i] > 0 ? run + 1 : 0;
    streak = Math.max(streak, run);
  }

  return (
    <Row as="section" aria-labelledby="skyline-title">
      <Skyline start={start} counts={counts} summary={`${contributionsText(total)}, ${streak} days in a row at best`} />
    </Row>
  );
}
