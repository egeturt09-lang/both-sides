import { useCallback, useEffect, useState } from 'react';

import { fetchModels } from './api';
import type { Model } from './types';

// Cached for the session so every screen shares one request.
let cache: Model[] | null = null;

export function useModels() {
  const [models, setModels] = useState<Model[] | null>(cache);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    fetchModels()
      .then((m) => {
        cache = m;
        setModels(m);
      })
      .catch(() => setError("Couldn't reach the Both Sides server. Is it running?"));
  }, []);

  useEffect(() => {
    if (!cache) load();
  }, [load]);

  const retry = useCallback(() => {
    setError(null);
    load();
  }, [load]);

  const byId = useCallback((id: string) => models?.find((m) => m.id === id), [models]);

  return { models, error, retry, byId };
}
