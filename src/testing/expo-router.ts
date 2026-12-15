import { useEffect } from 'react';

// The real expo-router takes seconds to load in every test file and needs a navigator.
export const router = {
  back: jest.fn(),
  canGoBack: jest.fn(() => false),
  dismissTo: jest.fn(),
  push: jest.fn(),
  replace: jest.fn(),
};

export const useFocusEffect = (effect: () => void | (() => void)) => useEffect(effect, [effect]);
export const useIsFocused = () => true;
export const useNavigation = () => ({ isFocused: () => true });
export const usePathname = () => '/';
export const useLocalSearchParams = () => ({});
