// EXPO_PUBLIC_TEST_BUILD=1 makes a build that may talk to a plain-http server on the same Wi-Fi. Store builds stay https only.
const test = process.env.EXPO_PUBLIC_TEST_BUILD === '1';
module.exports = ({config}) => ({
  ...config,
  ...(test && {
    ios: {...config.ios, infoPlist: {...config.ios.infoPlist,
      NSAppTransportSecurity: {NSAllowsArbitraryLoads: true},
      NSLocalNetworkUsageDescription: 'This test app talks to a SalonGo server on your computer.',
    }},
    plugins: [...config.plugins, ['expo-build-properties', {android: {usesCleartextTraffic: true}}]],
  }),
});
