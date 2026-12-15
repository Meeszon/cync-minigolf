import { GlideProvider } from '@/components/motion';
import { LoadingView } from '@/components/screen/loading-view';
import { BackToJoin } from '@/navigation/back-to-join';
import { ResultsScreen } from '@/screens/results/results-screen';
import { useResultsRoute } from '@/screens/results/use-results-route';

export default function ResultsRoute() {
  const route = useResultsRoute();
  if (route.kind === 'back') return <BackToJoin />;
  if (route.kind === 'loading') return <LoadingView />;
  return (
    <GlideProvider value={route.glide}>
      <ResultsScreen {...route.props} />
    </GlideProvider>
  );
}
