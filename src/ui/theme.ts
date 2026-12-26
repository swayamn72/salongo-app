import {useColorScheme} from 'react-native';

const light = {
  bg: '#FDF0F3', card: '#FFF9FA', line: '#F6D8DF', field: '#EDBFCA', text: '#3A0B1D', muted: '#7A4A59', faint: '#946573',
  rose: '#CB2055', onRose: '#FFFFFF', tint: '#FDDEE4', blob: '#FBCBD6', star: '#CB2055', good: '#2F6B4C', goodTint: '#DFEDE4',
  wait: '#8A5A0B', waitTint: '#FBE9CF', bad: '#B3261E', wine: '#3F0C1F', onWine: '#FFEFF3', wineMuted: '#E9BFCB', wineLine: 'rgba(255,239,243,0.18)',
};
const dark: typeof light = {
  bg: '#1D060E', card: '#2E0E1A', line: '#4A1B2A', field: '#6B3144', text: '#FDEBEF', muted: '#D0A3B0', faint: '#AD7F8E',
  rose: '#F2708F', onRose: '#2A0511', tint: '#4A1626', blob: '#4A1626', star: '#F2708F', good: '#8FD0AC', goodTint: '#1F3529',
  wait: '#F0C36B', waitTint: '#3B2D14', bad: '#FF8F86', wine: '#54132A', onWine: '#FFEFF3', wineMuted: '#E9BFCB', wineLine: 'rgba(255,239,243,0.18)',
};
/** Sits on photos in both looks. */
export const shade = 'rgba(58,11,29,0.62)';
export type Colors = typeof light;
export const palettes = {light, dark};
export const useDark = () => useColorScheme() === 'dark';
export const useColors = (): Colors => (useDark() ? dark : light);

export const font = {
  serif: 'DMSerifDisplay_400Regular', italic: 'DMSerifDisplay_400Regular_Italic', body: 'Figtree_400Regular', medium: 'Figtree_500Medium', semi: 'Figtree_600SemiBold', bold: 'Figtree_700Bold',
};
export const edge = 18;
