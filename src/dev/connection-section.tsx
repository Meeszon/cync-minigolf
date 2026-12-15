import { useStore } from 'zustand';

import { useRound } from '@/round/app-round';

import { DevAction, DevRow, DevSection } from './dev-ui';
import { networkControls } from './fake-controls';

/** Drops the fake backend's network, as when the phone loses the venue's wifi. */
export function ConnectionSection() {
  const online = useStore(networkControls, (s) => s.online);
  const round = useRound((s) => s.connection);

  return (
    <DevSection title="Connection" detail={`${online ? 'online' : 'dropped'} · round ${round}`}>
      <DevRow
        first
        label="Connection"
        detail="Dropped: the round reconnects with backoff; joins, sends, Order and Stats get no answer"
      >
        <DevAction
          tone={online ? 'danger' : 'accent'}
          label={online ? 'Drop' : 'Restore'}
          accessibilityLabel={online ? 'Connection: drop' : 'Connection: restore'}
          onPress={() => networkControls.setState({ online: !online })}
        />
      </DevRow>
    </DevSection>
  );
}
