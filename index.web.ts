// `@expo/metro-runtime` must be first for Fast Refresh on web.
import '@expo/metro-runtime';
import { LoadSkiaWeb } from '@shopify/react-native-skia/lib/module/web';
import { App } from 'expo-router/build/qualified-entry';
import { renderRootComponent } from 'expo-router/build/renderRootComponent';

import { makePointerEventsNoneDeep } from '@/components/web-pointer-events';

makePointerEventsNoneDeep();

// Skia draws through CanvasKit on web, so it loads before the first screen renders.
void LoadSkiaWeb({ locateFile: (file: string) => `/${file}` }).then(() => renderRootComponent(App));
