import { DemoCard } from './demo/demo-card';
import { DemoLink } from './demo/demo-link';
import { DevStrip } from './dev-strip';

export function DevTools() {
  if (process.env.EXPO_PUBLIC_DEMO === '1')
    return (
      <>
        <DemoLink />
        <DemoCard />
      </>
    );
  if (!__DEV__) return null;
  return <DevStrip />;
}
