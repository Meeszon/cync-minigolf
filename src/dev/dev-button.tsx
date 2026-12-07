import { DevAction } from './dev-ui';

interface DevButtonProps {
  label: string;
  onPress: () => void;
  selected?: boolean;
  disabled?: boolean;
}

/** A plain button for dev tools (the dev tools' flat action button). */
export function DevButton(props: DevButtonProps) {
  return <DevAction {...props} />;
}
