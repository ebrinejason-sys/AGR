import { lazy, Suspense, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, Heart, Home, Scale, Users } from 'lucide-react';
import { motion } from 'framer-motion';
import styles from './HomePage.module.css';
import AnimatedCounter from '@/components/AnimatedCounter';
import EmpowerSlogan from '@/components/EmpowerSlogan';
import MediaLightbox from '@/components/media/MediaLightbox';
import MediaVideo from '@/components/media/MediaVideo';
import { fetchPublicCms } from '@/lib/public-cms';
import type { PublicMediaItem } from '@/lib/public-media';

const DonationModal = lazy(() => import('@/components/DonationModal'));

type PublicMedia = PublicMediaItem;

type MarqueeImage = { src: string; alt: string };

const FALLBACK_ROW_A: MarqueeImage[] = [
    { src: '/images/agr-photo-1.jpg', alt: 'Girls in Rise Sanctuary' },
    { src: '/images/agr-photo-3.jpg', alt: 'Educational support session' },
    { src: '/images/about-us.jpg', alt: 'About African Girl Rise' },
    { src: '/images/program-3.jpg', alt: 'Program in action' },
];
const FALLBACK_ROW_B: MarqueeImage[] = [
    { src: '/images/agr-photo-2.jpg', alt: 'Community gathering' },
    { src: '/images/agr-photo-4.jpg', alt: 'Mentorship programme' },
    { src: '/images/worthy-dream.jpg', alt: 'A worthy dream' },
    { src: '/images/hero-bg.jpg', alt: 'Girls rising' },
];

/** Repeat a row until it is long enough to fill wide screens, then double it for a seamless loop. */
function loopRow(row: MarqueeImage[]): MarqueeImage[] {
    if (row.length === 0) return [];
    const filled: MarqueeImage[] = [];
    while (filled.length < 6) filled.push(...row);
    return [...filled, ...filled];
}

/**
 * Home page imagery comes from the admin's latest uploads. The bundled stock
 * photos are only used before anything has been uploaded.
 */
function buildMarqueeRows(images: PublicMedia[]): [MarqueeImage[], MarqueeImage[]] {
    if (images.length === 0) return [FALLBACK_ROW_A, FALLBACK_ROW_B];
    const latest = images.slice(0, 16).map((item) => ({ src: item.url, alt: item.description || 'African Girl Rise moment' }));
    if (latest.length < 4) return [latest, [...latest].reverse()];
    return [latest.filter((_, i) => i % 2 === 0), latest.filter((_, i) => i % 2 === 1)];
}

const impactStats = [
    {
        label: 'Girls reached',
        value: 56000,
        suffix: '+',
        desc: 'Direct support delivered through local mentoring, school retention, and emergency response.',
        color: 'Pink',
        continuous: true,
    },
    {
        label: 'Safe spaces active',
        value: 12,
        suffix: '+',
        desc: 'Trusted, school-linked sanctuaries where girls can be heard, protected, and referred quickly.',
        color: 'Cyan',
        continuous: false,
    },
    {
        label: 'Girls at risk',
        value: 4,
        suffix: ' in 10',
        desc: 'Too many girls still leave school early. Our work is designed to interrupt that pattern.',
        color: 'Mono',
        continuous: false,
    },
] as const;

const programCards = [
    {
        title: 'Rise Sanctuaries',
        number: '01',
        description: 'School-linked safe spaces with trusted adults, emotional support, and practical follow-up.',
        href: '/programs/rise-rooms',
        Icon: Home,
        tone: 'pink',
    },
    {
        title: 'Education Support',
        number: '02',
        description: 'Retention support, materials, and interventions that keep girls learning with dignity.',
        href: '/programs/academic-rescue',
        Icon: BookOpen,
        tone: 'cyan',
    },
    {
        title: 'Legal Advocacy',
        number: '03',
        description: 'Rights awareness, case response, and direct advocacy when safety and access are under threat.',
        href: '/legal-advocacy',
        Icon: Scale,
        tone: 'mono',
    },
    {
        title: 'Rise Brothers',
        number: '04',
        description: 'Boys and young men learning empathy, accountability, and practical allyship.',
        href: '/programs/rise-brothers',
        Icon: Users,
        tone: 'pink',
    },
] as const;

const trustStrip = [
    'Girl-led responses',
    'School retention',
    'Community advocacy',
    'Protection pathways',
    'Emergency support',
    'Mentorship that lasts',
];

