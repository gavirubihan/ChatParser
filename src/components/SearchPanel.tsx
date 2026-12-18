import React, { useEffect, useRef, useState } from 'react';
import type { SearchState } from '../hooks/useSearch';
import type { MessageType } from '../lib/chatParser';
import './SearchPanel.css';

interface SearchPanelProps {
  search: SearchState;
  onSearchChange: (s: SearchState) => void;
  resultCount: number;
  currentIndex: number;
  isFiltered: boolean;
  isSearching?: boolean;
  isLoading?: boolean;
  hasActiveInput?: boolean;
  onFlush?: () => void;
  onNext: () => void;
  onPrev: () => void;
  onClear: () => void;
  onClose: () => void;
}

const FILTER_TYPES: { type: MessageType | 'all'; label: string; icon: React.ReactNode }[] = [
  {
    type: 'all',
    label: 'All',
    icon: null,
  },
  {
    type: 'image',
    label: 'Images',
    icon: (
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
        <circle cx="8.5" cy="8.5" r="1.5" />
        <polyline points="21 15 16 10 5 21" />
      </svg>
    ),
  },
  {
    type: 'video',
    label: 'Videos',
    icon: (
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="m22 8-6 4 6 4V8Z" />
        <rect width="14" height="12" x="2" y="6" rx="2" ry="2" />
      </svg>
    ),
  },
  {
    type: 'audio',
    label: 'Voice',
    icon: (
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
        <path d="M19 10v1a7 7 0 0 1-14 0v-1" />
        <line x1="12" y1="19" x2="12" y2="22" />
      </svg>
    ),
  },
  {
    type: 'document',
    label: 'Docs',
    icon: (
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z" />
        <polyline points="14 2 14 8 20 8" />
      </svg>
    ),
  },
  {
    type: 'sticker',
    label: 'Stickers',
    icon: (
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="12" cy="12" r="10" />
        <path d="M8 14s1.5 2 4 2 4-2 4-2" />
        <line x1="9" y1="9" x2="9.01" y2="9" />
        <line x1="15" y1="9" x2="15.01" y2="9" />
      </svg>
    ),
  },
  {
    type: 'location',
    label: 'Places',
    icon: (
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
        <circle cx="12" cy="10" r="3" />
      </svg>
    ),
  },
];

