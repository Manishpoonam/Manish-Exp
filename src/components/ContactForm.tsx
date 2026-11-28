import React, { useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, Mail, Send } from 'lucide-react';
import { VERIFIED_EMAIL } from '../config/social';
import { useSiteData } from '../context/SiteDataContext';

const ENQUIRY_TYPES = [
  'Professional Opportunity',
  'Project Collaboration',
  'Business Enquiry',
  'Community Initiative',
  'General Conversation',
] as const;

type EnquiryType = (typeof ENQUIRY_TYPES)[number];

interface FormErrors {
  name?: string;
  email?: string;
  enquiryType?: string;
  message?: string;
}

export function ContactForm() {
  const { submitContactToFirestore } = useSiteData();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [enquiryType, setEnquiryType] = useState<EnquiryType>('Professional Opportunity');
  const [message, setMessage] = useState('');
  const [companyWebsite, setCompanyWebsite] = useState('');
  const formLoadedAtRef = useRef<number>(Date.now());

  const [errors, setErrors] = useState<FormErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [serverFeedback, setServerFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const validate = (): FormErrors => {
    const nextErrors: FormErrors = {};
    if (name.trim().length < 2) {
      nextErrors.name = 'Please enter your name (at least 2 characters).';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) {
      nextErrors.email = 'Please enter a valid email address.';
    }
    if (!ENQUIRY_TYPES.includes(enquiryType)) {
      nextErrors.enquiryType = 'Please choose a subject category.';
    }
    if (message.trim().length < 10) {
      nextErrors.message = 'Please write a brief message (at least 10 characters).';
    }
    return nextErrors;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerFeedback(null);

    const validationErrors = validate();
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    // Client-side honeypot & instant-bot check (works even on static hosts like Cloudflare Pages)
    if (companyWebsite.trim().length > 0) {
      setServerFeedback({
        type: 'success',
        text: 'Thank you. Your message has been received.',
      });
      setName('');
      setEmail('');
      setMessage('');
      return;
    }

    if (Date.now() - formLoadedAtRef.current < 1500) {
      setServerFeedback({
        type: 'error',
        text: 'Please take a moment before submitting your message.',
      });
      return;
    }

    setSubmitting(true);
    try {
      let webhookDelivered = false;

      // Optional Express API check (rate-limiting + webhook forwarding when running with server.ts)
      try {
        const response = await fetch('/api/contact', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: name.trim(),
            email: email.trim(),
            enquiryType,
            message: message.trim(),
            companyWebsite,
            formLoadedAt: formLoadedAtRef.current,
          }),
        });

        const contentType = response.headers.get('content-type') || '';
        if (contentType.includes('application/json')) {
          const payload = await response.json();
          if (!response.ok || !payload.ok) {
            setServerFeedback({
              type: 'error',
              text: payload.error || 'Unable to validate your submission. Please try again.',
            });
            return;
          }
          webhookDelivered = Boolean(payload.webhookDelivered);
        }
      } catch {
        // Static hosting (e.g. Cloudflare Pages) does not expose /api/contact — continue directly to Firestore
      }

      // Persist validated message directly in Firestore inbox (enforced by firestore.rules)
      await submitContactToFirestore({
        name: name.trim(),
        email: email.trim(),
        enquiryType,
        message: message.trim(),
      });

      setServerFeedback({
        type: 'success',
        text: webhookDelivered
          ? 'Thank you. Your message has been saved to Manish’s inbox and forwarded via webhook.'
          : 'Thank you. Your message has been delivered to Manish’s inbox.',
      });
      setName('');
      setEmail('');
      setMessage('');
      formLoadedAtRef.current = Date.now();
    } catch {
      setServerFeedback({
        type: 'error',
        text: `Could not complete submission right now. Please email ${VERIFIED_EMAIL} directly.`,
      });
    } finally {
      setSubmitting(false);
    }
  };

  const mailtoSubject = encodeURIComponent(
    `[${enquiryType}] Message from ${name || 'Website Visitor'}`
  );
  const mailtoBody = encodeURIComponent(message || '');

  const fieldClasses =
    'mt-2 block w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)] transition-colors focus:border-[var(--accent)] focus:bg-[var(--surface)] focus:outline-none';

  return (
    <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8">
      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        <div className="hidden" aria-hidden="true">
          <label htmlFor="companyWebsite">Company Website</label>
          <input
            id="companyWebsite"
            name="companyWebsite"
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={companyWebsite}
            onChange={(e) => setCompanyWebsite(e.target.value)}
          />
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="contact-name" className="block text-sm font-medium text-[var(--ink)]">
              Name
            </label>
            <input
              id="contact-name"
              name="name"
              type="text"
              required
              autoComplete="name"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
              }}
              aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? 'contact-name-error' : undefined}
              placeholder="Your full name"
              className={fieldClasses}
            />
            {errors.name && (
              <p id="contact-name-error" className="mt-1.5 text-xs text-[var(--warning)]">
                {errors.name}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="contact-email" className="block text-sm font-medium text-[var(--ink)]">
              Email
            </label>
            <input
              id="contact-email"
              name="email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
              }}
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? 'contact-email-error' : undefined}
              placeholder="you@example.com"
              className={fieldClasses}
            />
            {errors.email && (
              <p id="contact-email-error" className="mt-1.5 text-xs text-[var(--warning)]">
                {errors.email}
              </p>
            )}
          </div>
        </div>

        <div>
          <label
            htmlFor="contact-enquiry-type"
            className="block text-sm font-medium text-[var(--ink)]"
          >
            Subject / Enquiry Type
          </label>
          <select
            id="contact-enquiry-type"
            name="enquiryType"
            value={enquiryType}
            onChange={(e) => setEnquiryType(e.target.value as EnquiryType)}
            className={fieldClasses}
          >
            {ENQUIRY_TYPES.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="contact-message" className="block text-sm font-medium text-[var(--ink)]">
            Message
          </label>
          <textarea
            id="contact-message"
            name="message"
            rows={5}
            required
            value={message}
            onChange={(e) => {
              setMessage(e.target.value);
              if (errors.message) setErrors((prev) => ({ ...prev, message: undefined }));
            }}
            aria-invalid={Boolean(errors.message)}
            aria-describedby={errors.message ? 'contact-message-error' : undefined}
            placeholder="Share a little context about what you have in mind..."
            className={`${fieldClasses} leading-relaxed`}
          />
          {errors.message && (
            <p id="contact-message-error" className="mt-1.5 text-xs text-[var(--warning)]">
              {errors.message}
            </p>
          )}
        </div>

        {serverFeedback && (
          <div
            role="alert"
            className={`flex items-start gap-3 rounded-lg border p-4 text-sm ${
              serverFeedback.type === 'success'
                ? 'border-[var(--accent)]/30 bg-[var(--accent-soft)] text-[var(--ink)]'
                : 'border-[var(--warning)]/40 bg-[var(--bg)] text-[var(--ink)]'
            }`}
          >
            {serverFeedback.type === 'success' ? (
              <CheckCircle2
                className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]"
                aria-hidden="true"
              />
            ) : (
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0 text-[var(--warning)]"
                aria-hidden="true"
              />
            )}
            <div className="space-y-2">
              <p className="leading-relaxed">{serverFeedback.text}</p>
              {serverFeedback.type === 'error' && (
                <a
                  href={`mailto:${VERIFIED_EMAIL}?subject=${mailtoSubject}&body=${mailtoBody}`}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent)] underline underline-offset-4"
                >
                  <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Open draft in your email app instead</span>
                </a>
              )}
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
          <p className="text-xs text-[var(--ink-muted)]">
            Protected against automated spam. Messages are stored securely for Manish.
          </p>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[var(--accent)] px-6 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[var(--accent-hover)] disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
            <span>{submitting ? 'Sending…' : 'Send Message'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
