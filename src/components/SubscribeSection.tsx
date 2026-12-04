import React, { useState } from 'react';
import { CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import { ASSETS } from '../data/siteData';
import { useCms } from '../context/CmsContext';
import { AnimatedRule, Reveal } from './Reveal';
import { getVisitorSessionId } from '../utils/visitorTracking';

interface SubscribeSectionProps {
  source?: string;
}

export function SubscribeSection({ source = 'home' }: SubscribeSectionProps) {
  const { cms } = useCms();
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [feedback, setFeedback] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setStatus('error');
      setFeedback('Please enter a valid email address.');
      return;
    }

    setStatus('loading');
    setFeedback('');

    try {
      const res = await fetch('/api/subscribe', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-visitor-session': getVisitorSessionId(),
        },
        body: JSON.stringify({ email: trimmed, source }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setStatus('error');
        setFeedback(data.error || 'Subscription failed. Please try again.');
        return;
      }
      setStatus('success');
      setFeedback(data.message);
      setEmail('');
    } catch {
      setStatus('error');
      setFeedback('Unable to reach server. Please try again in a moment.');
    }
  };

  return (
    <section
      className="relative py-20 md:py-28 bg-cover bg-center bg-no-repeat overflow-hidden"
      style={{ backgroundImage: `url(${ASSETS.subscribeBg})` }}
    >
      <div className="absolute inset-0 bg-[#181e19]/82" aria-hidden="true" />

      <div className="relative z-10 max-w-[820px] mx-auto px-5 sm:px-8 text-center">
        <Reveal animation="fadeInUp">
          <AnimatedRule origin="center" className="w-16 h-[3px] bg-[#1ecd56] mx-auto mb-6" />
          <h2 className="font-display text-3xl sm:text-4xl md:text-[42px] font-semibold text-white leading-tight">
            {cms.settings.subscribeTitle}
          </h2>
          <p className="mt-5 text-white/85 text-base md:text-[17px] leading-relaxed max-w-2xl mx-auto">
            {cms.settings.subscribeDescription}
          </p>

          <form onSubmit={handleSubmit} noValidate className="mt-9 max-w-xl mx-auto">
            <div className="flex flex-col sm:flex-row gap-3">
              <label htmlFor={`subscribe-email-${source}`} className="sr-only">
                Email address
              </label>
              <input
                id={`subscribe-email-${source}`}
                type="email"
                required
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (status === 'error') setStatus('idle');
                }}
                placeholder="Enter your email address *"
                className="flex-1 bg-white text-[#181e19] placeholder:text-[#5f695f]/70 px-5 py-4 text-sm sm:text-base focus:outline-none focus:ring-2 focus:ring-[#1ecd56]"
              />
              <button
                type="submit"
                disabled={status === 'loading'}
                className="vil-btn-solid sm:px-8 py-4 disabled:opacity-70"
              >
                {status === 'loading' ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Subscribing...</span>
                  </>
                ) : (
                  'Subscribe'
                )}
              </button>
            </div>

            {status === 'success' && (
              <div
                role="status"
                className="mt-4 flex items-center justify-center gap-2 text-sm text-[#1ecd56] bg-[#181e19]/90 border border-[#1ecd56]/40 px-4 py-3 font-display"
              >
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{feedback}</span>
              </div>
            )}

            {status === 'error' && (
              <div
                role="alert"
                className="mt-4 flex items-center justify-center gap-2 text-sm text-rose-300 bg-[#181e19]/90 border border-rose-400/40 px-4 py-3 font-display"
              >
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{feedback}</span>
              </div>
            )}
          </form>
        </Reveal>
      </div>
    </section>
  );
}
