export interface RemoteSnapshotMeta {
  fromCache: boolean;
  hasPendingWrites: boolean;
}

// 'offline' means the data came from the local cache; 'pending' means local changes are not yet on the server.
export type SyncState = 'synced' | 'pending' | 'offline';

export function toSyncState({ fromCache, hasPendingWrites }: RemoteSnapshotMeta): SyncState {
  if (fromCache) {
    return 'offline';
  }
  return hasPendingWrites ? 'pending' : 'synced';
}
