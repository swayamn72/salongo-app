import {router} from 'expo-router';
import {Notice} from '@/ui/kit';

export default function NotFound() {
  return <Notice icon="search" title="This page is not here" action="Go home" onPress={() => router.replace('/')} />;
}
