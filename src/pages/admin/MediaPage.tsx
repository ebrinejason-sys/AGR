import { useEffect, useMemo, useState } from 'react';
import { FolderPlus, Pencil, Trash2, Upload } from 'lucide-react';
import { AdminSessionExpiredError, uploadAdminMedia, validateUploadFile } from '@/lib/admin-upload';
import styles from './MediaPage.module.css';

type MediaItem = {
    id: string; url: string; type: 'image' | 'video'; description: string | null;
    event_id?: string | null; album_id?: string | null; created_at?: string;
    events?: { id: string; title: string; status: 'upcoming' | 'completed' | 'cancelled' } | null;
};

type Album = { id: string; title: string; description: string | null };

const ALL = '__all__';
const UNSORTED = '__unsorted__';

async function adminJson(url: string, init: RequestInit = {}) {
    const res = await fetch(url, { cache: 'no-store', ...init, headers: { 'Content-Type': 'application/json', ...(init.headers || {}) } });
    if (res.status === 401) { window.location.assign('/admin/login'); throw new AdminSessionExpiredError('Session expired.'); }
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'Request failed.');
    return data;
}

export default function AdminMediaPage() {
    const [description, setDescription] = useState('');
    const [uploading, setUploading] = useState(false);
    const [deletingId, setDeletingId] = useState<string | null>(null);
    const [items, setItems] = useState<MediaItem[]>([]);
    const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
    const [uploadProgress, setUploadProgress] = useState('');
    const [events, setEvents] = useState<{ id: string; title: string }[]>([]);
    const [eventId, setEventId] = useState('');
    const [error, setError] = useState<string | null>(null);

    const [albums, setAlbums] = useState<Album[]>([]);
    const [albumsHint, setAlbumsHint] = useState<string | null>(null);
    const [activeAlbum, setActiveAlbum] = useState<string>(ALL);
    const [uploadAlbumId, setUploadAlbumId] = useState('');
    const [albumForm, setAlbumForm] = useState<{ id?: string; title: string; description: string } | null>(null);

    const fetchMedia = async () => {
        try {
            const data = await adminJson('/api/admin/media');
            setItems(data.media || []);
            setError(null);
        } catch (err) {
            if (!(err instanceof AdminSessionExpiredError)) setError(err instanceof Error ? err.message : 'Failed to fetch media items.');
        }
    };

    const fetchAlbums = async () => {
        try {
            const data = await adminJson('/api/admin?action=albums');
            setAlbums(data.albums || []);
            setAlbumsHint(data.setupRequired ? data.hint : null);
        } catch { /* albums are optional */ }
    };

    const fetchEvents = async () => {
        try {
            const data = await adminJson('/api/admin?action=events');
            if (data.events) setEvents(data.events);
        } catch { /* silent */ }
    };

    useEffect(() => { fetchMedia(); fetchAlbums(); fetchEvents(); }, []);

    // New uploads go into whichever album the admin is looking at.
    useEffect(() => {
        if (activeAlbum !== ALL && activeAlbum !== UNSORTED) setUploadAlbumId(activeAlbum);
    }, [activeAlbum]);

    const counts = useMemo(() => {
        const map = new Map<string, number>();
        for (const item of items) {
            const key = item.album_id || UNSORTED;
            map.set(key, (map.get(key) || 0) + 1);
        }
        return map;
    }, [items]);

    const visibleItems = useMemo(() => {
        if (activeAlbum === ALL) return items;
        if (activeAlbum === UNSORTED) return items.filter((item) => !item.album_id);
        return items.filter((item) => item.album_id === activeAlbum);
    }, [items, activeAlbum]);

    const currentAlbum = albums.find((album) => album.id === activeAlbum) || null;

    const handleUpload = async (e: React.FormEvent) => {
        e.preventDefault();
        if (selectedFiles.length === 0) { alert('Please choose at least one file.'); return; }
        const invalid = selectedFiles.map(validateUploadFile).find(Boolean);
        if (invalid) { alert(invalid); return; }

        setUploading(true);
        const failedFiles: File[] = [];
        const failures: string[] = [];
        let uploadedCount = 0;

        try {
            for (const [index, file] of selectedFiles.entries()) {
                setUploadProgress(`Uploading ${index + 1} of ${selectedFiles.length}: ${file.name}`);
                try {
                    await uploadAdminMedia(file, { description, eventId: eventId || null, albumId: uploadAlbumId || null });
                    uploadedCount += 1;
                } catch (uploadError) {
                    if (uploadError instanceof AdminSessionExpiredError) return;
                    failedFiles.push(file);
                    failures.push(`${file.name}: ${uploadError instanceof Error ? uploadError.message : 'Upload failed.'}`);
                }
            }

            setSelectedFiles(failedFiles);
            if (uploadedCount > 0) await fetchMedia();
            if (failures.length > 0) {
                alert(`Uploaded ${uploadedCount} of ${selectedFiles.length} files. These files failed:\n${failures.join('\n')}`);
            } else {
                setDescription('');
                setEventId('');
            }
        } finally {
            setUploading(false);
            setUploadProgress('');
        }
    };

    const handleDelete = async (item: MediaItem) => {
        if (!confirm('Remove this file from the media library and the public site?')) return;
        setDeletingId(item.id);
        try {
            await adminJson('/api/admin/media', { method: 'DELETE', body: JSON.stringify({ id: item.id }) });
            setItems((current) => current.filter((entry) => entry.id !== item.id));
        } catch (err) {
            if (!(err instanceof AdminSessionExpiredError)) alert(err instanceof Error ? err.message : 'Failed to delete media.');
        } finally {
            setDeletingId(null);
        }
    };

    const moveToAlbum = async (item: MediaItem, albumId: string) => {
        const previous = item.album_id ?? null;
        setItems((current) => current.map((entry) => entry.id === item.id ? { ...entry, album_id: albumId || null } : entry));
        try {
            await adminJson('/api/admin/media', { method: 'PATCH', body: JSON.stringify({ id: item.id, album_id: albumId || null }) });
        } catch (err) {
            setItems((current) => current.map((entry) => entry.id === item.id ? { ...entry, album_id: previous } : entry));
            if (!(err instanceof AdminSessionExpiredError)) alert(err instanceof Error ? err.message : 'Could not move item.');
        }
    };

    const saveAlbum = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!albumForm?.title.trim()) return;
        try {
            const data = await adminJson('/api/admin?action=albums', {
                method: albumForm.id ? 'PUT' : 'POST',
                body: JSON.stringify(albumForm),
            });
            setAlbumForm(null);
            await fetchAlbums();
            if (data.album?.id) setActiveAlbum(data.album.id);
        } catch (err) {
            if (!(err instanceof AdminSessionExpiredError)) alert(err instanceof Error ? err.message : 'Could not save album.');
        }
    };

    const deleteAlbum = async (album: Album) => {
        if (!confirm(`Delete the album "${album.title}"? Its photos stay in the library as unsorted.`)) return;
        try {
            await adminJson('/api/admin?action=albums', { method: 'DELETE', body: JSON.stringify({ id: album.id }) });
            setActiveAlbum(ALL);
            if (uploadAlbumId === album.id) setUploadAlbumId('');
            await Promise.all([fetchAlbums(), fetchMedia()]);
        } catch (err) {
            if (!(err instanceof AdminSessionExpiredError)) alert(err instanceof Error ? err.message : 'Could not delete album.');
        }
    };

    return (
        <div className={styles.container}>
            <div className={styles.header}>
                <h1 className={styles.title}>Media Library</h1>
                <p className={styles.subtitle}>Upload photos and videos, organise them into albums, and they appear on the public gallery and home page. Images are stored at their original size.</p>
                {error && <p className={styles.subtitle}>{error}</p>}
            </div>

            <div className={styles.albumPanel}>
                <div className={styles.albumPanelHeader}>
                    <h2>Albums</h2>
                    <button type="button" className={styles.ghostBtn} onClick={() => setAlbumForm({ title: '', description: '' })} disabled={Boolean(albumsHint)}>
                        <FolderPlus size={16} /> New album
                    </button>
                </div>
                {albumsHint && <p className={styles.setupHint}>{albumsHint}</p>}
                <div className={styles.albumChips}>
                    <button type="button" className={`${styles.albumChip} ${activeAlbum === ALL ? styles.albumChipActive : ''}`} onClick={() => setActiveAlbum(ALL)}>
                        All <span>{items.length}</span>
                    </button>
                    {albums.map((album) => (
                        <button key={album.id} type="button" className={`${styles.albumChip} ${activeAlbum === album.id ? styles.albumChipActive : ''}`} onClick={() => setActiveAlbum(album.id)}>
                            {album.title} <span>{counts.get(album.id) || 0}</span>
                        </button>
                    ))}
                    {albums.length > 0 && (
                        <button type="button" className={`${styles.albumChip} ${activeAlbum === UNSORTED ? styles.albumChipActive : ''}`} onClick={() => setActiveAlbum(UNSORTED)}>
                            Not in an album <span>{counts.get(UNSORTED) || 0}</span>
                        </button>
                    )}
                </div>

                {currentAlbum && !albumForm && (
                    <div className={styles.albumActions}>
                        {currentAlbum.description && <p>{currentAlbum.description}</p>}
                        <button type="button" className={styles.ghostBtn} onClick={() => setAlbumForm({ id: currentAlbum.id, title: currentAlbum.title, description: currentAlbum.description || '' })}>
                            <Pencil size={14} /> Rename
                        </button>
                        <button type="button" className={`${styles.ghostBtn} ${styles.dangerBtn}`} onClick={() => deleteAlbum(currentAlbum)}>
                            <Trash2 size={14} /> Delete album
                        </button>
                    </div>
                )}

                {albumForm && (
                    <form className={styles.albumForm} onSubmit={saveAlbum}>
                        <div className={styles.inputGroup}>
                            <label htmlFor="album-title">Album title</label>
                            <input id="album-title" type="text" required autoFocus value={albumForm.title} onChange={(e) => setAlbumForm({ ...albumForm, title: e.target.value })} placeholder="e.g. Pad making workshop — Mbarara" />
                        </div>
                        <div className={styles.inputGroup}>
                            <label htmlFor="album-description">Short description (optional)</label>
                            <input id="album-description" type="text" value={albumForm.description} onChange={(e) => setAlbumForm({ ...albumForm, description: e.target.value })} placeholder="What visitors will see in this album" />
                        </div>
                        <div className={styles.albumFormActions}>
                            <button type="submit" className={styles.submitBtn}>{albumForm.id ? 'Save album' : 'Create album'}</button>
                            <button type="button" className={styles.ghostBtn} onClick={() => setAlbumForm(null)}>Cancel</button>
                        </div>
                    </form>
                )}
            </div>

            <div className={styles.uploaderBox}>
                <h2>Upload New Media</h2>
                <form onSubmit={handleUpload} className={styles.uploadForm}>
                    <div className={styles.fileDrop}>
                        <Upload size={40} className={styles.uploadIcon} />
                        <p>{selectedFiles.length ? `${selectedFiles.length} file${selectedFiles.length === 1 ? '' : 's'} selected: ${selectedFiles.map(file => file.name).join(', ')}` : 'Select one or more images or videos (up to 25 MB each)'}</p>
                        <input
                            id="media-file"
                            type="file"
                            required
                            multiple
                            title="Select one or more image or video files"
                            aria-label="Select one or more image or video files"
                            className={styles.fileInput}
                            accept="image/*,video/mp4,video/webm,video/ogg,video/quicktime"
                            onChange={e => setSelectedFiles(Array.from(e.target.files || []))}
                        />
                    </div>
                    <div className={styles.inputGroup}>
                        <label htmlFor="media-album">Album</label>
                        <select id="media-album" value={uploadAlbumId} onChange={e => setUploadAlbumId(e.target.value)} className={styles.selectInput} disabled={Boolean(albumsHint)}>
                            <option value="">-- No album --</option>
                            {albums.map(album => <option key={album.id} value={album.id}>{album.title}</option>)}
                        </select>
                    </div>
                    <div className={styles.inputGroup}>
                        <label htmlFor="media-description">Description (Optional, used as caption)</label>
                        <input id="media-description" type="text" value={description} onChange={e => setDescription(e.target.value)} placeholder="e.g. Students inside the new Rise Room" />
                    </div>
                    <div className={styles.inputGroup}>
                        <label htmlFor="media-event">Associate with Event (Optional)</label>
                        <select id="media-event" title="Associate media with an event" value={eventId} onChange={e => setEventId(e.target.value)} className={styles.selectInput}>
                            <option value="">-- No Event --</option>
                            {events.map(ev => <option key={ev.id} value={ev.id}>{ev.title}</option>)}
                        </select>
                    </div>
                    <p className={styles.formNote}>Tip: MP4 videos play everywhere. iPhone .mov files may only play in Safari.</p>
                    <button type="submit" className={styles.submitBtn} disabled={uploading}>{uploading ? uploadProgress || 'Uploading...' : `Upload ${selectedFiles.length > 1 ? `${selectedFiles.length} Files` : 'File'}`}</button>
                </form>
            </div>

            <div className={styles.mediaGallery}>
                <h2>{currentAlbum ? currentAlbum.title : activeAlbum === UNSORTED ? 'Not in an album' : 'Existing Media'}</h2>
                {visibleItems.length === 0 ? (
                    <div className={styles.emptyState}>No media items here yet.</div>
                ) : (
                    <div className={styles.mediaGrid}>
                        {visibleItems.map(item => (
                            <div key={item.id} className={styles.mediaCard}>
                                <div className={styles.previewWrap}>
                                    {item.type === 'image' ? (
                                        <img src={item.url} alt={item.description || 'Media item'} className={styles.previewImage} loading="lazy" />
                                    ) : (
                                        <video src={item.url} controls playsInline preload="metadata" className={styles.previewImage} />
                                    )}
                                    <button
                                        type="button"
                                        className={styles.deleteBtn}
                                        onClick={() => handleDelete(item)}
                                        disabled={deletingId === item.id}
                                        aria-label={`Delete ${item.description || 'media item'}`}
                                    >
                                        <Trash2 size={16} />
                                        {deletingId === item.id ? 'Removing…' : 'Delete'}
                                    </button>
                                </div>
                                <p>{item.description || 'No description'}</p>
                                {item.events?.title && <p className={styles.mediaMeta}>Event: {item.events.title} ({item.events.status})</p>}
                                {albums.length > 0 && (
                                    <label className={styles.moveRow}>
                                        <span>Album</span>
                                        <select value={item.album_id || ''} onChange={(e) => moveToAlbum(item, e.target.value)} className={styles.moveSelect}>
                                            <option value="">No album</option>
                                            {albums.map(album => <option key={album.id} value={album.id}>{album.title}</option>)}
                                        </select>
                                    </label>
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
