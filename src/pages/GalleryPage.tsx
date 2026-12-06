import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Camera, CalendarDays, ImageOff, Images, Play } from 'lucide-react';
import PageHero from '@/components/PageHero';
import MediaLightbox from '@/components/media/MediaLightbox';
import MediaVideo from '@/components/media/MediaVideo';
import { fetchPublicCms } from '@/lib/public-cms';
import type { PublicAlbum, PublicMediaItem } from '@/lib/public-media';
import styles from './GalleryPage.module.css';

function formatMediaDate(date?: string | null) {
    if (!date) return null;
    return new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric' }).format(new Date(date));
}

type AlbumCard = {
    id: string;
    title: string;
    description: string | null;
    items: PublicMediaItem[];
};

export default function GalleryPage() {
    const [media, setMedia] = useState<PublicMediaItem[]>([]);
    const [albums, setAlbums] = useState<PublicAlbum[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [viewerIndex, setViewerIndex] = useState<number | null>(null);
    const [searchParams, setSearchParams] = useSearchParams();
    const activeAlbumId = searchParams.get('album');

    useEffect(() => {
        let mounted = true;
        fetchPublicCms()
            .then((data) => {
                if (!mounted) return;
                setMedia(data.media);
                setAlbums(data.albums);
                setError(null);
            })
            .catch(() => {
                if (mounted) setError('Gallery media is temporarily unavailable.');
            })
            .finally(() => {
                if (mounted) setLoading(false);
            });
        return () => {
            mounted = false;
        };
    }, []);

    const albumCards = useMemo<AlbumCard[]>(() => {
        const cards = albums
            .map((album) => ({
                id: album.id,
                title: album.title,
                description: album.description,
                items: media.filter((item) => item.album_id === album.id),
            }))
            .filter((card) => card.items.length > 0);

        // Event galleries behave like albums too, so visitors can browse them the same way.
        const eventTitles = [...new Set(media.filter((item) => !item.album_id && item.eventTitle).map((item) => item.eventTitle as string))];
        for (const title of eventTitles) {
            cards.push({
                id: `event:${title}`,
                title,
                description: 'Event gallery',
                items: media.filter((item) => !item.album_id && item.eventTitle === title),
            });
        }
        return cards;
    }, [albums, media]);

    const activeAlbum = albumCards.find((card) => card.id === activeAlbumId) ?? null;
    const visibleMedia = activeAlbum ? activeAlbum.items : media;

    const stats = useMemo(() => [
        { label: 'Photos', value: media.filter((item) => item.type === 'image').length },
        { label: 'Videos', value: media.filter((item) => item.type === 'video').length },
        { label: 'Albums', value: albumCards.length },
    ], [media, albumCards.length]);

    const selectAlbum = (id: string | null) => {
        setViewerIndex(null);
        setSearchParams(id ? { album: id } : {}, { replace: true });
    };

    return (
        <div className={styles.page}>
            <PageHero
                eyebrow="Gallery"
                title="Moments of Rise"
                description="A living archive of field moments, programme gatherings, and community impact uploaded by the African Girl Rise team."
                backgroundImage={media.find((item) => item.type === 'image')?.url || '/images/agr-photo-2.jpg'}
            />

            <section className={styles.summaryBand}>
                {stats.map((stat) => (
                    <div key={stat.label} className={styles.summaryItem}>
                        <span>{stat.value}</span>
                        <p>{stat.label}</p>
                    </div>
                ))}
            </section>

            {albumCards.length > 0 && (
                <section className={styles.albumSection} aria-label="Albums">
                    <div className={styles.sectionHeader}>
                        <div>
                            <span className="subheading">Albums</span>
                            <h2 className="heading-section">Browse by <em>collection</em>.</h2>
                        </div>
                    </div>
                    <div className={styles.albumGrid}>
                        <button
                            type="button"
                            className={`${styles.albumCard} ${!activeAlbum ? styles.albumCardActive : ''}`}
                            onClick={() => selectAlbum(null)}
                        >
                            <div className={styles.albumCover}>
                                {media.find((item) => item.type === 'image') ? (
                                    <img src={media.find((item) => item.type === 'image')!.url} alt="" loading="lazy" />
                                ) : <Images size={32} />}
                            </div>
                            <div className={styles.albumMeta}>
                                <strong>All moments</strong>
                                <span>{media.length} items</span>
                            </div>
                        </button>
                        {albumCards.map((card) => {
                            const cover = card.items.find((item) => item.type === 'image');
                            return (
                                <button
                                    key={card.id}
                                    type="button"
                                    className={`${styles.albumCard} ${activeAlbum?.id === card.id ? styles.albumCardActive : ''}`}
                                    onClick={() => selectAlbum(card.id)}
                                >
                                    <div className={styles.albumCover}>
                                        {cover ? <img src={cover.url} alt="" loading="lazy" /> : <Play size={32} />}
                                    </div>
                                    <div className={styles.albumMeta}>
                                        <strong>{card.title}</strong>
                                        <span>{card.items.length} {card.items.length === 1 ? 'item' : 'items'}</span>
                                    </div>
                                </button>
                            );
                        })}
                    </div>
                </section>
            )}

            <section className={styles.gallerySection}>
                <div className={styles.sectionHeader}>
                    <div>
                        <span className="subheading">{activeAlbum ? 'Album' : 'Uploaded Media'}</span>
                        <h2 className="heading-section">{activeAlbum ? activeAlbum.title : <>Latest from the <em>field</em>.</>}</h2>
                        {activeAlbum?.description && <p className={styles.albumDescription}>{activeAlbum.description}</p>}
                    </div>
                    <div className={styles.headerBadge}>
                        <Images size={18} />
                        <span>{visibleMedia.length} items</span>
                    </div>
                </div>

                {loading && (
                    <div className={styles.statePanel}>
                        <Camera size={28} />
                        <p>Loading gallery...</p>
                    </div>
                )}

                {!loading && error && (
                    <div className={styles.statePanel}>
                        <ImageOff size={28} />
                        <p>{error}</p>
                    </div>
                )}

                {!loading && !error && visibleMedia.length === 0 && (
                    <div className={styles.statePanel}>
                        <ImageOff size={28} />
                        <p>No uploaded public gallery media is available yet.</p>
                    </div>
                )}

                {!loading && !error && visibleMedia.length > 0 && (
                    <div className={styles.masonry}>
                        {visibleMedia.map((item, index) => {
                            const date = formatMediaDate(item.created_at);
                            return (
                                <figure key={item.id} className={styles.mediaCard}>
                                    <div className={styles.mediaFrame}>
                                        {item.type === 'video' ? (
                                            <MediaVideo src={item.url} className={styles.media} title={item.description || undefined} />
                                        ) : (
                                            <button type="button" className={styles.mediaButton} onClick={() => setViewerIndex(index)} aria-label="View full size">
                                                <img
                                                    src={item.url}
                                                    alt={item.description || item.eventTitle || 'African Girl Rise gallery image'}
                                                    className={styles.media}
                                                    loading="lazy"
                                                />
                                            </button>
                                        )}
                                        {item.eventTitle && !activeAlbum && <span className={styles.eventPill}>{item.eventTitle}</span>}
                                    </div>
                                    {(item.description || date) && (
                                        <figcaption className={styles.caption}>
                                            {item.description && <strong>{item.description}</strong>}
                                            {date && (
                                                <span>
                                                    <CalendarDays size={14} />
                                                    {date}
                                                </span>
                                            )}
                                        </figcaption>
                                    )}
                                </figure>
                            );
                        })}
                    </div>
                )}
            </section>

            <MediaLightbox items={visibleMedia} index={viewerIndex} onChange={setViewerIndex} />
        </div>
    );
}
