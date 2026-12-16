import { useCallback, useRef, type ComponentRef } from 'react';
import type { View } from 'react-native';
import type { TourAnchorId } from './guidedTour';
type Anchor = ComponentRef<typeof View>;

const nodes = new Map<TourAnchorId, Anchor>();
export const getTourAnchor = (id: TourAnchorId) => nodes.get(id);
export function useTourAnchor(id?: TourAnchorId) {
  const current = useRef<Anchor | null>(null);
  return useCallback((node: Anchor | null) => {
    if (!id) return;
    if (node) nodes.set(id, node);
    else if (nodes.get(id) === current.current) nodes.delete(id);
    current.current = node;
  }, [id]);
}
