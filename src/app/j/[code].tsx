import { JoinLinkScreen } from '@/screens/join/join-link-screen';
import { useJoinLinkRoute } from '@/screens/join/use-join-link-route';

export default function JoinLink() {
  const route = useJoinLinkRoute();
  if (route.kind !== 'landing') return null;
  return <JoinLinkScreen {...route.props} />;
}
