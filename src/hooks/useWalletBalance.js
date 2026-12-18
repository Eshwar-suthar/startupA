import { useCallback, useEffect, useState } from 'react';
import { getWallet } from '../services/wallet.js';

/**
 * Lightweight wallet balance hook for nav/profile display.
 * Re-fetches when `key` changes (e.g. user id).
 */
export function useWalletBalance(enabled = true, key = '') {
  const [balance, setBalance] = useState(null);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(() => {
    if (!enabled) {
      setBalance(null);
      return;
    }
    setLoading(true);
    getWallet()
      .then((r) => {
        const w = r?.wallet || r?.data || r;
        setBalance(typeof w?.balance === 'number' ? w.balance : 0);
      })
      .catch(() => {
        // keep previous balance on transient errors
      })
      .finally(() => setLoading(false));
  }, [enabled]);

  useEffect(() => {
    refresh();
  }, [refresh, key]);

  return { balance, loading, refresh };
}
