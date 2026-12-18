import React, { useId, useState } from 'react';
import './FeedbackForm.css';

export type FeedbackType = 'Bug' | 'Feature Request' | 'Suggestion' | 'Other';

interface FeedbackFormProps {
  onSuccess?: () => void;
  className?: string;
}

const TOPIC_OPTIONS: {
  id: FeedbackType;
  label: string;
  placeholder: string;
  icon: React.ReactNode;
}[] = [
  {
    id: 'Bug',
    label: 'Bug report',
    placeholder: 'What happened, and what did you expect?',
    icon: (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="m8 2 1.88 1.88" />
        <path d="M14.12 3.88 16 2" />
        <path d="M9 7.13v-1a3.003 3.003 0 1 1 6 0v1" />
        <path d="M12 20c-3.31 0-6-2.69-6-6v-1h4v2l.59.59c.78.78 2.05.78 2.83 0l.58-.59V13h4v1c0 3.31-2.69 6-6 6Z" />
        <path d="M6 13V9c0-1.1.9-2 2-2h8c1.1 0 2 .9 2 2v4" />
        <path d="M20 13h-2" />
        <path d="M4 13h2" />
      </svg>
    ),
  },
  {
    id: 'Feature Request',
    label: 'Feature',
    placeholder: "Describe the feature or improvement you'd like to see…",
    icon: (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z" />
      </svg>
    ),
  },
  {
    id: 'Suggestion',
    label: 'Suggestion',
    placeholder: 'Share your idea or suggestion…',
    icon: (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A5 5 0 0 0 8 8c0 1.3.5 2.6 1.5 3.5.8.8 1.3 1.5 1.5 2.5" />
        <path d="M9 18h6" />
        <path d="M10 22h4" />
      </svg>
    ),
  },
  {
    id: 'Other',
    label: 'Other',
    placeholder: 'Write your message…',
    icon: (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z" />
      </svg>
    ),
  },
];

export const FeedbackForm: React.FC<FeedbackFormProps> = ({ onSuccess, className = '' }) => {
  const [type, setType] = useState<FeedbackType>('Bug');
  const [message, setMessage] = useState('');
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState('');

  const uid = useId();
  const messageId = `${uid}-message`;
  const emailId = `${uid}-email`;
  const web3FormsKey = import.meta.env.VITE_WEB3FORMS_KEY;

  const activeTopic = TOPIC_OPTIONS.find((opt) => opt.id === type) ?? TOPIC_OPTIONS[0];
  const isBug = type === 'Bug';

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!message.trim() || (isBug && !email.trim())) return;

    setStatus('submitting');
    setErrorMessage('');

    try {
      if (!web3FormsKey) {
        throw new Error('Feedback form is not configured here. Please email contact@chatparser.online directly.');
      }

      const safePageUrl = window.location.pathname.startsWith('/chat/')
        ? `${window.location.origin}/chat`
        : `${window.location.origin}${window.location.pathname}`;

      const formData = new FormData();
      formData.append('access_key', web3FormsKey);
      formData.append('subject', `ChatParser Feedback: ${type}`);
      formData.append('from_name', 'ChatParser Feedback');
      formData.append('type', type);
      formData.append('message', message);
      formData.append('email', email || 'not provided');
      formData.append('page_url', safePageUrl);

      const response = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        body: formData,
      });

      const result = await response.json();

      if (result.success) {
        setStatus('success');
        if (onSuccess) {
          onSuccess();
        }
      } else {
        throw new Error(result.message || 'Submission failed');
      }
    } catch (err) {
      console.error('Feedback submission error:', err);
      setStatus('error');
      setErrorMessage(err instanceof Error ? err.message : 'Failed to send feedback. Please try again later.');
    }
  };

  if (status === 'success') {
    return (
      <div className={`feedback-form__success ${className}`}>
        <div className="feedback-form__success-icon" aria-hidden="true">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="20 6 9 17 4 12" />
          </svg>
        </div>
        <h3>Thanks for the feedback</h3>
        <p>We received your message and will review it soon.</p>
      </div>
    );
  }

  return (
    <form className={`feedback-form ${className}`} onSubmit={handleSubmit}>
      <div className="feedback-form__group">
        <span className="feedback-form__label">Topic</span>
        <div className="feedback-form__chips" role="radiogroup" aria-label="Feedback topic">
          {TOPIC_OPTIONS.map((option) => {
            const active = type === option.id;
            return (
              <button
                key={option.id}
                type="button"
                role="radio"
                aria-checked={active}
                className={`feedback-form__chip ${active ? 'is-active' : ''}`}
                onClick={() => setType(option.id)}
              >
                {option.icon}
                <span>{option.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="feedback-form__group">
        <label htmlFor={messageId} className="feedback-form__label">
          Message
        </label>
        <textarea
          id={messageId}
          className="feedback-form__textarea"
          placeholder={activeTopic.placeholder}
          required
          value={message}
          onChange={(e) => setMessage(e.target.value)}
        />
      </div>

      <div className="feedback-form__group">
        <div className="feedback-form__label-row">
          <label htmlFor={emailId} className="feedback-form__label">
            Email
          </label>
          <span className={`feedback-form__field-meta ${isBug ? 'is-required' : ''}`}>
            {isBug ? 'Required for follow-up' : 'Optional'}
          </span>
        </div>
        <input
          id={emailId}
          type="email"
          autoComplete="email"
          className="feedback-form__input"
          placeholder="you@example.com"
          required={isBug}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </div>

      {status === 'error' && (
        <div className="feedback-form__error" role="alert">
          {errorMessage}
        </div>
      )}

      <div className="feedback-form__footer">
        <div className="feedback-form__sample">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48" />
          </svg>
          <span>
            Sample export?{' '}
            <a
              href="mailto:contact@chatparser.online?subject=Sample%20Chat%20Export%20Submission"
              className="feedback-form__email-link"
            >
              Email directly
            </a>
          </span>
        </div>

        <button
          type="submit"
          className="feedback-form__submit"
          disabled={status === 'submitting' || !message.trim() || (isBug && !email.trim())}
        >
          {status === 'submitting' ? (
            <>
              <span className="spinner" aria-hidden="true" />
              <span>Sending…</span>
            </>
          ) : (
            'Send feedback'
          )}
        </button>
      </div>
    </form>
  );
};
