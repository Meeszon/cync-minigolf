import * as ImagePicker from 'expo-image-picker';
import * as MediaLibrary from 'expo-media-library/legacy';
import { ActionSheetIOS, Share, type HostInstance } from 'react-native';
import { captureRef } from 'react-native-view-shot';

import { t } from '@/copy';

type PhotoResult = { kind: 'photo'; uri: string } | { kind: 'cancelled' } | { kind: 'noCamera' };

// OPEN: The shared image.
/** The card as a PNG in the app's temporary folder. */
export function captureCard(view: HostInstance): Promise<string> {
  return captureRef(view, { format: 'png', result: 'tmpfile' });
}

/** The phone's share sheet; the text goes along as its own item. */
export async function sendCard(uri: string, text?: string): Promise<void> {
  await Share.share(text ? { url: uri, message: text } : { url: uri });
}

/** Asks only to add to Photos, never to read them. */
export async function saveCard(uri: string): Promise<'saved' | 'denied'> {
  const permission = await MediaLibrary.requestPermissionsAsync(true);
  if (!permission.granted) return 'denied';
  await MediaLibrary.saveToLibraryAsync(uri);
  return 'saved';
}

function askSource(): Promise<'camera' | 'library' | null> {
  const copy = t();
  return new Promise((resolve) => {
    ActionSheetIOS.showActionSheetWithOptions(
      {
        message: copy.share.pickerMessage,
        options: [copy.share.takePhoto, copy.share.choosePhoto, copy.common.cancel],
        cancelButtonIndex: 2,
      },
      (i) => resolve(i === 0 ? 'camera' : i === 1 ? 'library' : null),
    );
  });
}

export async function pickPhoto(): Promise<PhotoResult> {
  const source = await askSource();
  if (!source) return { kind: 'cancelled' };
  const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.8 };
  if (source === 'camera') {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) return { kind: 'noCamera' };
  }
  const result =
    source === 'camera'
      ? await ImagePicker.launchCameraAsync(options)
      : await ImagePicker.launchImageLibraryAsync(options);
  const uri = result.canceled ? undefined : result.assets[0]?.uri;
  return uri ? { kind: 'photo', uri } : { kind: 'cancelled' };
}
