
export enum ImageStatus {
  ACTIVE = 'active',
  DELETED = 'deleted'
}

export type MediaType = 'image' | 'video';

export interface Album {
  id: string;
  name: string;
  timestamp: number;
  isLocked?: boolean;
  pinHash?: string; // Stored as a simple encoded string for this demo
}

export interface GalleryItem {
  id: string;
  url: string;
  name: string;
  size: number;
  timestamp: number;
  status: ImageStatus;
  type: MediaType;
  albumId: string; // "all" is the default
  isFavorite?: boolean;
}

export type ViewType = 'gallery' | 'trash' | 'favorites';
