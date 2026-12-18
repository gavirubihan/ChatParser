import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { ChatMessage } from '../lib/chatParser';
import type { ChatSession } from '../lib/storage';
import { getMediaUrl, getCachedMediaUrl, formatDateShort } from '../lib/mediaUtils';
import { getSenderColor } from '../lib/colorUtils';
import { useLicense } from '../context/licenseContextValue';
import './ChatInfoModal.css';

export interface ChatInfoModalProps {
  session: ChatSession;
  messages: ChatMessage[];
  onClose: () => void;
  onMediaClick: (mediaKey: string, type: string, url?: string | null) => void;
  onScrollToMessage: (messageId: string) => void;
}

type MainTab = 'members' | 'media';
type MediaFilter = 'photo' | 'video' | 'link' | 'sticker' | 'document' | 'audio';

interface ExtractedLink {
  key: string;
  url: string;
  host: string;
  message: ChatMessage;
}

interface MemberStat {
  name: string;
  count: number;
  percent: number;
  isOwn: boolean;
}

const YOU_VARIANTS = new Set(['you', 'yo', 'ich', 'moi', 'eu']);
const URL_PATTERN = /(?:https?:\/\/|www\.)[^\s<>"'`]+/gi;

function inferOwnSender(participants: string[]): string {
  for (const p of participants) {
    if (YOU_VARIANTS.has(p.toLowerCase())) return p;
  }
  return participants[participants.length - 1] ?? '';
}

function getDocExtBadge(fileName?: string): string {
  if (!fileName) return 'FILE';
  const dot = fileName.lastIndexOf('.');
  if (dot === -1 || dot === fileName.length - 1) return 'FILE';
  const ext = fileName.slice(dot + 1).toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (!ext) return 'FILE';
  if (ext === 'DOCX') return 'DOC';
  if (ext === 'XLSX') return 'XLS';
  if (ext === 'PPTX') return 'PPT';
  return ext.slice(0, 4);
}

// =============================================
// Lazy Grid Tile (Photos, Videos, Stickers)
// =============================================
const MediaGridTile: React.FC<{
  message: ChatMessage;
  onOpenMedia: (mediaKey: string, type: string, url?: string | null) => void;
  onJumpToMessage: (messageId: string) => void;
}> = React.memo(({ message, onOpenMedia, onJumpToMessage }) => {
  const mediaKey = message.mediaKey;
  const cached = mediaKey ? getCachedMediaUrl(mediaKey) : null;
  const [url, setUrl] = useState<string | null>(cached);
  const [loaded, setLoaded] = useState<boolean>(() => Boolean(cached) || !mediaKey);
  const tileRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!mediaKey || cached) return;
    let active = true;
    const node = tileRef.current;

    const load = () => {
      getMediaUrl(mediaKey).then((resolved) => {
        if (active) {
          setUrl(resolved);
          setLoaded(true);
        }
      });
    };

    if (!node || !('IntersectionObserver' in window)) {
      load();
      return () => {
        active = false;
      };
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          observer.disconnect();
          load();
        }
      },
      { rootMargin: '120px' }
    );
    observer.observe(node);

    return () => {
      active = false;
      observer.disconnect();
    };
  }, [mediaKey, cached]);

  const isSticker = message.type === 'sticker';
  const isVideo = message.type === 'video';
  const isGif = message.type === 'gif';

  const handleClick = () => {
    if (mediaKey && url) {
      onOpenMedia(mediaKey, message.type, url);
    } else {
      onJumpToMessage(message.id);
    }
  };

  return (
    <button
      ref={tileRef}
      type="button"
      className={`chat-info__tile${isSticker ? ' chat-info__tile--sticker' : ''}`}
      onClick={handleClick}
      aria-label={message.fileName || `View ${message.type}`}
      title={url ? message.fileName || `View ${message.type}` : 'Jump to message'}
    >
      {!loaded ? (
        <span className="chat-info__tile-skeleton" aria-hidden="true" />
      ) : !url ? (
        <span className="chat-info__tile-fallback">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            {isVideo ? (
              <>
                <polygon points="23 7 16 12 23 17 23 7" />
                <rect x="1" y="5" width="15" height="14" rx="2" ry="2" />
              </>
            ) : (
              <>
                <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                <circle cx="8.5" cy="8.5" r="1.5" />
                <polyline points="21 15 16 10 5 21" />
              </>
            )}
          </svg>
        </span>
      ) : isVideo ? (
        <>
          <video src={url} preload="metadata" muted playsInline className="chat-info__tile-media" />
          <span className="chat-info__tile-play" aria-hidden="true">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
              <polygon points="6 4 20 12 6 20 6 4" />
            </svg>
          </span>
        </>
      ) : (
        <>
          <img
            src={url}
            alt={message.fileName || message.type}
            loading="lazy"
            decoding="async"
            className={isSticker ? 'chat-info__tile-sticker' : 'chat-info__tile-media'}
          />
          {isGif && <span className="chat-info__tile-gif">GIF</span>}
        </>
      )}
    </button>
  );
});
MediaGridTile.displayName = 'MediaGridTile';

