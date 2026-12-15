import { GlideProvider } from '@/components/motion';
import { StatsScreen } from '@/screens/stats/stats-screen';
import { useStatsRoute } from '@/screens/stats/use-stats-route';

export default function StatsRoute() {
  const route = useStatsRoute();
  return (
    <GlideProvider value={route.glide}>
      <StatsScreen {...route.props} />
    </GlideProvider>
  );
}
