import { GlideProvider } from '@/components/motion';
import { LoadingView } from '@/components/screen/loading-view';
import { BackToJoin } from '@/navigation/back-to-join';
import { PickCourseScreen } from '@/screens/pick-course/pick-course-screen';
import { usePickCourseRoute } from '@/screens/pick-course/use-pick-course-route';

export default function PickCourseRoute() {
  const route = usePickCourseRoute();
  if (route.kind === 'back') return <BackToJoin />;
  if (route.kind === 'loading') return <LoadingView />;
  return (
    <GlideProvider value={route.glide}>
      <PickCourseScreen {...route.props} />
    </GlideProvider>
  );
}
