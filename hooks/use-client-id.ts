import { useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const CLIENT_ID_KEY = 'reset.clientId';

type ClientIdState = {
  clientId: string | null;
  status: 'loading' | 'ready' | 'error';
  error: string | null;
};

export function useClientId(): ClientIdState {
  const [clientId, setClientId] = useState<string | null>(null);
  const [status, setStatus] = useState<ClientIdState['status']>('loading');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    const loadClientId = async () => {
      try {
        const existing = await AsyncStorage.getItem(CLIENT_ID_KEY);
        if (!isMounted) {
          return;
        }
        if (existing) {
          setClientId(existing);
          setStatus('ready');
          return;
        }

        const generated = generateClientId();
        await AsyncStorage.setItem(CLIENT_ID_KEY, generated);
        if (!isMounted) {
          return;
        }
        setClientId(generated);
        setStatus('ready');
      } catch (err) {
        if (!isMounted) {
          return;
        }
        setError(err instanceof Error ? err.message : 'Unable to create client ID.');
        setStatus('error');
      }
    };

    void loadClientId();

    return () => {
      isMounted = false;
    };
  }, []);

  return { clientId, status, error };
}

function generateClientId() {
  const random = Math.random().toString(36).slice(2, 10);
  return `anon_${Date.now().toString(36)}_${random}`;
}
