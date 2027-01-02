import * as ImagePicker from 'expo-image-picker';
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';
import { Platform } from 'react-native';

export type ReviewPhoto = { uri: string; dataUrl: string };
export async function pickReviewPhoto(camera = false): Promise<ReviewPhoto | null> {
  if (camera && Platform.OS === 'web')
    throw new Error('Choose a photo from your camera or files using Upload photo.');
  if (camera) {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted)
      throw new Error('Camera access was not granted. You can choose an existing photo instead.');
  }
  const result = camera
    ? await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.7 })
    : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.7 });
  if (result.canceled) return null;
  const asset = result.assets[0];
  if (!asset || asset.width <= 0 || asset.height <= 0) throw new Error('Choose a readable image.');
  const size = Math.max(asset.width, asset.height);
  const actions =
    size > 1200
      ? [{ resize: asset.width >= asset.height ? { width: 1200 } : { height: 1200 } }]
      : [];
  const image = await manipulateAsync(asset.uri, actions, {
    compress: 0.65,
    format: SaveFormat.JPEG,
    base64: true,
  });
  if (!image.base64 || image.base64.length > 2800000)
    throw new Error('The photo is too large. Crop it or choose a smaller image.');
  return { uri: image.uri, dataUrl: `data:image/jpeg;base64,${image.base64}` };
}
