import {Platform} from 'react-native';

/** Entrance and exit animations, except on Android: there one can stop before it starts, which leaves the buttons in it invisible. */
export const move = <T>(animation: T) => (Platform.OS === 'android' ? undefined : animation);
