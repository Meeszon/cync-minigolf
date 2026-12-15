import { GlideProvider } from '@/components/motion';
import { LoadingView } from '@/components/screen/loading-view';
import { BackToJoin } from '@/navigation/back-to-join';
import { ReturnBallsScreen } from '@/screens/return-balls/return-balls-screen';
import { useReturnBallsRoute } from '@/screens/return-balls/use-return-balls-route';

export default function ReturnBallsRoute() {
  const route = useReturnBallsRoute();
  if (route.kind === 'back') return <BackToJoin />;
  if (route.kind === 'loading') return <LoadingView />;
  return (
    <GlideProvider value={route.glide}>
      <ReturnBallsScreen {...route.props} />
    </GlideProvider>
  );
}
