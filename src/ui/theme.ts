import {useColorScheme} from 'react-native';

const light = {
  bg: '#FBF6F1', card: '#FFFDFB', line: '#EADFD6', field: '#D9CBC0', text: '#241712', muted: '#6B584D', faint: '#8A7A70',
  rose: '#B2475E', onRose: '#FFFFFF', tint: '#F7E1E4', star: '#D39418', good: '#2F6B4C', goodTint: '#DFEDE4',
  wait: '#8A5A0B', waitTint: '#F6E8CB', bad: '#B3261E', shade: 'rgba(36,23,18,0.5)',
};
const dark: typeof light = {
  bg: '#17100D', card: '#241A16', line: '#3A2C26', field: '#54423A', text: '#F7EEE6', muted: '#BCAA9F', faint: '#97857A',
  rose: '#E27F93', onRose: '#2A0D14', tint: '#43252B', star: '#F0B53C', good: '#8FD0AC', goodTint: '#1F3529',
  wait: '#F0C36B', waitTint: '#3B2D14', bad: '#FF8F86', shade: 'rgba(0,0,0,0.6)',
};
export type Colors = typeof light;
export const palettes = {light, dark};
export const useDark = () => useColorScheme() === 'dark';
export const useColors = (): Colors => (useDark() ? dark : light);

export const font = {
  serif: 'DMSerifDisplay_400Regular', body: 'Figtree_400Regular', medium: 'Figtree_500Medium', semi: 'Figtree_600SemiBold', bold: 'Figtree_700Bold',
};
export const edge = 18;