export default function HomePage() {
    const [isDonationModalOpen, setIsDonationModalOpen] = useState(false);
    const [media, setMedia] = useState<PublicMedia[]>([]);
    const [viewerIndex, setViewerIndex] = useState<number | null>(null);
    const uploadedImages = media.filter((item) => item.type === 'image');
    const recentMedia = media.slice(0, 6);
    const [marqueeRowA, marqueeRowB] = buildMarqueeRows(uploadedImages);
    const heroImage = uploadedImages[0];

    useEffect(() => {
        let mounted = true;

        fetchPublicCms()
            .then((data) => {
                if (!mounted) return;
                setMedia(data.media);
            })
            .catch(() => {
                if (mounted) setMedia([]);
            });

        return () => {
            mounted = false;
        };
    }, []);

    return (
        <div className={styles.page}>
            <section className={styles.heroSection}>
                <div className={styles.heroBackdropVeil} />
                <div className={styles.heroGlowPink} />
                <div className={styles.heroGlowCyan} />

                <div className={styles.heroGrid}>
                    <motion.div className={styles.heroCopy} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.65 }}>
                        <div className={styles.heroEyebrow}>African Girl Rise · Uganda</div>
                        <EmpowerSlogan variant="hero" />
                        <p className={styles.heroText}>
                            We empower girls with mental health support, practical entrepreneurship, and skills development while keeping vulnerable girls in school to break cycles of poverty and transform communities.
                        </p>

                        <div className={styles.heroActions}>
                            <button type="button" className="btn-premium" onClick={() => setIsDonationModalOpen(true)}>
                                Support Her Rise <Heart size={18} />
                            </button>
                            <Link to="/programs" className="btn-glass">
                                Explore Programs <ArrowRight size={18} />
                            </Link>
                        </div>

                        <div className={styles.heroMetaRow}>
                            <div className={styles.heroMetaCard}>
                                <span className={styles.heroMetaValue}>56K+</span>
                                <span className={styles.heroMetaLabel}>girls reached through school and community support</span>
                            </div>
                            <div className={styles.heroMetaCard}>
                                <span className={styles.heroMetaValue}>12+</span>
                                <span className={styles.heroMetaLabel}>active sanctuaries and support points</span>
                            </div>
                        </div>
                    </motion.div>

                    <motion.aside
                        className={styles.heroPanel}
                        initial={{ opacity: 0, y: 24 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.16, duration: 0.65 }}
                    >
                        <div className={styles.heroPanelTop}>
                            <span className={styles.panelLabel}>Field snapshot</span>
                            <span className={styles.panelBadge}>Girl-led, community-rooted</span>
                        </div>

                        <img
                            src={heroImage?.url || '/images/agr-photo-2.jpg'}
                            alt={heroImage?.description || 'African Girl Rise community gathering'}
                            className={styles.heroImage}
                        />

                        <div className={styles.heroPanelBody}>
                            <h2 className={styles.heroPanelTitle}>A modern protection network for girls who cannot afford to be missed.</h2>
                            <p className={styles.heroPanelText}>
                                African Girl Rise combines safety, education, legal advocacy, and community accountability into one responsive system.
                            </p>
                        </div>
                    </motion.aside>
                </div>
            </section>

            <section className={styles.stripSection}>
                <div className={styles.stripTrack}>
                    {[...trustStrip, ...trustStrip].map((item, index) => (
                        <span key={`${item}-${index}`} className={styles.stripItem}>
                            {item}
                        </span>
                    ))}
                </div>
            </section>

            <motion.section className={styles.statsSection} initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} transition={{ duration: 0.55 }} viewport={{ once: true, amount: 0.22 }}>
                <div className={styles.sectionIntroRow}>
                    <div>
                        <span className="subheading">Impact</span>
                        <h2 className="heading-section">Numbers with <em>consequence</em>.</h2>
                    </div>
                    <p className={styles.sectionTextCompact}>
                        Every figure represents girls who stayed in class, found support, or accessed advocacy when it counted.
                    </p>
                </div>

                <div className={styles.statsGrid}>
                    {impactStats.map((stat, index) => (
                        <motion.article
                            key={stat.label}
                            className={`${styles.statCard} ${styles[`statCard${stat.color}`]}`}
                            initial={{ opacity: 0, y: 14 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.45, delay: index * 0.1 }}
                            viewport={{ once: true, amount: 0.35 }}
                        >
                            <span className={styles.statValue}>
                                <AnimatedCounter target={stat.value} suffix={stat.suffix} continuous={stat.continuous} />
                            </span>
                            <h3 className={styles.statLabel}>{stat.label}</h3>
                            <p className={styles.statDescription}>{stat.desc}</p>
                        </motion.article>
                    ))}
                </div>
            </motion.section>

            {/* ─── Image Marquee: latest admin uploads ─── */}
            <section className={styles.imageMarqueeSection} aria-hidden="true">
                <div className={styles.imageMarqueeTrack}>
                    {loopRow(marqueeRowA).map((img, i) => (
                        <div key={`a-${i}`} className={styles.imageMarqueeItem}>
                            <img src={img.src} alt={img.alt} loading="lazy" />
                        </div>
                    ))}
                </div>
                <div className={`${styles.imageMarqueeTrack} ${styles.imageMarqueeTrackReverse}`}>
                    {loopRow(marqueeRowB).map((img, i) => (
                        <div key={`b-${i}`} className={styles.imageMarqueeItem}>
                            <img src={img.src} alt={img.alt} loading="lazy" />
                        </div>
                    ))}
                </div>
            </section>

            {recentMedia.length > 0 && (
                <motion.section className={styles.gallerySection} initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} transition={{ duration: 0.55 }} viewport={{ once: true, amount: 0.18 }}>
                    <div className={styles.sectionIntroRow}>
                        <div>
                            <span className="subheading">Gallery</span>
                            <h2 className="heading-section">Recent moments from the <em>field</em>.</h2>
                        </div>
                        <Link to="/gallery" className={styles.inlineAction}>
                            View gallery <ArrowRight size={16} />
                        </Link>
                    </div>
                    <div className={styles.galleryGrid}>
                        {recentMedia.map((item, index) => (
                            <figure key={item.id} className={styles.galleryItem}>
                                {item.type === 'video' ? (
                                    <MediaVideo src={item.url} className={styles.galleryMedia} />
                                ) : (
                                    <button type="button" className={styles.galleryButton} onClick={() => setViewerIndex(index)} aria-label="View full size">
                                        <img src={item.url} alt={item.description || 'African Girl Rise gallery moment'} className={styles.galleryMedia} loading="lazy" />
                                    </button>
                                )}
                                {item.description && <figcaption>{item.description}</figcaption>}
                            </figure>
                        ))}
                    </div>
                    <MediaLightbox items={recentMedia} index={viewerIndex} onChange={setViewerIndex} />
                </motion.section>
            )}

            <motion.section className={styles.programsSection} initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} transition={{ duration: 0.55 }} viewport={{ once: true, amount: 0.2 }}>
                <div className={styles.sectionIntroRow}>
                    <div>
                        <span className="subheading">Programs</span>
                        <h2 className="heading-section">Four pathways. <em>One clear mission.</em></h2>
                    </div>
                    <Link to="/programs" className={styles.inlineAction}>
                        View all programs <ArrowRight size={16} />
                    </Link>
                </div>

                <div className={styles.programGrid}>
                    {programCards.map(({ title, number, description, href, Icon, tone }, index) => (
                        <motion.div
                            key={title}
                            initial={{ opacity: 0, y: 14 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.45, delay: index * 0.08 }}
                            viewport={{ once: true, amount: 0.25 }}
                        >
                            <Link to={href} className={`${styles.programCard} ${styles[`programCard${tone}`]}`}>
                            <div className={styles.programHeader}>
                                <span className={styles.programNumber}>{number}</span>
                                <span className={styles.programIcon}><Icon size={20} /></span>
                            </div>
                            <h3 className={styles.programTitle}>{title}</h3>
                            <p className={styles.programDescription}>{description}</p>
                            <span className={styles.programLink}>Explore <ArrowRight size={16} /></span>
                            </Link>
                        </motion.div>
                    ))}
                </div>
            </motion.section>

            <section className={styles.featureSection}>
                <div className={styles.featureCopy}>
                    <span className="subheading">Built for trust</span>
                    <h2 className="heading-section">Professional enough for partners. <em>Human enough for the girls we serve.</em></h2>
                    <p className={styles.sectionText}>
                        African Girl Rise operates with transparency, measurable outcomes, and an unshakeable commitment to the communities we serve. Every program is designed to meet girls where they are — and carry them further than the world said they could go.
                    </p>
                    <div className={styles.featureList}>
                        <div className={styles.featureItem}>Safe spaces where girls can heal, learn, and lead without fear</div>
                        <div className={styles.featureItem}>Education pathways that reach girls who have been left behind by the system</div>
                        <div className={styles.featureItem}>Legal and mental health support anchored in dignity, not charity</div>
                    </div>
                </div>
            </section>

            <motion.section className={styles.ctaSection} initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} transition={{ duration: 0.55 }} viewport={{ once: true, amount: 0.2 }}>
                <motion.div className={styles.ctaCard} whileHover={{ y: -2 }} transition={{ duration: 0.2 }}>
                    <div>
                        <span className="subheading">Take action</span>
                        <h2 className={styles.ctaTitle}>Fund the next safe space, school return, or emergency intervention.</h2>
                        <p className={styles.ctaText}>
                            Your support can move directly into fees, materials, referrals, response, and the daily work of making girls harder to ignore.
                        </p>
                    </div>
                    <div className={styles.ctaActions}>
                        <button type="button" className="btn-premium" onClick={() => setIsDonationModalOpen(true)}>
                            Donate now <Heart size={18} />
                        </button>
                        <Link to="/contact/partner" className="btn-glass">Partner with us</Link>
                    </div>
                </motion.div>
            </motion.section>

            {isDonationModalOpen && (
                <Suspense fallback={null}>
                    <DonationModal isOpen={isDonationModalOpen} onClose={() => setIsDonationModalOpen(false)} />
                </Suspense>
            )}
        </div>
    );
}
