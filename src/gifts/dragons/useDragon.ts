import { useCallback, useState } from 'react';
import { dragonStore, type DragonState } from './dragon';

/** Her dragon, loaded once per gift and saved on every change (device only). */
export function useDragon(): [DragonState, (next: DragonState) => void] {
  const [d, setD] = useState<DragonState>(() => dragonStore.load());
  const update = useCallback((next: DragonState) => {
    setD(next);
    dragonStore.save(next);
  }, []);
  return [d, update];
}
