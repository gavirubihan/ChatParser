import React, { useEffect, useRef } from 'react';
import './FeedbackModal.css';
import { FeedbackForm } from './FeedbackForm';

interface FeedbackModalProps {
  onClose: () => void;
}

export const FeedbackModal: React.FC<FeedbackModalProps> = ({ onClose }) => {
  const modalRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    modalRef.current?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  return (
    <div
      className="feedback-modal__overlay"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="feedback-modal-title"
    >
      <div
        ref={modalRef}
        tabIndex={-1}
        className="feedback-modal"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="feedback-modal__header">
          <div className="feedback-modal__heading">
            <h2 id="feedback-modal-title">Share feedback</h2>
            <p className="feedback-modal__subtitle">
              Report a bug, request a language, or suggest an improvement.
            </p>
          </div>
          <button
            type="button"
            className="feedback-modal__close"
            onClick={onClose}
            aria-label="Close feedback modal"
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        <div className="feedback-modal__body">
          <FeedbackForm onSuccess={onClose} />
        </div>
      </div>
    </div>
  );
};
