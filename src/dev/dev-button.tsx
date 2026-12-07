import { DevAction } from './dev-ui';

interface DevButtonProps {
  label: string;
  onPress: () => void;
  selected?: boolean;
  disabled?: boolean;
}

export function DevButton(props: DevButtonProps) {
  return <DevAction {...props} />;
}
