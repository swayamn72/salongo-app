// EXPO_PUBLIC_TEST_BUILD=1 makes a build that may talk to a plain-http server on the same Wi-Fi. Store builds stay https only.
const test = process.env.EXPO_PUBLIC_TEST_BUILD === '1';
const android = {
  // Room 2.5 (used by Android's background work) only asks to keep its class, so the shrinker drops the constructor and the app crashes on opening.
  extraProguardRules: '-keep class * extends androidx.room.RoomDatabase { <init>(); }',
  ...(test && {usesCleartextTraffic: true}),
};
module.exports = ({config}) => ({
  ...config,
  plugins: [...config.plugins, ['expo-build-properties', {android}]],
  ...(test && {
    ios: {...config.ios, infoPlist: {...config.ios.infoPlist,
      NSAppTransportSecurity: {NSAllowsArbitraryLoads: true},
      NSLocalNetworkUsageDescription: 'This test app talks to a SalonGo server on your computer.',
    }},
  }),
});
