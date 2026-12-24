import {router} from 'expo-router';
import {useState} from 'react';
import {server, setServer, TEST_BUILD} from '@/lib/api';
import {client} from '@/lib/queries';
import {Foot} from '@/ui/Foot';
import {Button, Field, T} from '@/ui/kit';

// Only reachable in test builds.
export default function Server() {
  const [url, setUrl] = useState(server.get());
  if (!TEST_BUILD) return null;
  return (
    <Foot>
      <T>This test app talks to a server on a computer on the same Wi-Fi. Payments and codes there are pretend.</T>
      <Field label="Server address" value={url} onChangeText={setUrl} autoCapitalize="none" autoCorrect={false} keyboardType="url" placeholder="http://192.168.1.10:8090" />
      <Button title="Use this server" disabled={!/^https?:\/\/\S+$/.test(url.trim())} onPress={async () => {await setServer(url); void client.resetQueries(); router.back();}} />
    </Foot>
  );
}
