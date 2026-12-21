import Constants from 'expo-constants';

export function metroHost(): string | null {
  return Constants.expoConfig?.hostUri?.split(':')[0] || null;
}
