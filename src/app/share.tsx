import { GlideProvider } from '@/components/motion';
import { LoadingView } from '@/components/screen/loading-view';
import { BackToJoin } from '@/navigation/back-to-join';
import { ShareScreen } from '@/screens/share/share-screen';
import { useShareRoute } from '@/screens/share/use-share-route';

export default function ShareRoute() {
  const route = useShareRoute();
  if (route.kind === 'back') return <BackToJoin />;
  if (route.kind === 'loading') return <LoadingView />;
  return (
    <GlideProvider value={route.glide}>
      <ShareScreen {...route.props} />
    </GlideProvider>
  );
}
