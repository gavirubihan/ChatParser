import React, { useRef, useMemo, forwardRef, useImperativeHandle, useEffect } from 'react';
import { VList, type VListHandle } from 'virtua';
import type { ChatMessage } from '../lib/chatParser';
import { ChatBubble } from './ChatBubble';
import type { ChatBubbleActions } from './ChatBubble';
import { getSenderColor } from '../lib/colorUtils';
import { DateSeparator } from './DateSeparator';
import { formatDate, getDayKey } from '../lib/mediaUtils';
import './ChatList.css';

// =============================================
// List Item Types
// =============================================
type ListItem =
  | { kind: 'spacer'; key: 'top-spacer' }
  | { kind: 'bottom-spacer'; key: 'bottom-spacer' }
  | { kind: 'date'; label: string; key: string }
  | { kind: 'message'; message: ChatMessage; key: string };

// =============================================
// Build Flat Item List (insert date separators + O(1) index map)
// =============================================
function buildItems(messages: ChatMessage[]): {
  items: ListItem[];
  messageIndexMap: Map<string, number>;
} {
  const items: ListItem[] = [{ kind: 'spacer', key: 'top-spacer' }];
  const messageIndexMap = new Map<string, number>();
  let lastDayKey = -1;

  for (const msg of messages) {
    const dayKey = getDayKey(msg.timestamp);
    if (dayKey !== lastDayKey) {
      items.push({ kind: 'date', label: formatDate(msg.timestamp), key: `date-${msg.id}` });
      lastDayKey = dayKey;
    }
    messageIndexMap.set(msg.id, items.length);
    items.push({ kind: 'message', message: msg, key: msg.id });
  }

  if (messages.length > 0) {
    items.push({ kind: 'bottom-spacer', key: 'bottom-spacer' });
  }

  return { items, messageIndexMap };
}

// =============================================
// Props
// =============================================
interface ChatListProps {
  messages: ChatMessage[];
  participants: string[];
  isGroup: boolean;
  myName?: string;
  searchQuery?: string;
  highlightedMessageId?: string;
  onMediaClick?: (mediaKey: string, type: string, url?: string | null) => void;
  // Message actions
  getMessageActions?: (messageId: string) => ChatBubbleActions;
  onMessageContextMenu?: (messageId: string, x: number, y: number) => void;
  // Selection mode
  selectionMode?: boolean;
  onSelectMessage?: (messageId: string) => void;
  // Pending deletions (being animated out)
  pendingDeletions?: Set<string>;
  // Already-deleted messages (rendered as zero-height to avoid VList re-layout)
  deletedIds?: Set<string>;
}

export interface ChatListHandle {
  scrollToBottom: () => void;
  scrollToMessage: (messageId: string) => void;
}

// =============================================
// Determine "own" sender heuristically
// =============================================
function inferOwnSender(participants: string[]): string {
  const youVariants = ['you', 'yo', 'ich', 'moi', 'eu'];
  for (const p of participants) {
    if (youVariants.includes(p.toLowerCase())) return p;
  }
  return participants[participants.length - 1] ?? '';
}

// =============================================
// ChatList Component
// =============================================
// Smooth-scroll only within ~3 viewports; jump instantly across huge lists
// to avoid mounting/measuring thousands of intermediate bubbles and media.
const SMOOTH_SCROLL_MAX_DISTANCE = 2400;

