
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { GalleryItem, ImageStatus, ViewType, Album, MediaType } from './types';
import Navbar from './components/Navbar';
import GalleryView from './components/GalleryView';
import ImageOverlay from './components/ImageOverlay';
import ConfirmModal from './components/ConfirmModal';
import AlbumManager from './components/AlbumManager';
import PinEntryModal from './components/PinEntryModal';

const STORAGE_KEY_ITEMS = 'lumina_gallery_items_v2';
const STORAGE_KEY_ALBUMS = 'lumina_gallery_albums_v2';

const NATURE_ALBUM_ID = 'nature-preloaded';

const PRELOADED_CONTENT: GalleryItem[] = [
  {
    id: 'p1',
    url: 'https://images.unsplash.com/photo-1441974231531-c6227db76b6e?auto=format&fit=crop&w=800&q=80',
    name: 'Sunlight Forest',
    size: 1024 * 850,
    timestamp: Date.now() - 10000,
    status: ImageStatus.ACTIVE,
    type: 'image',
    albumId: NATURE_ALBUM_ID,
    isFavorite: true
  },
  {
    id: 'p2',
    url: 'https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?auto=format&fit=crop&w=800&q=80',
    name: 'Mountain Mist',
    size: 1024 * 920,
    timestamp: Date.now() - 20000,
    status: ImageStatus.ACTIVE,
    type: 'image',
    albumId: NATURE_ALBUM_ID,
    isFavorite: false
  },
  {
    id: 'p3',
    url: 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4#t=0.1',
    name: 'Blooming Nature',
    size: 1024 * 1024 * 2,
    timestamp: Date.now() - 30000,
    status: ImageStatus.ACTIVE,
    type: 'video',
    albumId: NATURE_ALBUM_ID,
    isFavorite: true
  },
  {
    id: 'p4',
    url: 'https://vjs.zencdn.net/v/oceans.mp4#t=0.1',
    name: 'Ocean Depths',
    size: 1024 * 1024 * 4,
    timestamp: Date.now() - 40000,
    status: ImageStatus.ACTIVE,
    type: 'video',
    albumId: NATURE_ALBUM_ID,
    isFavorite: false
  }
];

