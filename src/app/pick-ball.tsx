import { GlideProvider } from '@/components/motion';
import { LoadingView } from '@/components/screen/loading-view';
import { BackToJoin } from '@/navigation/back-to-join';
import { PickBallScreen } from '@/screens/pick-ball/pick-ball-screen';
import { usePickBallRoute } from '@/screens/pick-ball/use-pick-ball-route';

export default function PickBallRoute() {
  const route = usePickBallRoute();
  if (route.kind === 'back') return <BackToJoin />;
  if (route.kind === 'loading') return <LoadingView />;
  return (
    <GlideProvider value={route.glide}>
      <PickBallScreen {...route.props} />
    </GlideProvider>
  );
}
