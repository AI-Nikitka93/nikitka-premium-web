import { useEffect } from 'react';

import {
  clearConciergeContext,
  setConciergeContextProduct,
  type ConciergeProductContext,
} from '../../../store/conciergeStore';

interface ConciergeContextSyncProps {
  contextProduct?: ConciergeProductContext | null;
}

export default function ConciergeContextSync({ contextProduct = null }: ConciergeContextSyncProps) {
  useEffect(() => {
    if (contextProduct) {
      setConciergeContextProduct(contextProduct);
      return () => {
        clearConciergeContext();
      };
    }

    clearConciergeContext();

    return undefined;
  }, [contextProduct]);

  return null;
}