const App: React.FC = () => {
  const [albums, setAlbums] = useState<Album[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEY_ALBUMS);
    return saved ? JSON.parse(saved) : [{ id: NATURE_ALBUM_ID, name: 'Nature', timestamp: Date.now() }];
  });

  const [items, setItems] = useState<GalleryItem[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEY_ITEMS);
    return saved ? JSON.parse(saved) : PRELOADED_CONTENT;
  });

  const [currentView, setCurrentView] = useState<ViewType>('gallery');
  const [selectedAlbumId, setSelectedAlbumId] = useState<string>('all');
  const [viewingItem, setViewingItem] = useState<GalleryItem | null>(null);
  const [itemToDelete, setItemToDelete] = useState<string | null>(null);
  
  // PIN Logic States
  const [pendingAlbumId, setPendingAlbumId] = useState<string | null>(null);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_ITEMS, JSON.stringify(items));
  }, [items]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_ALBUMS, JSON.stringify(albums));
  }, [albums]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    Array.from(files).forEach((file: File) => {
      const reader = new FileReader();
      const type: MediaType = file.type.startsWith('video/') ? 'video' : 'image';
      
      reader.onload = (event) => {
        let url = event.target?.result as string;
        if (type === 'video') url += '#t=0.1';

        const newItem: GalleryItem = {
          id: crypto.randomUUID(),
          url: url,
          name: file.name,
          size: file.size,
          timestamp: Date.now(),
          status: ImageStatus.ACTIVE,
          type: type,
          albumId: selectedAlbumId === 'all' ? NATURE_ALBUM_ID : selectedAlbumId,
          isFavorite: false
        };
        setItems((prev) => [newItem, ...prev]);
      };
      reader.readAsDataURL(file);
    });
    e.target.value = '';
  };

  const createAlbum = (name: string, pin?: string) => {
    const newAlbum: Album = { 
      id: crypto.randomUUID(), 
      name, 
      timestamp: Date.now(),
      isLocked: !!pin,
      pinHash: pin ? btoa(pin) : undefined
    };
    setAlbums(prev => [...prev, newAlbum]);
    // Set as active album immediately
    setSelectedAlbumId(newAlbum.id);
  };

  const deleteAlbum = (id: string) => {
    if (id === NATURE_ALBUM_ID) return;
    setAlbums(prev => prev.filter(a => a.id !== id));
    setItems(prev => prev.map(item => item.albumId === id ? { ...item, albumId: NATURE_ALBUM_ID } : item));
    setSelectedAlbumId('all');
  };

  const toggleFavorite = useCallback((id: string) => {
    setItems((prev) => prev.map((item) => item.id === id ? { ...item, isFavorite: !item.isFavorite } : item));
  }, []);

  const moveToTrash = useCallback((id: string) => {
    setItems((prev) => prev.map((img) => img.id === id ? { ...img, status: ImageStatus.DELETED } : img));
  }, []);

  const restoreItem = useCallback((id: string) => {
    setItems((prev) => prev.map((img) => img.id === id ? { ...img, status: ImageStatus.ACTIVE } : img));
  }, []);

  const executePermanentDelete = () => {
    if (itemToDelete) {
      setItems((prev) => prev.filter((img) => img.id !== itemToDelete));
      setItemToDelete(null);
    }
  };

  const handleAlbumSelect = (id: string) => {
    const album = albums.find(a => a.id === id);
    // Always prompt for PIN if locked, fulfilling "require PIN on every access"
    if (album?.isLocked) {
      setPendingAlbumId(id);
    } else {
      setSelectedAlbumId(id);
    }
  };

  const handlePinSubmit = (pin: string) => {
    if (!pendingAlbumId) return false;
    const album = albums.find(a => a.id === pendingAlbumId);
    if (album && btoa(pin) === album.pinHash) {
      setSelectedAlbumId(pendingAlbumId);
      setPendingAlbumId(null);
      return true;
    }
    return false;
  };

  const filteredItems = useMemo(() => {
    if (currentView === 'favorites') {
      return items.filter(item => item.status === ImageStatus.ACTIVE && item.isFavorite);
    }
    
    const statusFiltered = items.filter(item => 
      currentView === 'gallery' ? item.status === ImageStatus.ACTIVE : item.status === ImageStatus.DELETED
    );

    if (currentView === 'trash' || selectedAlbumId === 'all') return statusFiltered;
    return statusFiltered.filter(item => item.albumId === selectedAlbumId);
  }, [items, currentView, selectedAlbumId]);

  const activeCount = useMemo(() => items.filter(i => i.status === ImageStatus.ACTIVE).length, [items]);
  const trashCount = useMemo(() => items.filter(i => i.status === ImageStatus.DELETED).length, [items]);
  const favCount = useMemo(() => items.filter(i => i.status === ImageStatus.ACTIVE && i.isFavorite).length, [items]);

  return (
    <div className="min-h-screen pb-20 bg-slate-50">
      <Navbar 
        currentView={currentView} 
        onViewChange={setCurrentView} 
        activeCount={activeCount}
        trashCount={trashCount}
        favCount={favCount}
      />

      <main className="container mx-auto px-4 pt-24">
        <div className="flex flex-col lg:flex-row gap-8">
          {currentView === 'gallery' && (
            <aside className="lg:w-64 flex-shrink-0">
              <AlbumManager 
                albums={albums} 
                selectedId={selectedAlbumId} 
                onSelect={handleAlbumSelect} 
                onCreate={createAlbum}
                onDelete={deleteAlbum}
              />
            </aside>
          )}

          <div className="flex-grow">
            <div className="mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h1 className="text-3xl font-bold text-slate-800">
                  {currentView === 'gallery' 
                    ? (selectedAlbumId === 'all' ? 'All Media' : albums.find(a => a.id === selectedAlbumId)?.name)
                    : currentView === 'favorites' ? 'Mes Favoris' : 'Corbeille'}
                </h1>
                <p className="text-slate-500">
                  {currentView === 'gallery' ? 'Explore your visual collection.' : 
                   currentView === 'favorites' ? 'The items you love most.' : 
                   "Items you've deleted."}
                </p>
              </div>
              
              {currentView === 'gallery' && (
                <label className="cursor-pointer bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-xl font-medium transition-all shadow-lg hover:shadow-blue-200 flex items-center gap-2 w-fit">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                  </svg>
                  Upload Media
                  <input type="file" multiple accept="image/*,video/*" className="hidden" onChange={handleFileUpload} />
                </label>
              )}
            </div>

            <GalleryView 
              items={filteredItems} 
              viewMode={currentView}
              onDelete={moveToTrash}
              onRestore={restoreItem}
              onPermanentDelete={setItemToDelete}
              onView={setViewingItem}
              onToggleFavorite={toggleFavorite}
            />
          </div>
        </div>
      </main>

      {viewingItem && <ImageOverlay item={viewingItem} onClose={() => setViewingItem(null)} />}
      
      {itemToDelete && (
        <ConfirmModal 
          isOpen={!!itemToDelete}
          onConfirm={executePermanentDelete}
          onCancel={() => setItemToDelete(null)}
          title="Delete Permanently?"
          message="This action is irreversible. The media file will be removed from your local storage."
        />
      )}

      {pendingAlbumId && (
        <PinEntryModal 
          isOpen={!!pendingAlbumId}
          onClose={() => setPendingAlbumId(null)}
          onSubmit={handlePinSubmit}
          albumName={albums.find(a => a.id === pendingAlbumId)?.name || ''}
        />
      )}
    </div>
  );
};

export default App;
