import type { MapViewport } from '@/shared/official-map';

export function sameMapViewport(previous: MapViewport | null, next: MapViewport) {
  return previous?.north === next.north && previous.south === next.south &&
    previous.east === next.east && previous.west === next.west;
}

export function mapAreaFeedback({ ready, moved, offline, pending, failed, visibleTotal }: {
  ready: boolean;
  moved: boolean;
  offline: boolean;
  pending: boolean;
  failed: boolean;
  visibleTotal?: number;
}) {
  if (offline) return !visibleTotal || moved ? 'offline' : null;
  if (!ready) return null;
  if (pending) return moved ? 'search' : null;
  if (failed) return 'retry';
  if (visibleTotal === 0) return 'empty';
  if (moved) return 'search';
  return null;
}
