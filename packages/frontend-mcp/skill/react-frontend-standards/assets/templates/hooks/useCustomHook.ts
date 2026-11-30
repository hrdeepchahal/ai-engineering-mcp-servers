import { useCallback, useMemo, useState } from 'react';

export interface IUse__Name__Result {
  // Describe the hook's public API with explicit types — no implicit `null`/`any` state.
  isOpen: boolean;
  open: () => void;
  close: () => void;
}

/**
 * use__Name__ — <what reusable logic this extracts from components>.
 * Hooks never call fetch/axios directly; compose RTK Query hooks instead.
 */
export function use__Name__(initialOpen: boolean = false): IUse__Name__Result {
  const [isOpen, setIsOpen] = useState<boolean>(initialOpen);
  const open = useCallback(() => setIsOpen(true), []);
  const close = useCallback(() => setIsOpen(false), []);
  return useMemo(() => ({ isOpen, open, close }), [isOpen, open, close]);
}