export const SearchPanel: React.FC<SearchPanelProps> = ({
  search,
  onSearchChange,
  resultCount,
  currentIndex,
  isFiltered,
  isSearching = false,
  isLoading = false,
  hasActiveInput = false,
  onFlush,
  onNext,
  onPrev,
  onClear,
  onClose,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dateOpen, setDateOpen] = useState(() => Boolean(search.fromDate || search.toDate));

  const hasDateFilter = Boolean(search.fromDate || search.toDate);
  const showReset = isFiltered || hasActiveInput;
  const showResultsCluster = isLoading || isSearching || isFiltered;

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (isSearching && onFlush) {
        onFlush();
      } else if (e.shiftKey) {
        onPrev();
      } else {
        onNext();
      }
    }
  };

  const handlePanelKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Escape') {
      e.stopPropagation();
      onClose();
    }
  };

  const handleReset = () => {
    onClear();
    setDateOpen(false);
  };

  return (
    <div
      className="search-panel"
      role="search"
      aria-label="Search messages"
      onKeyDown={handlePanelKeyDown}
    >
      {/* Band 1: Unified Command Bar */}
      <div className="search-panel__bar">
        <div className="search-panel__input-wrap">
          <svg
            className="search-panel__search-icon"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.35-4.35" />
          </svg>
          <input
            ref={inputRef}
            id="search-input"
            type="text"
            className="search-panel__input"
            placeholder="Search messages…"
            value={search.query}
            onChange={e => onSearchChange({ ...search, query: e.target.value })}
            onKeyDown={handleInputKeyDown}
            aria-label="Search text in messages"
          />
          {search.query && (
            <button
              type="button"
              className="search-panel__clear-btn"
              onClick={() => onSearchChange({ ...search, query: '' })}
              aria-label="Clear search text"
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          )}
        </div>

        {showResultsCluster && (
          <div className="search-panel__results">
            {isLoading ? (
              <span className="search-panel__count search-panel__count--busy" aria-live="polite">
                <span className="search-panel__spinner" aria-hidden="true" />
                Loading chat…
              </span>
            ) : isSearching ? (
              <>
                <span className="search-panel__count search-panel__count--busy" aria-live="polite">
                  <span className="search-panel__spinner" aria-hidden="true" />
                  Searching…
                </span>
                <div className="search-panel__nav">
                  <button
                    type="button"
                    className="search-panel__nav-btn"
                    disabled
                    aria-label="Previous result"
                    title="Previous (Shift+Enter)"
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <polyline points="18 15 12 9 6 15" />
                    </svg>
                  </button>
                  <button
                    type="button"
                    className="search-panel__nav-btn"
                    disabled
                    aria-label="Next result"
                    title="Next (Enter)"
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <polyline points="6 9 12 15 18 9" />
                    </svg>
                  </button>
                </div>
              </>
            ) : (
              <>
                <span
                  className={`search-panel__count ${resultCount === 0 ? 'search-panel__count--empty' : ''}`}
                  aria-live="polite"
                >
                  {resultCount === 0 ? '0 matches' : `${currentIndex + 1} / ${resultCount}`}
                </span>
                <div className="search-panel__nav">
                  <button
                    type="button"
                    className="search-panel__nav-btn"
                    onClick={onPrev}
                    disabled={resultCount === 0}
                    aria-label="Previous result"
                    title="Previous (Shift+Enter)"
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <polyline points="18 15 12 9 6 15" />
                    </svg>
                  </button>
                  <button
                    type="button"
                    className="search-panel__nav-btn"
                    onClick={onNext}
                    disabled={resultCount === 0}
                    aria-label="Next result"
                    title="Next (Enter)"
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <polyline points="6 9 12 15 18 9" />
                    </svg>
                  </button>
                </div>
              </>
            )}
          </div>
        )}

        <span className="search-panel__divider" aria-hidden="true" />

        <button
          type="button"
          className="search-panel__close-btn"
          onClick={onClose}
          aria-label="Close search"
          title="Close (Esc)"
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>
      </div>

      {/* Band 2: Filter Chips & Actions */}
      <div className="search-panel__toolbar">
        <div
          className="search-panel__filters"
          role="radiogroup"
          aria-label="Filter by message type"
        >
          {FILTER_TYPES.map(filter => {
            const active = search.type === filter.type;
            return (
              <button
                key={filter.type}
                type="button"
                role="radio"
                aria-checked={active}
                className={`search-panel__filter-chip ${active ? 'search-panel__filter-chip--active' : ''}`}
                onClick={() => onSearchChange({ ...search, type: filter.type })}
              >
                {filter.icon}
                <span>{filter.label}</span>
              </button>
            );
          })}
        </div>

        <div className="search-panel__toolbar-actions">
          <button
            type="button"
            className={`search-panel__date-toggle ${dateOpen ? 'search-panel__date-toggle--active' : ''}`}
            onClick={() => setDateOpen(prev => !prev)}
            aria-expanded={dateOpen}
            aria-controls="search-date-range"
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
              <line x1="16" y1="2" x2="16" y2="6" />
              <line x1="8" y1="2" x2="8" y2="6" />
              <line x1="3" y1="10" x2="21" y2="10" />
            </svg>
            <span>Date</span>
            {hasDateFilter && <span className="search-panel__date-dot" aria-hidden="true" />}
          </button>

          {showReset && (
            <button
              type="button"
              className="search-panel__reset-btn"
              onClick={handleReset}
              aria-label="Clear all filters"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Band 3: Collapsible Date Range Strip */}
      {dateOpen && (
        <div id="search-date-range" className="search-panel__date-row">
          <div className="search-panel__date-fields">
            <div className="search-panel__date-field">
              <label htmlFor="search-from" className="search-panel__date-label">From</label>
              <input
                id="search-from"
                type="date"
                className="search-panel__date-input"
                value={search.fromDate}
                onChange={e => onSearchChange({ ...search, fromDate: e.target.value })}
                aria-label="Search from date"
              />
            </div>
            <div className="search-panel__date-field">
              <label htmlFor="search-to" className="search-panel__date-label">To</label>
              <input
                id="search-to"
                type="date"
                className="search-panel__date-input"
                value={search.toDate}
                onChange={e => onSearchChange({ ...search, toDate: e.target.value })}
                aria-label="Search to date"
              />
            </div>
          </div>
          {hasDateFilter && (
            <button
              type="button"
              className="search-panel__date-clear"
              onClick={() => onSearchChange({ ...search, fromDate: '', toDate: '' })}
            >
              Clear
            </button>
          )}
        </div>
      )}
    </div>
  );
};
