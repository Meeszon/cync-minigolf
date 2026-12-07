import { Redirect } from 'expo-router';

import { DevPanel } from '@/dev/dev-panel';

export default function DevPanelScreen() {
  if (!__DEV__) return <Redirect href="/" />;
  return <DevPanel />;
}