export const ChatList = forwardRef<ChatListHandle, ChatListProps>((
  {
    messages,
    participants,
    isGroup,
    searchQuery,
    highlightedMessageId,
    onMediaClick,
    getMessageActions,
    onMessageContextMenu,
    selectionMode,
    onSelectMessage,
    pendingDeletions,
    deletedIds,
  },
  ref
) => {
  const virtuosoRef = useRef<VListHandle>(null);
  const listContainerRef = useRef<HTMLDivElement>(null);
  const settleRafRef = useRef<number | null>(null);

  const cancelPendingSettle = () => {
    if (settleRafRef.current !== null) {
      cancelAnimationFrame(settleRafRef.current);
      settleRafRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      if (settleRafRef.current !== null) {
        cancelAnimationFrame(settleRafRef.current);
        settleRafRef.current = null;
      }
    };
  }, []);

  // Items in chronological order (oldest first, newest last = bottom)
  const { items, messageIndexMap } = useMemo(() => buildItems(messages), [messages]);
  const ownSender = useMemo(() => inferOwnSender(participants), [participants]);

  // Scroll to bottom on initial mount and keep snapped while initial layout/media settle
  useEffect(() => {
    if (messages.length === 0) return;

    const lastIdx = items.length - 1;
    virtuosoRef.current?.scrollToIndex(lastIdx, { align: 'end' });

    let active = true;
    let rafId: number | null = null;
    let mediaRafId: number | null = null;

    const snapIfNeeded = () => {
      if (!active) return;
      const h = virtuosoRef.current;
      if (!h) return;
      const remaining = h.scrollSize - (h.scrollOffset + h.viewportSize);
      if (remaining > 2) {
        h.scrollToIndex(lastIdx, { align: 'end', smooth: false });
      }
    };

    const container = listContainerRef.current;

    const cleanup = () => {
      if (!active) return;
      active = false;
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      if (mediaRafId !== null) {
        cancelAnimationFrame(mediaRafId);
        mediaRafId = null;
      }
      clearTimeout(shortTimer);
      clearTimeout(maxTimer);
      if (container) {
        container.removeEventListener('load', onMediaLoad, true);
        container.removeEventListener('touchstart', cleanup);
        container.removeEventListener('wheel', cleanup);
        container.removeEventListener('pointerdown', cleanup);
      }
    };

    const onMediaLoad = () => {
      if (!active || mediaRafId !== null) return;
      mediaRafId = requestAnimationFrame(() => {
        mediaRafId = null;
        snapIfNeeded();
      });
    };

    rafId = requestAnimationFrame(() => {
      rafId = null;
      snapIfNeeded();
    });

    const shortTimer = window.setTimeout(snapIfNeeded, 250);
    const maxTimer = window.setTimeout(cleanup, 1200);

    if (container) {
      container.addEventListener('load', onMediaLoad, true);
      container.addEventListener('touchstart', cleanup, { passive: true });
      container.addEventListener('wheel', cleanup, { passive: true });
      container.addEventListener('pointerdown', cleanup, { passive: true });
    }

    return cleanup;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // intentionally run only once on mount

  useImperativeHandle(ref, () => ({
    scrollToBottom() {
      const handle = virtuosoRef.current;
      if (!handle || items.length <= 2) return;
      cancelPendingSettle();

      const lastIdx = items.length - 1;
      const distanceToBottom = Math.max(
        0,
        handle.scrollSize - (handle.scrollOffset + handle.viewportSize)
      );

      if (distanceToBottom <= SMOOTH_SCROLL_MAX_DISTANCE) {
        handle.scrollToIndex(lastIdx, { align: 'end', smooth: true });
        return;
      }

      // Instant jump skips all intermediate virtual mounts & IDB media reads
      handle.scrollToIndex(lastIdx, { align: 'end', smooth: false });

      // Re-snap once after newly mounted bottom items report their measured heights
      settleRafRef.current = requestAnimationFrame(() => {
        settleRafRef.current = requestAnimationFrame(() => {
          settleRafRef.current = null;
          const h = virtuosoRef.current;
          if (!h) return;
          const remaining = h.scrollSize - (h.scrollOffset + h.viewportSize);
          if (remaining > 4) {
            h.scrollToIndex(lastIdx, { align: 'end', smooth: false });
          }
        });
      });
    },
    scrollToMessage(messageId: string) {
      const handle = virtuosoRef.current;
      const idx = messageIndexMap.get(messageId);
      if (!handle || idx === undefined) return;
      cancelPendingSettle();

      const targetOffset = handle.getItemOffset(idx);
      const distance = Math.abs(targetOffset - handle.scrollOffset);

      if (distance <= SMOOTH_SCROLL_MAX_DISTANCE) {
        handle.scrollToIndex(idx, { align: 'center', smooth: true });
        return;
      }

      handle.scrollToIndex(idx, { align: 'center', smooth: false });

      settleRafRef.current = requestAnimationFrame(() => {
        settleRafRef.current = null;
        const h = virtuosoRef.current;
        if (!h) return;
        const updatedOffset = h.getItemOffset(idx);
        const centerTarget = Math.max(0, updatedOffset - h.viewportSize / 2);
        if (Math.abs(centerTarget - h.scrollOffset) > 48) {
          h.scrollToIndex(idx, { align: 'center', smooth: false });
        }
      });
    },
  }), [items.length, messageIndexMap]);

  const renderItem = (item: ListItem, index: number) => {
    if (item.kind === 'spacer') {
      return <div key={item.key} style={{ height: '70px', flexShrink: 0 }} aria-hidden="true" />;
    }

    if (item.kind === 'bottom-spacer') {
      return <div key={item.key} className="chat-list__bottom-spacer" aria-hidden="true" />;
    }

    if (item.kind === 'date') {
      return <DateSeparator key={item.key} label={item.label} />;
    }


    const { message } = item;

    // Already deleted: render zero-height invisible div so VList item count stays stable
    // (avoids layout/overlap issues from item removal)
    if (deletedIds?.has(message.id) && !pendingDeletions?.has(message.id)) {
      return (
        <div
          key={message.id}
          id={`msg-${message.id}`}
          style={{ height: 0, overflow: 'hidden', margin: 0, padding: 0 }}
          aria-hidden="true"
        />
      );
    }

    const isOwn = message.sender === ownSender;

    const prevItem = items[index - 1];
    const showSender = isGroup && !isOwn && (
      prevItem?.kind === 'date' ||
      prevItem?.kind !== 'message' ||
      prevItem.message.sender !== message.sender
    );

    const bubbleActions = getMessageActions ? getMessageActions(message.id) : undefined;

    return (
      <div
        key={message.id}
        id={`msg-${message.id}`}
        className={pendingDeletions?.has(message.id) ? 'chat-bubble-wrapper--deleting' : undefined}
      >
        <ChatBubble
          message={message}
          isOwn={isOwn}
          showSender={showSender}
          isGroup={isGroup}
          searchQuery={searchQuery}
          isHighlighted={message.id === highlightedMessageId}
          onMediaClick={onMediaClick}
          senderColor={getSenderColor(message.sender)}
          actions={bubbleActions}
          onContextMenu={selectionMode ? undefined : onMessageContextMenu}
          selectionMode={selectionMode}
          onSelect={onSelectMessage}
        />
      </div>
    );
  };

  if (messages.length === 0) {
    return (
      <div className="chat-list__empty">
        <div className="chat-list__empty-icon">
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
            <line x1="8" y1="11" x2="14" y2="11" />
          </svg>
        </div>
        <p>No messages found</p>
        <p className="chat-list__empty-sub">Try adjusting your search filters or media type</p>
      </div>
    );
  }

  return (
    <div className="chat-list" ref={listContainerRef}>
      <VList
        ref={virtuosoRef}
        data={items}
        style={{ height: '100%', overflowX: 'hidden' }}
      >
        {(item, index) => renderItem(item, index)}
      </VList>
    </div>
  );
});

ChatList.displayName = 'ChatList';

// Wrap in memo so ChatList only re-renders when its props actually change.
// This prevents re-renders triggered by unrelated ChatViewer state (toasts, context menu, etc.)
export const MemoizedChatList = React.memo(ChatList) as typeof ChatList;
