import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { FileDto, type FilePurpose } from '@charge-pk/shared';
import { apiRequest } from './httpClient';

/** Largest side after resizing. Keeps uploads well under the server's 2 MB limit. */
const MAX_SIDE = 1600;

export interface PickedImage {
  /** Local URI, to preview the image before (or while) it uploads. */
  uri: string;
  width: number;
  height: number;
}

/**
 * Lets the user choose a photo (library) or take one (camera). Returns null when they cancel
 * or refuse permission. The image is resized and saved as JPEG, ready to upload.
 */
export async function pickImage(source: 'library' | 'camera' = 'library'): Promise<PickedImage | null> {
  if (source === 'camera') {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) return null;
  }
  const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 1, allowsEditing: false, exif: false };
  const result = source === 'camera' ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
  if (result.canceled || !result.assets[0]) return null;
  const asset = result.assets[0];

  const context = ImageManipulator.manipulate(asset.uri);
  const longest = Math.max(asset.width, asset.height);
  if (longest > MAX_SIDE) {
    context.resize(asset.width >= asset.height ? { width: MAX_SIDE } : { height: MAX_SIDE });
  }
  const rendered = await context.renderAsync();
  const saved = await rendered.saveAsync({ compress: 0.72, format: SaveFormat.JPEG });
  return { uri: saved.uri, width: saved.width, height: saved.height };
}

/** Uploads a picked image. The server checks it really is an image and who may see it. */
export async function uploadImage(image: PickedImage, purpose: FilePurpose): Promise<FileDto> {
  const blob = await (await fetch(image.uri)).blob();
  return FileDto.parse(await apiRequest('POST', `/files?purpose=${purpose}`, { file: { data: blob, contentType: 'image/jpeg' } }));
}
