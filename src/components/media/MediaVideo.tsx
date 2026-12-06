import { useState } from 'react';
import { PlayCircle } from 'lucide-react';
import styles from './Media.module.css';

type Props = {
    src: string;
    className?: string;
    title?: string;
};

/**
 * Admin-uploaded video. Loads only metadata until played, shows the first frame
 * as a poster, and offers a direct link when the browser cannot decode the file
 * (for example iPhone HEVC .mov files in Chrome).
 */
export default function MediaVideo({ src, className, title }: Props) {
    const [failed, setFailed] = useState(false);
    const frameSrc = src.includes('#') ? src : `${src}#t=0.1`;

    if (failed) {
        return (
            <a href={src} target="_blank" rel="noreferrer" className={`${styles.videoFallback} ${className ?? ''}`}>
                <PlayCircle size={36} />
                <span>Open video</span>
                <small>This format can't play inline in your browser.</small>
            </a>
        );
    }

    return (
        <video
            src={frameSrc}
            className={className}
            controls
            playsInline
            preload="metadata"
            title={title}
            onError={() => setFailed(true)}
        />
    );
}
