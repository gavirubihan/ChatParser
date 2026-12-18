import { useState, useMemo, useCallback, useRef, useEffect, useTransition } from 'react';
import type { ChatMessage, MessageType } from '../lib/chatParser';

export interface SearchState {
  query: string;
  fromDate: string;
  toDate: string;
  type: MessageType | 'all';
}

interface IndexedMessage {
  msg: ChatMessage;
  lowerContent: string;
  ts: number;
  type: MessageType;
}

const EMPTY_SEARCH: SearchState = {
  query: '',
  fromDate: '',
  toDate: '',
  type: 'all',
};

const SEARCH_DEBOUNCE_MS = 180;

function isStateFiltered(s: SearchState): boolean {
  return s.query !== '' || s.fromDate !== '' || s.toDate !== '' || s.type !== 'all';
}

export function useSearch(messages: ChatMessage[], enabled = true) {
  const [search, setSearchState] = useState<SearchState>(EMPTY_SEARCH);
  const [committedSearch, setCommittedSearch] = useState<SearchState>(EMPTY_SEARCH);
  const [isDebouncing, setIsDebouncing] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [isOpen, setIsOpen] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);

  const debounceTimerRef = useRef<number | null>(null);
  const latestSearchRef = useRef<SearchState>(EMPTY_SEARCH);
  const prevSearchRef = useRef<SearchState>(EMPTY_SEARCH);

  useEffect(() => {
    return () => {
      if (debounceTimerRef.current !== null) {
        window.clearTimeout(debounceTimerRef.current);
      }
    };
  }, []);

  const committedFiltered = isStateFiltered(committedSearch);

  // Build search index lazily only when search is enabled or actively filtered
  const indexedMessages = useMemo<IndexedMessage[] | null>(() => {
    if (!enabled && !committedFiltered) return null;
    const len = messages.length;
    const index = new Array<IndexedMessage>(len);
    for (let i = 0; i < len; i++) {
      const msg = messages[i];
      index[i] = {
        msg,
        lowerContent: msg.content.toLowerCase(),
        ts: msg.timestamp.getTime(),
        type: msg.type,
      };
    }
    return index;
  }, [messages, enabled, committedFiltered]);

  const results = useMemo(() => {
    const q = committedSearch.query.toLowerCase().trim();
    const fromMs = committedSearch.fromDate ? new Date(committedSearch.fromDate).getTime() : null;
    const toMs = committedSearch.toDate ? new Date(committedSearch.toDate + 'T23:59:59.999').getTime() : null;
    const type = committedSearch.type;

    if (!q && fromMs === null && toMs === null && type === 'all') {
      return messages;
    }

    const matched: ChatMessage[] = [];

    if (indexedMessages) {
      for (let i = 0; i < indexedMessages.length; i++) {
        const entry = indexedMessages[i];
        if (type !== 'all' && entry.type !== type) continue;
        if (fromMs !== null && entry.ts < fromMs) continue;
        if (toMs !== null && entry.ts > toMs) continue;
        if (q && !entry.lowerContent.includes(q)) continue;
        matched.push(entry.msg);
      }
    } else {
      for (let i = 0; i < messages.length; i++) {
        const msg = messages[i];
        if (type !== 'all' && msg.type !== type) continue;
        const ts = msg.timestamp.getTime();
        if (fromMs !== null && ts < fromMs) continue;
        if (toMs !== null && ts > toMs) continue;
        if (q && !msg.content.toLowerCase().includes(q)) continue;
        matched.push(msg);
      }
    }

    return matched;
  }, [messages, indexedMessages, committedSearch]);

  const setSearch = useCallback((next: SearchState) => {
    const prev = prevSearchRef.current;
    prevSearchRef.current = next;
    latestSearchRef.current = next;
    setSearchState(next);

    if (debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }

    const onlyQueryChanged =
      next.query.trim() !== '' &&
      next.type === prev.type &&
      next.fromDate === prev.fromDate &&
      next.toDate === prev.toDate &&
      next.query !== prev.query;

    if (onlyQueryChanged) {
      setIsDebouncing(true);
      debounceTimerRef.current = window.setTimeout(() => {
        debounceTimerRef.current = null;
        setIsDebouncing(false);
        startTransition(() => {
          setCommittedSearch(next);
          setCurrentIndex(0);
        });
      }, SEARCH_DEBOUNCE_MS);
    } else {
      setIsDebouncing(false);
      startTransition(() => {
        setCommittedSearch(next);
        setCurrentIndex(0);
      });
    }
  }, []);

  const flushSearch = useCallback(() => {
    if (debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
      setIsDebouncing(false);
      const latest = latestSearchRef.current;
      startTransition(() => {
        setCommittedSearch(latest);
        setCurrentIndex(0);
      });
    }
  }, []);

  const clearSearch = useCallback(() => {
    if (debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
    latestSearchRef.current = EMPTY_SEARCH;
    prevSearchRef.current = EMPTY_SEARCH;
    setIsDebouncing(false);
    setSearchState(EMPTY_SEARCH);
    startTransition(() => {
      setCommittedSearch(EMPTY_SEARCH);
      setCurrentIndex(0);
    });
  }, []);

  const safeCurrentIndex = results.length === 0 ? 0 : Math.min(currentIndex, results.length - 1);

  const nextResult = useCallback(() => {
    if (results.length === 0) return;
    setCurrentIndex(i => (i + 1) % results.length);
  }, [results.length]);

  const prevResult = useCallback(() => {
    if (results.length === 0) return;
    setCurrentIndex(i => (i - 1 + results.length) % results.length);
  }, [results.length]);

  const hasActiveInput = isStateFiltered(search);
  const isSearching = isDebouncing || isPending;

  return {
    search,
    setSearch,
    results,
    isFiltered: committedFiltered,
    hasActiveInput,
    activeQuery: committedSearch.query,
    isSearching,
    isOpen,
    setIsOpen,
    currentIndex: safeCurrentIndex,
    setCurrentIndex,
    clearSearch,
    flushSearch,
    nextResult,
    prevResult,
  };
}
