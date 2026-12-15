import { GlideProvider } from '@/components/motion';
import { LoadingView } from '@/components/screen/loading-view';
import { BackToJoin } from '@/navigation/back-to-join';
import { RoundScreen } from '@/screens/round/round-screen';
import { useRoundRoute } from '@/screens/round/use-round-route';

export default function RoundRoute() {
  const route = useRoundRoute();
  if (route.kind === 'back') return <BackToJoin />;
  if (route.kind === 'loading') return <LoadingView />;
  return (
    <GlideProvider value={route.glide}>
      <RoundScreen key={route.key} {...route.props} />
    </GlideProvider>
  );
}
