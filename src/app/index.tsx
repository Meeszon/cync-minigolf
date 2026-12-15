import { BallWarmup } from '@/components/ball';
import { GlideProvider } from '@/components/motion';
import { LoadingView } from '@/components/screen/loading-view';
import { JoinScreen } from '@/screens/join/join-screen';
import { useJoinRoute } from '@/screens/join/use-join-route';

export default function JoinRoute() {
  const route = useJoinRoute();
  if (route.kind === 'loading') return <LoadingView />;
  return (
    <GlideProvider value={route.glide}>
      <JoinScreen key={route.key} {...route.props} />
      <BallWarmup />
    </GlideProvider>
  );
}
