import {File} from 'expo-file-system';
import {ImageManipulator, SaveFormat} from 'expo-image-manipulator';
import {Platform} from 'react-native';

export type Shot = {uri: string; ratio: number};

/** Makes any phone photo a small JPEG, cropped to between 3:4 and 4:3. */
export async function prepare(uri: string): Promise<Shot> {
  const {width: w, height: h} = await ImageManipulator.manipulate(uri).renderAsync();
  const ratio = Math.min(4 / 3, Math.max(3 / 4, w / h));
  const width = Math.floor(Math.min(w, h * ratio)), height = Math.floor(Math.min(h, w / ratio));
  const edit = ImageManipulator.manipulate(uri).crop({originX: Math.floor((w - width) / 2), originY: Math.floor((h - height) / 2), width, height});
  const max = Math.max(width, height);
  if (max > 1024) edit.resize({width: Math.round(width * 1024 / max)});
  const saved = await (await edit.renderAsync()).saveAsync({format: SaveFormat.JPEG, compress: 0.9});
  return {uri: saved.uri, ratio};
}

/** Expo's fetch rejects React Native's {uri, type, name} parts, so phones must send a File. */
export async function attach(form: FormData, field: string, uri: string) {
  if (Platform.OS === 'web') form.append(field, await (await fetch(uri)).blob(), 'photo.jpg');
  else form.append(field, new File(uri) as unknown as Blob);
}
