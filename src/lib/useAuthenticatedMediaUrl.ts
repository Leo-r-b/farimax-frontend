import * as React from 'react';

export interface UseAuthenticatedMediaUrlResult {
  url: string | null;
  loading: boolean;
  error: boolean;
}

function getToken(): string {
  try {
    const raw = sessionStorage.getItem('farimax-session');
    if (raw) {
      const parsed = JSON.parse(raw);
      const state = parsed?.state || parsed;
      return state?.sessionToken || '';
    }
  } catch {}
  return '';
}

function getApiBase(): string {
  if (import.meta.env.VITE_API_URL) {
    return import.meta.env.VITE_API_URL;
  }
  const { hostname } = window.location;
  if (window.location.port === '3000' && (hostname === 'localhost' || hostname === '127.0.0.1')) {
    return '';
  }
  return `${window.location.protocol}//${hostname}:3001`;
}

export function useAuthenticatedMediaUrl(endpoint?: string): UseAuthenticatedMediaUrlResult {
  const [url, setUrl] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState(false);

  React.useEffect(() => {
    if (!endpoint) {
      setUrl(null);
      setLoading(false);
      setError(false);
      return;
    }

    let cancelled = false;
    let objectUrl: string | null = null;

    setLoading(true);
    setError(false);

    const fetchMedia = async () => {
      try {
        const token = getToken();
        const base = getApiBase();
        const fullUrl = endpoint.startsWith('http') ? endpoint : `${base}${endpoint}`;
        const res = await fetch(fullUrl, {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });

        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }

        const blob = await res.blob();
        objectUrl = URL.createObjectURL(blob);

        if (!cancelled) {
          setUrl(objectUrl);
        } else if (objectUrl) {
          URL.revokeObjectURL(objectUrl);
        }
      } catch (e) {
        console.error('[useAuthenticatedMediaUrl] Failed to load media:', e);
        if (!cancelled) {
          setError(true);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    fetchMedia();

    return () => {
      cancelled = true;
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [endpoint]);

  return { url, loading, error };
}