// =============================================
// Document Row
// =============================================
const DocumentRow: React.FC<{
  message: ChatMessage;
  onJumpToMessage: (messageId: string) => void;
}> = React.memo(({ message, onJumpToMessage }) => {
  const [downloading, setDownloading] = useState(false);
  const ext = getDocExtBadge(message.fileName);
  const label = message.fileName || 'Document';

  const handleDownload = async () => {
    if (!message.mediaKey || downloading) return;
    setDownloading(true);
    try {
      const url = getCachedMediaUrl(message.mediaKey) ?? (await getMediaUrl(message.mediaKey));
      if (!url) return;
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = label;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="chat-info__row">
      <div className="chat-info__ext-badge" aria-hidden="true">
        {ext}
      </div>
      <div className="chat-info__row-main">
        <div className="chat-info__row-title" title={label}>{label}</div>
        <div className="chat-info__row-meta" data-clarity-mask="true">
          {message.sender} · {formatDateShort(message.timestamp)}
        </div>
      </div>
      <div className="chat-info__row-actions">
        {message.mediaKey && (
          <button
            type="button"
            className="chat-info__row-btn"
            onClick={handleDownload}
            disabled={downloading}
            aria-label={`Download ${label}`}
            title="Download"
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="7 10 12 15 17 10" />
              <line x1="12" y1="15" x2="12" y2="3" />
            </svg>
          </button>
        )}
        <button
          type="button"
          className="chat-info__row-btn"
          onClick={() => onJumpToMessage(message.id)}
          aria-label="Jump to message"
          title="Jump to message"
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="5" y1="12" x2="19" y2="12" />
            <polyline points="12 5 19 12 12 19" />
          </svg>
        </button>
      </div>
    </div>
  );
});
DocumentRow.displayName = 'DocumentRow';

// =============================================
// Audio Row (on-demand load)
// =============================================
const AudioRow: React.FC<{
  message: ChatMessage;
  onJumpToMessage: (messageId: string) => void;
}> = React.memo(({ message, onJumpToMessage }) => {
  const cached = message.mediaKey ? getCachedMediaUrl(message.mediaKey) : null;
  const [audioUrl, setAudioUrl] = useState<string | null>(cached);
  const [loading, setLoading] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  const label = message.fileName || 'Voice message';

  const handleLoadAudio = async () => {
    if (!message.mediaKey) {
      setUnavailable(true);
      return;
    }
    setLoading(true);
    try {
      const resolved = await getMediaUrl(message.mediaKey);
      if (resolved) {
        setAudioUrl(resolved);
      } else {
        setUnavailable(true);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="chat-info__row chat-info__row--audio">
      <div className="chat-info__audio-top">
        <div className="chat-info__type-badge" aria-hidden="true">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 18V5l12-2v13" />
            <circle cx="6" cy="18" r="3" />
            <circle cx="18" cy="16" r="3" />
          </svg>
        </div>
        <div className="chat-info__row-main">
          <div className="chat-info__row-title" title={label}>{label}</div>
          <div className="chat-info__row-meta" data-clarity-mask="true">
            {message.sender} · {formatDateShort(message.timestamp)}
          </div>
        </div>
        <div className="chat-info__row-actions">
          {!audioUrl && (
            <button
              type="button"
              className="chat-info__play-pill"
              onClick={handleLoadAudio}
              disabled={loading || unavailable || !message.mediaKey}
            >
              {unavailable || !message.mediaKey ? 'Unavailable' : loading ? 'Loading…' : 'Play'}
            </button>
          )}
          <button
            type="button"
            className="chat-info__row-btn"
            onClick={() => onJumpToMessage(message.id)}
            aria-label="Jump to message"
            title="Jump to message"
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="5" y1="12" x2="19" y2="12" />
              <polyline points="12 5 19 12 12 19" />
            </svg>
          </button>
        </div>
      </div>
      {audioUrl && (
        <audio src={audioUrl} controls autoPlay={!cached} className="chat-info__audio-player" />
      )}
    </div>
  );
});
AudioRow.displayName = 'AudioRow';

// =============================================
// Link Row
// =============================================
const LinkRow: React.FC<{
  item: ExtractedLink;
  onJumpToMessage: (messageId: string) => void;
}> = React.memo(({ item, onJumpToMessage }) => (
  <div className="chat-info__row">
    <div className="chat-info__type-badge" aria-hidden="true">
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
        <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
      </svg>
    </div>
    <div className="chat-info__row-main">
      <div className="chat-info__row-host">{item.host}</div>
      <a
        href={item.url}
        target="_blank"
        rel="noopener noreferrer"
        className="chat-info__row-link"
        data-clarity-mask="true"
      >
        {item.url}
      </a>
      <div className="chat-info__row-meta" data-clarity-mask="true">
        {item.message.sender} · {formatDateShort(item.message.timestamp)}
      </div>
    </div>
    <div className="chat-info__row-actions">
      <button
        type="button"
        className="chat-info__row-btn"
        onClick={() => onJumpToMessage(item.message.id)}
        aria-label="Jump to message"
        title="Jump to message"
      >
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <line x1="5" y1="12" x2="19" y2="12" />
          <polyline points="12 5 19 12 12 19" />
        </svg>
      </button>
    </div>
  </div>
));
LinkRow.displayName = 'LinkRow';

// =============================================
// Main ChatInfoModal
// =============================================
export const ChatInfoModal: React.FC<ChatInfoModalProps> = ({
  session,
  messages,
  onClose,
  onMediaClick,
  onScrollToMessage,
}) => {
  const { isPro, openPaywall } = useLicense();
  const [activeTab, setActiveTab] = useState<MainTab>('members');
  const [mediaFilter, setMediaFilter] = useState<MediaFilter>('photo');
  const [memberQuery, setMemberQuery] = useState('');
  const [visibleCount, setVisibleCount] = useState(60);
  const modalRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    modalRef.current?.focus();

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        // Close MediaViewer or PaywallModal first if open above ChatInfoModal
        if (document.querySelector('.media-viewer, .paywall')) return;
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKey);
    };
  }, [onClose]);

  const {
    memberStats,
    maxMemberCount,
    firstDate,
    lastDate,
    photos,
    videos,
    links,
    stickers,
    documents,
    audios,
    totalMediaCount,
  } = useMemo(() => {
    const own = inferOwnSender(session.participants);
    const counts = new Map<string, number>();
    for (const p of session.participants) {
      counts.set(p, 0);
    }

    const photoList: ChatMessage[] = [];
    const videoList: ChatMessage[] = [];
    const stickerList: ChatMessage[] = [];
    const documentList: ChatMessage[] = [];
    const audioList: ChatMessage[] = [];
    const linkList: ExtractedLink[] = [];

    let totalNonSystem = 0;
    let earliest: Date | null = null;
    let latest: Date | null = null;

    for (const msg of messages) {
      if (!earliest || msg.timestamp < earliest) earliest = msg.timestamp;
      if (!latest || msg.timestamp > latest) latest = msg.timestamp;

      if (msg.type === 'system') continue;
      totalNonSystem++;
      counts.set(msg.sender, (counts.get(msg.sender) ?? 0) + 1);

      if (msg.type === 'image' || msg.type === 'gif') {
        photoList.push(msg);
      } else if (msg.type === 'video') {
        videoList.push(msg);
      } else if (msg.type === 'sticker') {
        stickerList.push(msg);
      } else if (msg.type === 'document') {
        documentList.push(msg);
      } else if (msg.type === 'audio') {
        audioList.push(msg);
      }

      if (msg.type !== 'deleted' && msg.type !== 'omitted' && msg.content) {
        const matches = msg.content.match(URL_PATTERN);
        if (matches) {
          matches.forEach((raw, linkIdx) => {
            const cleaned = raw.replace(/[.,;:!?)\]]+$/, '');
            if (!cleaned) return;
            const href = /^https?:\/\//i.test(cleaned) ? cleaned : `https://${cleaned}`;
            let host = cleaned;
            try {
              host = new URL(href).hostname.replace(/^www\./i, '');
            } catch {
              host = cleaned.replace(/^https?:\/\//i, '').split('/')[0] || cleaned;
            }
            linkList.push({
              key: `${msg.id}-link-${linkIdx}`,
              url: href,
              host,
              message: msg,
            });
          });
        }
      }
    }

    const stats: MemberStat[] = Array.from(counts.entries())
      .map(([name, count]) => ({
        name,
        count,
        percent: totalNonSystem > 0 ? Math.round((count / totalNonSystem) * 100) : 0,
        isOwn: name === own,
      }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));

    const maxCount = stats[0]?.count || 1;

    photoList.reverse();
    videoList.reverse();
    stickerList.reverse();
    documentList.reverse();
    audioList.reverse();
    linkList.reverse();

    return {
      memberStats: stats,
      maxMemberCount: maxCount,
      firstDate: earliest,
      lastDate: latest,
      photos: photoList,
      videos: videoList,
      links: linkList,
      stickers: stickerList,
      documents: documentList,
      audios: audioList,
      totalMediaCount:
        photoList.length +
        videoList.length +
        linkList.length +
        stickerList.length +
        documentList.length +
        audioList.length,
    };
  }, [messages, session.participants]);

  const filteredMembers = useMemo(() => {
    const q = memberQuery.trim().toLowerCase();
    if (!q) return memberStats;
    return memberStats.filter((m) => m.name.toLowerCase().includes(q));
  }, [memberStats, memberQuery]);

  const handleJump = (messageId: string) => {
    onScrollToMessage(messageId);
    onClose();
  };

  const handleSelectFilter = (next: MediaFilter) => {
    setMediaFilter(next);
    setVisibleCount(next === 'photo' || next === 'video' || next === 'sticker' ? 60 : 40);
  };

  const filterChips: {
    id: MediaFilter;
    label: string;
    count: number;
    icon: React.ReactNode;
  }[] = [
    {
      id: 'photo',
      label: 'Photos',
      count: photos.length,
      icon: (
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
          <circle cx="8.5" cy="8.5" r="1.5" />
          <polyline points="21 15 16 10 5 21" />
        </svg>
      ),
    },
    {
      id: 'video',
      label: 'Videos',
      count: videos.length,
      icon: (
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <polygon points="23 7 16 12 23 17 23 7" />
          <rect x="1" y="5" width="15" height="14" rx="2" ry="2" />
        </svg>
      ),
    },
    {
      id: 'link',
      label: 'Links',
      count: links.length,
      icon: (
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
          <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
        </svg>
      ),
    },
    {
      id: 'sticker',
      label: 'Stickers',
      count: stickers.length,
      icon: (
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="10" />
          <path d="M8 14s1.5 2 4 2 4-2 4-2" />
          <line x1="9" y1="9" x2="9.01" y2="9" />
          <line x1="15" y1="9" x2="15.01" y2="9" />
        </svg>
      ),
    },
    {
      id: 'document',
      label: 'Documents',
      count: documents.length,
      icon: (
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <polyline points="14 2 14 8 20 8" />
        </svg>
      ),
    },
    {
      id: 'audio',
      label: 'Audio',
      count: audios.length,
      icon: (
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M9 18V5l12-2v13" />
          <circle cx="6" cy="18" r="3" />
          <circle cx="18" cy="16" r="3" />
        </svg>
      ),
    },
  ];

  const activeItemsCount =
    mediaFilter === 'photo'
      ? photos.length
      : mediaFilter === 'video'
        ? videos.length
        : mediaFilter === 'link'
          ? links.length
          : mediaFilter === 'sticker'
            ? stickers.length
            : mediaFilter === 'document'
              ? documents.length
              : audios.length;

  const remaining = Math.max(0, activeItemsCount - visibleCount);
  const pageIncrement = mediaFilter === 'photo' || mediaFilter === 'video' || mediaFilter === 'sticker' ? 60 : 40;

  return (
    <div
      className="chat-info__overlay"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="chat-info-title"
      data-clarity-mask="true"
    >
      <div
        ref={modalRef}
        tabIndex={-1}
        className="chat-info__modal"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Hero Info */}
        <div className="chat-info__hero">
          <button
            type="button"
            className="chat-info__close"
            onClick={onClose}
            aria-label="Close chat info"
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>

          <div
            className="chat-info__avatar"
            style={{
              background: `linear-gradient(135deg, ${getSenderColor(session.name)}, ${getSenderColor(session.name + 'x')})`,
            }}
            aria-hidden="true"
          >
            {session.isGroup ? (
              <svg width="30" height="30" viewBox="0 0 24 24" fill="white">
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                <path d="M16 3.13a4 4 0 0 1 0 7.75" />
              </svg>
            ) : (
              session.name.charAt(0).toUpperCase()
            )}
          </div>

          <h2 id="chat-info-title" className="chat-info__name" data-clarity-mask="true">
            {session.name}
          </h2>

          <p className="chat-info__stats">
            <span>{messages.length.toLocaleString()} messages</span>
            <span aria-hidden="true">·</span>
            <span>{session.isGroup ? `${memberStats.length} members` : 'Direct chat'}</span>
            {firstDate && lastDate && (
              <>
                <span aria-hidden="true">·</span>
                <span>{formatDateShort(firstDate)} – {formatDateShort(lastDate)}</span>
              </>
            )}
          </p>
        </div>

        {/* 2 Primary Tabs */}
        <div className="chat-info__tabs" role="tablist" aria-label="Chat details">
          <button
            type="button"
            role="tab"
            id="chat-info-tab-members"
            aria-selected={activeTab === 'members'}
            aria-controls="chat-info-panel-members"
            className={`chat-info__tab${activeTab === 'members' ? ' is-active' : ''}`}
            onClick={() => setActiveTab('members')}
          >
            <span>Members</span>
            <span className="chat-info__tab-count">{memberStats.length}</span>
          </button>

          <button
            type="button"
            role="tab"
            id="chat-info-tab-media"
            aria-selected={activeTab === 'media'}
            aria-controls="chat-info-panel-media"
            className={`chat-info__tab${activeTab === 'media' ? ' is-active' : ''}`}
            onClick={() => setActiveTab('media')}
          >
            <span>Media</span>
            <span className="chat-info__tab-count">{totalMediaCount.toLocaleString()}</span>
            {!isPro && <span className="chat-info__pro-pill">PRO</span>}
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="chat-info__content">
          {activeTab === 'members' ? (
            <div
              id="chat-info-panel-members"
              role="tabpanel"
              aria-labelledby="chat-info-tab-members"
              className="chat-info__panel"
            >
              {memberStats.length > 6 && (
                <div className="chat-info__search">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                    <circle cx="11" cy="11" r="8" />
                    <path d="m21 21-4.35-4.35" />
                  </svg>
                  <input
                    type="search"
                    value={memberQuery}
                    onChange={(e) => setMemberQuery(e.target.value)}
                    placeholder="Search members…"
                    aria-label="Search members"
                  />
                </div>
              )}

              {filteredMembers.length === 0 ? (
                <div className="chat-info__empty">
                  <p>No members match &ldquo;{memberQuery}&rdquo;</p>
                </div>
              ) : (
                <ul className="chat-info__members">
                  {filteredMembers.map((member) => {
                    const barPct = Math.max(4, Math.round((member.count / maxMemberCount) * 100));
                    const color = getSenderColor(member.name);
                    return (
                      <li key={member.name} className="chat-info__member">
                        <div
                          className="chat-info__member-avatar"
                          style={{ background: color }}
                          aria-hidden="true"
                        >
                          {member.name.charAt(0).toUpperCase()}
                        </div>
                        <div className="chat-info__member-info">
                          <div className="chat-info__member-top">
                            <span className="chat-info__member-name" data-clarity-mask="true">
                              {member.name}
                            </span>
                            {member.isOwn && <span className="chat-info__you-tag">You</span>}
                          </div>
                          <div className="chat-info__member-bar-wrap" aria-hidden="true">
                            <div
                              className="chat-info__member-bar"
                              style={{ width: `${barPct}%`, background: color }}
                            />
                          </div>
                        </div>
                        <div className="chat-info__member-metrics">
                          <strong>{member.count.toLocaleString()}</strong>
                          <span>{member.percent}%</span>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          ) : (
            <div
              id="chat-info-panel-media"
              role="tabpanel"
              aria-labelledby="chat-info-tab-media"
              className="chat-info__panel chat-info__panel--media"
            >
              {!isPro ? (
                <div className="chat-info__pro-gate">
                  <div className="chat-info__pro-gate-icon" aria-hidden="true">
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                    </svg>
                  </div>
                  <h3 className="chat-info__pro-gate-title">Browse all chat media with Pro</h3>
                  <p className="chat-info__pro-gate-desc">
                    Filter every photo, video, link, sticker, document, and voice note in one organized gallery — included with a 1-month ($1.49) or 1-year ($14.99) one-time Pro pass.
                  </p>
                  <div className="chat-info__pro-stats" aria-label="Media summary in this chat">
                    {filterChips.map((chip) => (
                      <span key={chip.id} className="chat-info__pro-stat">
                        {chip.icon}
                        <span>{chip.label}</span>
                        <strong>{chip.count.toLocaleString()}</strong>
                      </span>
                    ))}
                  </div>
                  <button
                    type="button"
                    className="chat-info__pro-cta"
                    onClick={() => openPaywall()}
                  >
                    Unlock with Pro — from $1.49
                  </button>
                  <button
                    type="button"
                    className="chat-info__pro-redeem"
                    onClick={() => openPaywall()}
                  >
                    Already have a key? Redeem
                  </button>
                </div>
              ) : (
                <>
                  {/* 6-Category Filter Chips */}
                  <div className="chat-info__filters" role="radiogroup" aria-label="Filter media type">
                    {filterChips.map((chip) => {
                      const active = mediaFilter === chip.id;
                      return (
                        <button
                          key={chip.id}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          className={`chat-info__filter-chip${active ? ' is-active' : ''}`}
                          onClick={() => handleSelectFilter(chip.id)}
                        >
                          {chip.icon}
                          <span>{chip.label}</span>
                          <span className="chat-info__filter-count">{chip.count}</span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="chat-info__media-body">
                    {activeItemsCount === 0 ? (
                      <div className="chat-info__empty">
                        <p>No {filterChips.find((c) => c.id === mediaFilter)?.label.toLowerCase()} in this chat.</p>
                      </div>
                    ) : mediaFilter === 'photo' ? (
                      <div className="chat-info__grid chat-info__grid--media">
                        {photos.slice(0, visibleCount).map((msg) => (
                          <MediaGridTile
                            key={msg.id}
                            message={msg}
                            onOpenMedia={onMediaClick}
                            onJumpToMessage={handleJump}
                          />
                        ))}
                      </div>
                    ) : mediaFilter === 'video' ? (
                      <div className="chat-info__grid chat-info__grid--media">
                        {videos.slice(0, visibleCount).map((msg) => (
                          <MediaGridTile
                            key={msg.id}
                            message={msg}
                            onOpenMedia={onMediaClick}
                            onJumpToMessage={handleJump}
                          />
                        ))}
                      </div>
                    ) : mediaFilter === 'sticker' ? (
                      <div className="chat-info__grid chat-info__grid--stickers">
                        {stickers.slice(0, visibleCount).map((msg) => (
                          <MediaGridTile
                            key={msg.id}
                            message={msg}
                            onOpenMedia={onMediaClick}
                            onJumpToMessage={handleJump}
                          />
                        ))}
                      </div>
                    ) : mediaFilter === 'document' ? (
                      <div className="chat-info__list">
                        {documents.slice(0, visibleCount).map((msg) => (
                          <DocumentRow key={msg.id} message={msg} onJumpToMessage={handleJump} />
                        ))}
                      </div>
                    ) : mediaFilter === 'audio' ? (
                      <div className="chat-info__list">
                        {audios.slice(0, visibleCount).map((msg) => (
                          <AudioRow key={msg.id} message={msg} onJumpToMessage={handleJump} />
                        ))}
                      </div>
                    ) : (
                      <div className="chat-info__list">
                        {links.slice(0, visibleCount).map((item) => (
                          <LinkRow key={item.key} item={item} onJumpToMessage={handleJump} />
                        ))}
                      </div>
                    )}

                    {remaining > 0 && (
                      <button
                        type="button"
                        className="chat-info__load-more"
                        onClick={() => setVisibleCount((c) => c + pageIncrement)}
                      >
                        Load more ({remaining.toLocaleString()} remaining)
                      </button>
                    )}
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
