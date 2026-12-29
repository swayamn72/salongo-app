import {useColorScheme} from 'react-native';

// card, line, field and tint let the glow behind show through. Anything that floats over other content uses solid or bar.
const light = {
  bg: '#F5F0FB', card: 'rgba(255,255,255,0.62)', solid: '#FBF8FE', bar: 'rgba(255,255,255,0.80)', line: 'rgba(52,26,78,0.10)', field: 'rgba(52,26,78,0.24)', text: '#211728', muted: '#5D4F68', faint: '#716279',
  accent: '#7A2FC0', onAccent: '#FFFFFF', cta: '#211728', onCta: '#FFFFFF', tint: 'rgba(122,47,192,0.11)', blob: 'rgba(122,47,192,0.13)', star: '#7A2FC0', good: '#2F6B4C', goodTint: '#DFEDE4',
  wait: '#8A5A0B', waitTint: '#FBE9CF', bad: '#B3261E', deep: '#2A1640', onDeep: '#F8F2FF', deepMuted: '#D0BEE4', deepLine: 'rgba(248,242,255,0.18)', glowA: '#C3A6FF', glowB: '#FFAADB', glow: 0.5,
};
const dark: typeof light = {
  bg: '#0F0B14', card: 'rgba(255,255,255,0.08)', solid: '#1E1728', bar: 'rgba(30,23,40,0.74)', line: 'rgba(255,255,255,0.15)', field: 'rgba(255,255,255,0.30)', text: '#F6F3F8', muted: '#D2CAD9', faint: '#AEA4B8',
  accent: '#D3ADFF', onAccent: '#21102F', cta: '#FFFFFF', onCta: '#211728', tint: 'rgba(211,173,255,0.17)', blob: 'rgba(211,173,255,0.16)', star: '#D3ADFF', good: '#8FD0AC', goodTint: '#1F3529',
  wait: '#F0C36B', waitTint: '#3B2D14', bad: '#FF8F86', deep: '#34204D', onDeep: '#F8F2FF', deepMuted: '#D0BEE4', deepLine: 'rgba(248,242,255,0.18)', glowA: '#55309C', glowB: '#8B2D6C', glow: 0.68,
};
/** Sits on photos in both looks. */
export const shade = 'rgba(27,18,35,0.62)';
/** The offer card, with dark text on it in both looks. */
export const offer = {from: '#C9B0FF', via: '#EFABE6', to: '#FFC4B4', ink: '#211728'};
export type Colors = typeof light;
export const palettes = {light, dark};
export const useDark = () => useColorScheme() === 'dark';
export const useColors = (): Colors => (useDark() ? dark : light);

export const font = {body: 'Figtree_400Regular', medium: 'Figtree_500Medium', semi: 'Figtree_600SemiBold', bold: 'Figtree_700Bold'};
export const edge = 18;
