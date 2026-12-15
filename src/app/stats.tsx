import { GlideProvider } from '@/components/motion';
import { BackToJoin } from '@/navigation/back-to-join';
import { StatsScreen } from '@/screens/stats/stats-screen';
import { useStatsRoute } from '@/screens/stats/use-stats-route';

export default function StatsRoute() {
  const route = useStatsRoute();
  if (route.kind !== 'ready') return <BackToJoin />;
  return (
    <GlideProvider value={route.glide}>
      <StatsScreen {...route.props} />
    </GlideProvider>
  );
}
