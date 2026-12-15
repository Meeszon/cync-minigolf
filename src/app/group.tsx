import { GlideProvider } from '@/components/motion';
import { LoadingView } from '@/components/screen/loading-view';
import { BackToJoin } from '@/navigation/back-to-join';
import { GroupRoundScreen } from '@/screens/your-group/group-round-screen';
import { useGroupRoute } from '@/screens/your-group/use-group-route';

export default function GroupRoute() {
  const route = useGroupRoute();
  if (route.kind === 'back') return <BackToJoin />;
  if (route.kind === 'loading') return <LoadingView />;
  return (
    <GlideProvider value={route.glide}>
      <GroupRoundScreen {...route.props} />
    </GlideProvider>
  );
}
