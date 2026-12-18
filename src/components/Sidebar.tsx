import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import type { ChatSession } from '../lib/storage';
import { formatFileSize, formatDateShort } from '../lib/mediaUtils';
import { ThemeToggle } from './ThemeToggle';
import { getSenderColor } from '../lib/colorUtils';
import { PrivacyModeToggle } from './PrivacyModeToggle';
import './Sidebar.css';

interface SidebarProps {
  sessions: ChatSession[];
  activeSessionId?: string;
  onDelete: (id: string) => void;
  onUploadClick: () => void;
  isOpen: boolean;
  onClose: () => void;
  deletingIds?: Set<string>;
}

export const Sidebar: React.FC<SidebarProps> = ({
  sessions,
  activeSessionId,
  onDelete,
  onUploadClick,
  isOpen,
  onClose,
  deletingIds = new Set(),
}) => {
  const navigate = useNavigate();
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const filtered = sessions.filter(s =>
    s.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleSelect = (id: string) => {
    navigate(`/chat/${id}`);
    onClose();
  };

  const handleDelete = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    setConfirmDelete(id);
  };

  const confirmDeleteSession = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    onDelete(id);
    setConfirmDelete(null);
  };

  const cancelDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    setConfirmDelete(null);
  };

  return (
    <>
      {/* Overlay for mobile */}
      {isOpen && (
        <div className="sidebar__overlay animate-fade-in" onClick={onClose} aria-hidden="true" />
      )}

      <aside className={`sidebar ${isOpen ? 'sidebar--open' : ''}`} aria-label="Chat sessions">
        {/* Header */}
        <div className="sidebar__header">
          <div className="sidebar__header-top">
            <Link to="/" className="sidebar__logo" aria-label="ChatParser home">
              <img src="/chatparser.svg" alt="ChatParser Logo" width="28" height="28" style={{ borderRadius: '7px' }} />
              <span className="sidebar__logo-text">Chat<span className="logo-gradient">Parser</span></span>
            </Link>
            <div className="sidebar__header-actions">
              <ThemeToggle />
              <button
                type="button"
                className="sidebar__close-btn"
                onClick={onClose}
                aria-label="Close sidebar"
                id="close-sidebar-btn"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M18 6L6 18M6 6l12 12" />
                </svg>
              </button>
            </div>
          </div>

          {/* Search box */}
          <div className="sidebar__search">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.35-4.35" />
            </svg>
            <input
              type="text"
              placeholder="Search chats…"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="sidebar__search-input"
              aria-label="Search chats"
            />
            {searchQuery && (
              <button
                type="button"
                className="sidebar__search-clear"
                onClick={() => setSearchQuery('')}
                aria-label="Clear chat search"
              >
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            )}
          </div>
        </div>

        {/* Session List */}
        <div className="sidebar__sessions" role="list">
          {sessions.length > 0 && (
            <div className="sidebar__list-header">
              <span className="sidebar__list-label">Chats</span>
              <span className="sidebar__list-count">
                {searchQuery ? `${filtered.length} of ${sessions.length}` : sessions.length}
              </span>
            </div>
          )}

          {filtered.length === 0 && !searchQuery && (
            <div className="sidebar__empty">
              <div className="sidebar__empty-icon" aria-hidden="true">
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                </svg>
              </div>
              <p>No chats yet</p>
              <p className="sidebar__empty-sub">Upload a WhatsApp export to get started</p>
            </div>
          )}

          {filtered.length === 0 && searchQuery && (
            <div className="sidebar__empty">
              <p>No chats match "{searchQuery}"</p>
            </div>
          )}

          {filtered.map(session => (
            <div
              key={session.id}
              className={`sidebar__session ${
                activeSessionId === session.id ? 'sidebar__session--active' : ''
              } ${deletingIds.has(session.id) ? 'sidebar__session--deleting' : ''}`}
              onClick={() => handleSelect(session.id)}
              role="listitem"
              tabIndex={0}
              onKeyDown={e => {
                if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) {
                  e.preventDefault();
                  handleSelect(session.id);
                }
              }}
              aria-current={activeSessionId === session.id ? 'page' : undefined}
            >
              {/* Avatar */}
              <div
                className="sidebar__session-avatar"
                style={{ background: `linear-gradient(135deg, ${getSenderColor(session.name)}, ${getSenderColor(session.name + '1')})` }}
                aria-hidden="true"
              >
                {session.isGroup ? (
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="white" aria-hidden="true">
                    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                    <circle cx="9" cy="7" r="4" />
                    <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                    <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                  </svg>
                ) : (
                  session.name.charAt(0).toUpperCase()
                )}
              </div>

              {/* Main text (left/center) */}
              <div className="sidebar__session-main">
                <span className="sidebar__session-name">{session.name}</span>
                <span className="sidebar__session-meta">
                  {session.messageCount.toLocaleString()} messages
                  {session.isGroup && ` · ${session.participants.length} members`}
                </span>
              </div>

              {/* Trailing column: stats cross-fade cleanly with delete on hover; swapped cleanly for confirm/deleting */}
              <div className="sidebar__session-end">
                {deletingIds.has(session.id) ? (
                  <div className="sidebar__session-deleting-spinner" aria-label="Deleting..." title="Deleting...">
                    <div className="sidebar__mini-spinner" />
                  </div>
                ) : confirmDelete === session.id ? (
                  <div className="sidebar__session-confirm" onClick={e => e.stopPropagation()}>
                    <button
                      type="button"
                      className="sidebar__confirm-yes"
                      onClick={e => confirmDeleteSession(e, session.id)}
                      aria-label="Confirm delete"
                    >
                      Delete
                    </button>
                    <button
                      type="button"
                      className="sidebar__confirm-no"
                      onClick={cancelDelete}
                      aria-label="Cancel delete"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="sidebar__session-stats">
                      <span className="sidebar__session-date">{formatDateShort(new Date(session.startDate))}</span>
                      <span className="sidebar__session-size">{formatFileSize(session.size)}</span>
                    </div>
                    <button
                      type="button"
                      className="sidebar__session-delete"
                      onClick={e => handleDelete(e, session.id)}
                      aria-label={`Delete ${session.name}`}
                      title="Delete chat"
                    >
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <polyline points="3 6 5 6 21 6" />
                        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                        <line x1="10" y1="11" x2="10" y2="17" />
                        <line x1="14" y1="11" x2="14" y2="17" />
                      </svg>
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Footer: Privacy toggle + Upload */}
        <div className="sidebar__footer">
          <PrivacyModeToggle />
          <button
            type="button"
            className="sidebar__upload-btn"
            onClick={onUploadClick}
            id="sidebar-upload-btn"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="17 8 12 3 7 8" />
              <line x1="12" y1="3" x2="12" y2="15" />
            </svg>
            Upload New Chat
          </button>
        </div>
      </aside>
    </>
  );
};
