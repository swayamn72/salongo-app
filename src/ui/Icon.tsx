import Svg, {Path} from 'react-native-svg';
import {useColors} from './theme';

const paths = {
  search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14Zm9.5 16.500L16 16',
  bell: 'M6 9a6 6 0 0 1 12 0c0 6 2.5 7.5 2.5 7.500h-17S6 15 6 9Zm4 11a2.2 2.2 0 0 0 4 0',
  down: 'm6 9 6 6 6-6', right: 'm9 6 6 6-6 6', left: 'm15 6-6 6 6 6', close: 'M6 6l12 12M6 18 18 6', check: 'm5 12.5 4.5 4.500L19 7.5', plus: 'M12 5v14M5 12h14',
  heart: 'M12 20.500S3.5 15.5 3.5 9.300A4.7 4.7 0 0 1 12 6.600a4.7 4.7 0 0 1 8.5 2.700c0 6.2-8.5 11.2-8.5 11.200Z',
  share: 'M12 15V3m-4 4 4-4 4 4M7 11H5v9h14v-9h-2',
  star: 'm12 3 2.7 5.6 6.1.8-4.5 4.2 1.1 6.100L12 16.700l-5.4 3 1.1-6.100L3.2 9.400l6.1-.8Z',
  filter: 'M4 7h9m4 0h3M4 17h3m4 0h9M15 4.800a2.2 2.2 0 1 0 0 4.4 2.2 2.2 0 0 0 0-4.400ZM9 14.800a2.2 2.2 0 1 0 0 4.4 2.2 2.2 0 0 0 0-4.400Z',
  pin: 'M12 21s7-6.2 7-11.500a7 7 0 0 0-14 0C5 14.8 12 21 12 21Zm0-14a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5Z',
  route: 'M20.5 3.5 3.5 10.500l7 3 3 7Z', phone: 'M8.5 4H5a1.5 1.5 0 0 0-1.5 1.600A16 16 0 0 0 18.4 20.5 1.5 1.5 0 0 0 20 19v-3.500l-4.5-1.5-2 2a13 13 0 0 1-5.5-5.500l2-2Z',
  calendar: 'M5 5.500h14a1 1 0 0 1 1 1V19a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6.500a1 1 0 0 1 1-1ZM4 10h16M8 3v4m8-4v4',
  clock: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm0 4v5l3 2', person: 'M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM4.5 20.500a7.5 7.5 0 0 1 15 0',
  people: 'M12 7a3 3 0 1 0 0 6 3 3 0 0 0 0-6Zm-6 13a6 6 0 0 1 12 0M5 6.500a2.2 2.2 0 1 0 0 4.400M1.5 17a4 4 0 0 1 3-3.700M19 6.500a2.2 2.2 0 1 1 0 4.400M22.5 17a4 4 0 0 0-3-3.7',
  ticket: 'M4 7h16v3.200a2 2 0 0 0 0 3.600V17H4v-3.200a2 2 0 0 0 0-3.600Zm10 1.500v1.500m0 1.500v1.500m0 1.500v1',
  card: 'M4 6h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1Zm-1 4h18M7 14.500h4',
  contrast: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm0 0v18M15 4.500v15M18 6.500v11', help: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm-2.5 6.500a2.5 2.5 0 1 1 3.7 2.200c-.8.5-1.2 1-1.2 2m0 2.800h.01',
  shield: 'M12 3 4.5 6v5.500c0 4.7 3.2 8 7.5 9.5 4.3-1.5 7.5-4.8 7.5-9.500V6Zm-3 9 2.2 2.200L15.2 10', info: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm0 8v5m0-8.500h.01',
  scissors: 'M6.5 4.500a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5Zm0 10a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5ZM8.6 8.400 20 18M8.6 15.600 20 6',
  camera: 'M4 8h3.500L9 5.500h6L16.5 8H20a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1Zm8 2a3.3 3.3 0 1 0 0 6.6 3.3 3.3 0 0 0 0-6.600Z',
  server: 'M4 5h16v6H4Zm0 8h16v6H4Zm3.5-5h.01M7.5 16h.01', target: 'M12 5a7 7 0 1 0 0 14 7 7 0 0 0 0-14Zm0-3v5m0 10v5M2 12h5m10 0h5',
} as const;
export type IconName = keyof typeof paths;

export function Icon({name, size = 22, tint, fill, weight = 1.7}: {name: IconName; size?: number; tint?: string; fill?: string; weight?: number}) {
  const c = useColors();
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" accessible={false}>
      <Path d={paths[name]} stroke={tint ?? c.text} fill={fill ?? 'none'} strokeWidth={weight} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}
