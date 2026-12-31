import {Alert, Linking} from 'react-native';
import {WebView} from 'react-native-webview';
import {page, read, type CheckoutProps} from './Checkout.shared';

export function Checkout(props: CheckoutProps) {
  // A secure page may not load a plain-http script, so a test server's checkout runs on that server's own address.
  const baseUrl = props.script.startsWith('https:') ? 'https://mysalongo.in' : new URL(props.script).origin;
  return (
    <WebView source={{html: page(props), baseUrl}} style={{flex: 1, backgroundColor: props.background}} originWhitelist={['*']}
      javaScriptEnabled domStorageEnabled javaScriptCanOpenWindowsAutomatically setSupportMultipleWindows={false} allowsBackForwardNavigationGestures={false}
      onMessage={e => {const outcome = read(e.nativeEvent.data); if (outcome) props.onOutcome(outcome);}}
      onShouldStartLoadWithRequest={({url}) => {
        if (/^(https?|about|data|blob):/i.test(url)) return true;
        // UPI apps (Google Pay, PhonePe, Paytm) open from their own links.
        Linking.openURL(url).catch(() => Alert.alert('That app did not open', 'It may not be on this phone. Please choose another way to pay.'));
        return false;
      }} />
  );
}
