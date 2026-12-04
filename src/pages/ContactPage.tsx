import React, { useState } from 'react';
import {
  MapPin,
  Phone,
  Mail,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Building2,
  Globe,
} from 'lucide-react';
import { ASSETS, CONTACT_INFO } from '../data/siteData';
import { useCms } from '../context/CmsContext';
import { AnimatedRule, HeroBackdrop, Reveal } from '../components/Reveal';
import { SocialLinksBar, WhatsAppIcon } from '../components/SocialIcons';
import { SubscribeSection } from '../components/SubscribeSection';
import { getVisitorSessionId } from '../utils/visitorTracking';

export function ContactPage() {
  const { cms } = useCms();
  const { settings } = cms;

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [feedback, setFeedback] = useState('');
  const [refId, setRefId] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setStatus('error');
      setFeedback('Please enter your name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setStatus('error');
      setFeedback('Please enter a valid email address.');
      return;
    }
    if (!subject.trim()) {
      setStatus('error');
      setFeedback('Please enter a subject.');
      return;
    }
    if (!message.trim()) {
      setStatus('error');
      setFeedback('Please write your comment or message.');
      return;
    }

    setStatus('loading');
    setFeedback('');

    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-visitor-session': getVisitorSessionId(),
        },
        body: JSON.stringify({ name, email, subject, message }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setStatus('error');
        setFeedback(data.error || 'Could not send your message. Please try again.');
        return;
      }
      setStatus('success');
      setRefId(data.referenceId || '');
      setFeedback(data.message);
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
    } catch {
      setStatus('error');
      setFeedback('Unable to send right now. Please try again or reach us on WhatsApp.');
    }
  };

  return (
    <div>
      {/* 1. HERO BANNER */}
      <section className="relative min-h-[400px] md:min-h-[460px] flex items-center overflow-hidden bg-[#181e19]">
        <HeroBackdrop imageUrl={ASSETS.contactHeroBg} overlayClassName="bg-[#181e19]/78" />
        <div className="relative z-10 max-w-[1200px] w-full mx-auto px-5 sm:px-8 pt-28 pb-16">
          <div className="max-w-3xl">
            <AnimatedRule immediate delay={0.04} className="w-16 h-[3px] bg-[#1ecd56] mb-5" />
            <Reveal animation="fadeInUp" immediate delay={0.08}>
              <h1 className="font-display text-4xl sm:text-5xl lg:text-[54px] font-semibold text-white leading-tight">
                Contact us
              </h1>
            </Reveal>
            <Reveal animation="fadeInUp" immediate delay={0.16}>
              <p className="mt-5 text-white/90 text-base sm:text-[17px] leading-[1.78]">
                Thank you for visiting {settings.companyName}. We’re glad you’re here! Whether you
                have inquiries about our products, need expert guidance, or want to collaborate with
                us — we’re just a message away. Feel free to reach out, and our team will respond
                promptly.
              </p>
            </Reveal>
          </div>
        </div>
      </section>

      {/* 2. GET IN TOUCH + SEND US A MESSAGE */}
      <section className="py-20 md:py-24 bg-white overflow-x-clip">
        <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-14 items-start">
            {/* Left Column: Details & Socials */}
            <Reveal animation="fadeInLeft" className="lg:col-span-5 space-y-8">
              <div>
                <AnimatedRule className="w-14 h-[2px] bg-[#1ecd56] mb-4" />
                <h2 className="font-display text-3xl font-semibold text-[#181e19]">Get In Touch</h2>
                <p className="mt-3 text-[#5f695f] text-base leading-relaxed">
                  Have questions, requests, or need assistance? We’re here to help! Reach out to us
                  anytime — we’d love to hear from you.
                </p>
                <div className="mt-5">
                  <SocialLinksBar variant="green" size="md" />
                </div>
              </div>

              <div className="pt-6 border-t border-[#e2ebe2] space-y-6">
                <h3 className="font-display text-2xl font-semibold text-[#181e19]">
                  Contact Detail
                </h3>

                <div className="flex items-start gap-4">
                  <div className="w-11 h-11 bg-[#f1f6f2] border border-[#e2ebe2] flex items-center justify-center shrink-0">
                    <MapPin className="w-5 h-5 text-[#1ecd56]" aria-hidden="true" />
                  </div>
                  <div>
                    <h4 className="font-display text-base font-semibold text-[#181e19]">
                      Factory Address
                    </h4>
                    <p className="text-sm text-[#5f695f] leading-relaxed mt-1">
                      {settings.factoryAddress}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="w-11 h-11 bg-[#f1f6f2] border border-[#e2ebe2] flex items-center justify-center shrink-0">
                    <Phone className="w-5 h-5 text-[#1ecd56]" aria-hidden="true" />
                  </div>
                  <div>
                    <h4 className="font-display text-base font-semibold text-[#181e19]">Phone</h4>
                    <ul className="mt-1 space-y-1 text-sm">
                      {settings.nigeriaPhones.map((phone) => (
                        <li key={phone}>
                          <a
                            href={`tel:${phone.replace(/\s+/g, '')}`}
                            className="text-[#5f695f] hover:text-[#1ecd56] transition-colors tabular-nums"
                          >
                            {phone}
                          </a>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="w-11 h-11 bg-[#f1f6f2] border border-[#e2ebe2] flex items-center justify-center shrink-0">
                    <Mail className="w-5 h-5 text-[#1ecd56]" aria-hidden="true" />
                  </div>
                  <div>
                    <h4 className="font-display text-base font-semibold text-[#181e19]">Email</h4>
                    <ul className="mt-1 space-y-1 text-sm">
                      {settings.allEmails.map((addr) => (
                        <li key={addr}>
                          <a
                            href={`mailto:${addr}`}
                            className="text-[#5f695f] hover:text-[#1ecd56] transition-colors break-all"
                          >
                            {addr}
                          </a>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            </Reveal>

            {/* Right Column: Send Us A Message Form */}
            <Reveal animation="fadeInRight" delay={0.1} className="lg:col-span-7">
              <div className="bg-[#f1f6f2] border border-[#e2ebe2] p-6 sm:p-10">
                <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#181e19]">
                  Send Us A Message
                </h2>
                <p className="mt-2 text-sm sm:text-base text-[#5f695f]">
                  We look forward to connecting with you!
                </p>

                {status === 'success' ? (
                  <Reveal animation="scaleIn" immediate>
                    <div className="mt-8 bg-white border border-[#1ecd56]/40 p-7 text-center space-y-4">
                      <div className="w-14 h-14 rounded-full bg-[#1ecd56]/15 text-[#1ecd56] flex items-center justify-center mx-auto">
                        <CheckCircle2 className="w-8 h-8" />
                      </div>
                      <h3 className="font-display text-xl font-semibold text-[#181e19]">
                        Message Sent
                      </h3>
                      {refId && (
                        <p className="font-display text-xs font-medium text-[#5f695f] tabular-nums">
                          Reference: <span className="text-[#1ecd56]">{refId}</span>
                        </p>
                      )}
                      <p className="text-sm text-[#5f695f] leading-relaxed">{feedback}</p>
                      <div className="flex flex-wrap justify-center gap-3 pt-2">
                        <button
                          type="button"
                          onClick={() => setStatus('idle')}
                          className="vil-btn-outline"
                        >
                          Send Another Message
                        </button>
                        <a
                          href={settings.socialLinks.whatsapp}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="vil-btn-solid"
                        >
                          <WhatsAppIcon className="w-4 h-4" />
                          <span>Chat on WhatsApp</span>
                        </a>
                      </div>
                    </div>
                  </Reveal>
                ) : (
                  <form onSubmit={handleSubmit} noValidate className="mt-7 space-y-5">
                    <div>
                      <label
                        htmlFor="contact-name"
                        className="block text-sm font-medium text-[#181e19] mb-1.5"
                      >
                        Name <span className="text-rose-600">*</span>
                      </label>
                      <input
                        id="contact-name"
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Your full name"
                        className="w-full bg-white border border-[#d4dfd4] px-4 py-3.5 text-sm text-[#181e19] transition-colors focus:outline-none focus:border-[#1ecd56]"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="contact-email"
                        className="block text-sm font-medium text-[#181e19] mb-1.5"
                      >
                        Email <span className="text-rose-600">*</span>
                      </label>
                      <input
                        id="contact-email"
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="w-full bg-white border border-[#d4dfd4] px-4 py-3.5 text-sm text-[#181e19] transition-colors focus:outline-none focus:border-[#1ecd56]"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="contact-subject"
                        className="block text-sm font-medium text-[#181e19] mb-1.5"
                      >
                        Subject <span className="text-rose-600">*</span>
                      </label>
                      <input
                        id="contact-subject"
                        type="text"
                        required
                        value={subject}
                        onChange={(e) => setSubject(e.target.value)}
                        placeholder="Product inquiry, bulk order, partnership..."
                        className="w-full bg-white border border-[#d4dfd4] px-4 py-3.5 text-sm text-[#181e19] transition-colors focus:outline-none focus:border-[#1ecd56]"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="contact-message"
                        className="block text-sm font-medium text-[#181e19] mb-1.5"
                      >
                        Comment or Message <span className="text-rose-600">*</span>
                      </label>
                      <textarea
                        id="contact-message"
                        rows={5}
                        required
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        placeholder="Tell us how we can help..."
                        className="w-full bg-white border border-[#d4dfd4] px-4 py-3.5 text-sm text-[#181e19] transition-colors focus:outline-none focus:border-[#1ecd56]"
                      />
                    </div>

                    {status === 'error' && (
                      <div
                        role="alert"
                        className="flex items-center gap-2 text-sm text-rose-700 bg-rose-50 border border-rose-200 px-4 py-3 font-display"
                      >
                        <AlertCircle className="w-4 h-4 shrink-0" />
                        <span>{feedback}</span>
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={status === 'loading'}
                      className="vil-btn-solid w-full sm:w-auto px-9 py-4 disabled:opacity-70"
                    >
                      {status === 'loading' ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Sending...</span>
                        </>
                      ) : (
                        'Submit'
                      )}
                    </button>
                  </form>
                )}
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* 3. FACTORY LOCATION MAP + LAGOS & UK OFFICES */}
      <section className="py-16 md:py-20 bg-[#f8f7f2] border-t border-[#e2ebe2]">
        <div className="max-w-[1200px] mx-auto px-5 sm:px-8 space-y-12">
          <Reveal animation="fadeInUp">
            <div className="overflow-hidden border border-[#e2ebe2] bg-white shadow-xs">
              <iframe
                title="Value Ingredients LTD Factory Location — Ado-Ekiti, Ekiti State, Nigeria"
                src={CONTACT_INFO.mapEmbedUrl}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                className="w-full h-[340px] sm:h-[420px] border-0"
              />
            </div>
          </Reveal>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <Reveal animation="fadeInUp" delay={0.04}>
              <div className="vil-card h-full bg-white border border-[#e2ebe2] p-8 space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 bg-[#f1f6f2] border border-[#e2ebe2] flex items-center justify-center shrink-0">
                    <Building2 className="w-5 h-5 text-[#1ecd56]" aria-hidden="true" />
                  </div>
                  <h3 className="font-display text-xl font-semibold text-[#181e19]">
                    Lagos State Address
                  </h3>
                </div>
                <p className="text-sm sm:text-[15px] text-[#5f695f] leading-relaxed">
                  {settings.lagosAddress}
                </p>
                <div className="pt-3 border-t border-[#e2ebe2]">
                  <p className="font-display text-xs font-semibold text-[#181e19] mb-1.5">Phone</p>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
                    {settings.nigeriaPhones.map((phone) => (
                      <a
                        key={phone}
                        href={`tel:${phone.replace(/\s+/g, '')}`}
                        className="text-[#5f695f] hover:text-[#1ecd56] transition-colors tabular-nums"
                      >
                        {phone}
                      </a>
                    ))}
                  </div>
                </div>
              </div>
            </Reveal>

            <Reveal animation="fadeInUp" delay={0.1}>
              <div className="vil-card h-full bg-white border border-[#e2ebe2] p-8 space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 bg-[#f1f6f2] border border-[#e2ebe2] flex items-center justify-center shrink-0">
                    <Globe className="w-5 h-5 text-[#1ecd56]" aria-hidden="true" />
                  </div>
                  <h3 className="font-display text-xl font-semibold text-[#181e19]">
                    United Kingdom Address
                  </h3>
                </div>
                <p className="text-sm sm:text-[15px] text-[#5f695f] leading-relaxed">
                  {settings.ukAddress}
                </p>
                <div className="pt-3 border-t border-[#e2ebe2]">
                  <p className="font-display text-xs font-semibold text-[#181e19] mb-1.5">Phone</p>
                  <a
                    href={`tel:${settings.ukPhone.replace(/\s+/g, '')}`}
                    className="text-sm text-[#5f695f] hover:text-[#1ecd56] transition-colors tabular-nums"
                  >
                    {settings.ukPhone}
                  </a>
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* 4. SUBSCRIBE */}
      <SubscribeSection source="contact" />
    </div>
  );
}
