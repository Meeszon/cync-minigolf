import { Text, type TextProps } from 'react-native';

export function PaperText(props: TextProps) {
  return <Text allowFontScaling={false} {...props} />;
}
