import React, { useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Sparkles,
  Upload,
  Building,
  Copy,
  Plus,
  Minus,
  Search,
  ShoppingCart,
} from 'lucide-react';
import { ASSETS, COUNTRIES } from '../data/siteData';
import { useCms } from '../context/CmsContext';
import { AnimatedRule, HeroBackdrop, Reveal } from '../components/Reveal';
import { SafeImage } from '../components/SafeImage';
import { SubscribeSection } from '../components/SubscribeSection';
import { WhatsAppIcon } from '../components/SocialIcons';
import type { AiVerificationResult, OrderLineItem } from '../types/cms';
import { fileToCompressedDataUrl } from '../utils/imageCompress';
import { getVisitorSessionId } from '../utils/visitorTracking';

const PACKAGING_MULTIPLIER: Record<string, number> = {
  '1 kg': 0.3,
  '5 kg': 1,
  '10 kg': 1.9,
  'Bulk order': 5,
};

interface CartSelection {
  selected: boolean;
  quantity: number;
  packagingSize: string;
}

export function ProductsPage() {
  const { cms } = useCms();
  const { settings, products, services, testimonials } = cms;

  const [cart, setCart] = useState<Record<string, CartSelection>>(() => {
    const first = products[0];
    return first
      ? { [first.id]: { selected: true, quantity: 1, packagingSize: '5 kg' } }
      : {};
  });

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [addressLine1, setAddressLine1] = useState('');
  const [addressLine2, setAddressLine2] = useState('');
  const [city, setCity] = useState('');
  const [stateRegion, setStateRegion] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [country, setCountry] = useState('Nigeria');
  const [bulkOrderDetails, setBulkOrderDetails] = useState('');
  const [orderNotes, setOrderNotes] = useState('');
  const [deliveryMethod, setDeliveryMethod] = useState('Home Delivery');
  const [paymentMethod, setPaymentMethod] = useState('Bank Transfer');
  const [transactionRef, setTransactionRef] = useState('');
  const [paymentReceiptImage, setPaymentReceiptImage] = useState('');
  const [receiptFileName, setReceiptFileName] = useState('');
  const [copiedAcct, setCopiedAcct] = useState(false);

  const [submitState, setSubmitState] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [submitMessage, setSubmitMessage] = useState('');
  const [orderRef, setOrderRef] = useState('');
  const [aiVerifying, setAiVerifying] = useState(false);
  const [aiError, setAiError] = useState('');
  const [aiResult, setAiResult] = useState<AiVerificationResult | null>(null);

  // Order Tracker State
  const [lookupId, setLookupId] = useState('');
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupError, setLookupError] = useState('');
  const [lookupResult, setLookupResult] = useState<{
    id: string;
    customer: string;
    items: string[];
    totalAmountNgn: number;
    paymentStatus: string;
    aiVerificationResult?: AiVerificationResult;
    submittedAt: string;
  } | null>(null);

  const activeLineItems: OrderLineItem[] = useMemo(() => {
    const list: OrderLineItem[] = [];
    for (const p of products) {
      const sel = cart[p.id];
      if (!sel?.selected) continue;
      const mult = PACKAGING_MULTIPLIER[sel.packagingSize] ?? 1;
      const unitPriceNgn = Math.round(p.priceNgn * mult);
      list.push({
        productId: p.id,
        name: p.name,
        quantity: sel.quantity,
        packagingSize: sel.packagingSize,
        unitPriceNgn,
        subtotalNgn: unitPriceNgn * sel.quantity,
      });
    }
    return list;
  }, [cart, products]);

  const orderTotalNgn = useMemo(
    () => activeLineItems.reduce((sum, li) => sum + li.subtotalNgn, 0),
    [activeLineItems]
  );

  const toggleProduct = (productId: string) => {
    setCart((prev) => {
      const current = prev[productId];
      if (current?.selected) {
        const next = { ...prev };
        delete next[productId];
        return next;
      }
      return {
        ...prev,
        [productId]: { selected: true, quantity: 1, packagingSize: '5 kg' },
      };
    });
  };

  const updateCartQty = (productId: string, delta: number) => {
    setCart((prev) => {
      const cur = prev[productId];
      if (!cur) return prev;
      const nextQty = Math.max(1, Math.min(500, cur.quantity + delta));
      return { ...prev, [productId]: { ...cur, quantity: nextQty } };
    });
  };

  const updateCartPkg = (productId: string, packagingSize: string) => {
    setCart((prev) => {
      const cur = prev[productId];
      if (!cur) return prev;
      return { ...prev, [productId]: { ...cur, packagingSize } };
    });
  };

  const handleCopyAccount = () => {
    navigator.clipboard?.writeText(settings.bankDetails.accountNumber).catch(() => {});
    setCopiedAcct(true);
    window.setTimeout(() => setCopiedAcct(false), 2000);
  };

  const handleReceiptUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 12 * 1024 * 1024) {
      setSubmitState('error');
      setSubmitMessage('Receipt image must be smaller than 12MB.');
      return;
    }
    setReceiptFileName(file.name);
    try {
      const compressed = await fileToCompressedDataUrl(file);
      setPaymentReceiptImage(compressed);
    } catch {
      setSubmitState('error');
      setSubmitMessage('Could not read the selected receipt image.');
    }
  };

  const handleOrderSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAiError('');
    if (!firstName.trim() || !lastName.trim()) {
      setSubmitState('error');
      setSubmitMessage('Please enter both your first and last name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setSubmitState('error');
      setSubmitMessage('Please enter a valid email address.');
      return;
    }
    if (activeLineItems.length === 0) {
      setSubmitState('error');
      setSubmitMessage('Please select at least one product to order.');
      return;
    }

    setSubmitState('loading');
    setSubmitMessage('');

    try {
      const res = await fetch('/api/order', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-visitor-session': getVisitorSessionId(),
        },
        body: JSON.stringify({
          firstName,
          lastName,
          email,
          phone,
          addressLine1,
          addressLine2,
          city,
          state: stateRegion,
          postalCode,
          country,
          lineItems: activeLineItems,
          items: activeLineItems.map((l) => `${l.name} (${l.quantity}x ${l.packagingSize})`),
          totalAmountNgn: orderTotalNgn,
          bulkOrderDetails,
          orderNotes,
          deliveryMethod,
          paymentMethod,
          transactionRef,
          paymentReceiptImage,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setSubmitState('error');
        setSubmitMessage(data.error || 'Could not submit your request. Please check your entries.');
        return;
      }

      const newOrderId = data.referenceId;
      setOrderRef(newOrderId);
      setSubmitState('success');
      setSubmitMessage(data.message);

      // Run Gemini AI payment verification automatically when receipt or transaction ref is supplied
      if (paymentMethod === 'Bank Transfer' && (paymentReceiptImage || transactionRef.trim())) {
        setAiVerifying(true);
        try {
          const verifyRes = await fetch('/api/verify-payment', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              orderId: newOrderId,
              receiptImageBase64: paymentReceiptImage,
              transactionRef: transactionRef.trim(),
            }),
          });
          const verifyData = await verifyRes.json();
          if (verifyRes.ok && verifyData.ok && verifyData.aiVerificationResult) {
            setAiResult(verifyData.aiVerificationResult);
          } else {
            setAiError(verifyData.error || 'AI receipt check could not finish automatically.');
          }
        } catch {
          setAiError('Could not reach AI verification service. Our accounts team will review manually.');
        } finally {
          setAiVerifying(false);
        }
      }
    } catch {
      setSubmitState('error');
      setSubmitMessage('Unable to connect right now. Please try again or reach us on WhatsApp.');
    }
  };

  const handleLookupOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lookupId.trim()) return;
    setLookupLoading(true);
    setLookupError('');
    setLookupResult(null);
    try {
      const res = await fetch(`/api/orders/lookup/${encodeURIComponent(lookupId.trim())}`);
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setLookupError(data.error || 'Order reference not found.');
      } else {
        setLookupResult(data.order);
      }
    } catch {
      setLookupError('Unable to check order status right now.');
    } finally {
      setLookupLoading(false);
    }
  };

  const resetForm = () => {
    setFirstName('');
    setLastName('');
    setEmail('');
    setPhone('');
    setAddressLine1('');
    setAddressLine2('');
    setCity('');
    setStateRegion('');
    setPostalCode('');
    setCountry('Nigeria');
    setBulkOrderDetails('');
    setOrderNotes('');
    setTransactionRef('');
    setPaymentReceiptImage('');
    setReceiptFileName('');
    setSubmitState('idle');
    setOrderRef('');
    setSubmitMessage('');
    setAiResult(null);
    setAiError('');
  };

  const highlightedProducts = products.filter((p) => p.highlighted);
  const partnerTestimonial = testimonials.find((t) => !t.featuredOnHome) || testimonials[0];

  return (
    <div>
      {/* 1. HERO BANNER */}
      <section className="relative min-h-[420px] md:min-h-[480px] flex items-center overflow-hidden bg-[#181e19]">
        <HeroBackdrop imageUrl={ASSETS.subscribeBg} overlayClassName="bg-[#181e19]/78" />
        <div className="relative z-10 max-w-[1200px] w-full mx-auto px-5 sm:px-8 pt-28 pb-16">
          <div className="max-w-3xl">
            <AnimatedRule immediate delay={0.04} className="w-16 h-[3px] bg-[#1ecd56] mb-5" />
            <Reveal animation="fadeInUp" immediate delay={0.08}>
              <h1 className="font-display text-4xl sm:text-5xl lg:text-[54px] font-semibold text-white leading-tight">
                Our Products &amp; Services
              </h1>
            </Reveal>
            <Reveal animation="fadeInUp" immediate delay={0.16}>
              <p className="mt-5 text-white/90 text-base sm:text-[17px] leading-[1.78]">
                At {settings.companyName}, we are committed to nourishing lives through a wide range
                of high-quality, natural food products and professional agribusiness services. Order
                directly online and pay via Bank Transfer with instant AI receipt verification.
              </p>
            </Reveal>
          </div>
        </div>
      </section>

      {/* 2. DYNAMIC SERVICES OVERVIEW */}
      {services.length > 0 && (
        <section id="services" className="py-20 md:py-24 bg-white scroll-mt-24 overflow-x-clip">
          <div className="max-w-[1200px] mx-auto px-5 sm:px-8 space-y-20">
            {services.map((svc, idx) => {
              const reversed = idx % 2 === 1;
              return (
                <div
                  key={svc.id}
                  className={`grid grid-cols-1 lg:grid-cols-12 gap-10 items-center ${
                    idx > 0 ? 'pt-10 border-t border-[#e2ebe2]' : ''
                  }`}
                >
                  <Reveal
                    animation={reversed ? 'fadeInRight' : 'fadeInLeft'}
                    className={`lg:col-span-6 ${reversed ? 'lg:order-2' : ''}`}
                  >
                    <div className="group overflow-hidden border border-[#e2ebe2] bg-[#f1f6f2]">
                      <SafeImage
                        src={svc.image}
                        alt={svc.title}
                        loading="lazy"
                        className="w-full aspect-[16/10] object-cover vil-img-zoom"
                      />
                    </div>
                  </Reveal>
                  <Reveal
                    animation={reversed ? 'fadeInLeft' : 'fadeInRight'}
                    delay={0.08}
                    className={`lg:col-span-6 ${reversed ? 'lg:order-1' : ''}`}
                  >
                    <AnimatedRule className="w-12 h-[2px] bg-[#1ecd56] mb-3.5" />
                    <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#181e19] mb-4">
                      {svc.title}
                    </h2>
                    <p className="text-[#5f695f] text-base leading-relaxed mb-5">
                      {svc.description}
                    </p>
                    {svc.bullets.length > 0 && (
                      <ul className="space-y-2.5">
                        {svc.bullets.map((bullet) => (
                          <li
                            key={bullet}
                            className="flex items-start gap-3 font-display text-[15px] font-medium text-[#181e19] transition-transform duration-200 hover:translate-x-1"
                          >
                            <Check className="w-4 h-4 text-[#1ecd56] shrink-0 mt-1 stroke-[2.5]" />
                            <span>{bullet}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </Reveal>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* 3. OUR PRODUCTS & HIGHLIGHTED CATALOG */}
      <section className="py-20 md:py-24 bg-[#f1f6f2] overflow-x-clip">
        <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center mb-16">
            <Reveal animation="fadeInLeft" className="lg:col-span-7">
              <div className="group overflow-hidden border border-[#e2ebe2] bg-white p-4">
                <SafeImage
                  src={ASSETS.productsComposite}
                  alt="Royal Value Foods product range composite"
                  loading="lazy"
                  className="w-full h-auto object-contain vil-img-zoom"
                />
              </div>
            </Reveal>
            <Reveal animation="fadeInRight" delay={0.08} className="lg:col-span-5">
              <AnimatedRule className="w-14 h-[2px] bg-[#1ecd56] mb-4" />
              <h2 className="font-display text-3xl sm:text-[36px] font-semibold text-[#181e19] mb-6">
                Our Products
              </h2>
              <ul className="space-y-3">
                {products.slice(0, 7).map((item) => (
                  <li
                    key={item.id}
                    className="flex items-center justify-between gap-3 font-display text-sm sm:text-base font-medium text-[#181e19] border-b border-[#d8e4d8] pb-2 transition-transform duration-200 hover:translate-x-1"
                  >
                    <span className="flex items-center gap-3">
                      <span className="w-5 h-5 rounded-full bg-[#1ecd56] text-white flex items-center justify-center shrink-0">
                        <Check className="w-3 h-3 stroke-[2.5]" />
                      </span>
                      <span>{item.name}</span>
                    </span>
                    <span className="text-xs font-semibold text-[#181e19] tabular-nums">
                      ₦{item.priceNgn.toLocaleString()}
                    </span>
                  </li>
                ))}
              </ul>
            </Reveal>
          </div>

          <Reveal animation="fadeInUp">
            <h3 className="font-display text-2xl sm:text-3xl font-semibold text-[#181e19] mb-8">
              Highlighted Products
            </h3>
          </Reveal>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {(highlightedProducts.length > 0 ? highlightedProducts : products.slice(0, 6)).map(
              (item, idx) => (
                <Reveal key={item.id} animation="fadeInUp" delay={(idx % 2) * 0.08}>
                  <div className="group vil-card h-full bg-white border border-[#e2ebe2] p-7 flex flex-col justify-between gap-4">
                    <div>
                      <div className="flex items-start justify-between gap-3 mb-2">
                        <h4 className="font-display text-lg font-semibold text-[#181e19] transition-colors duration-200 group-hover:text-[#1ecd56]">
                          <span className="text-[#1ecd56] tabular-nums mr-2">
                            {String(idx + 1).padStart(2, '0')}.
                          </span>
                          {item.name}
                        </h4>
                        <span className="font-display text-sm font-semibold text-[#181e19] tabular-nums shrink-0">
                          ₦{item.priceNgn.toLocaleString()}
                        </span>
                      </div>
                      <p className="text-sm sm:text-[15px] text-[#5f695f] leading-[1.78]">
                        {item.description}
                      </p>
                    </div>
                    <div className="flex items-center justify-between pt-3 border-t border-[#e2ebe2]">
                      <span className="text-xs font-display text-[#5f695f]">{item.unitLabel}</span>
                      <a
                        href="#request-form"
                        onClick={() => {
                          if (!cart[item.id]?.selected) toggleProduct(item.id);
                        }}
                        className="font-display text-xs font-semibold text-[#1ecd56] hover:text-[#181e19] transition-colors"
                      >
                        + Add to Order Form
                      </a>
                    </div>
                  </div>
                </Reveal>
              )
            )}
          </div>
        </div>
      </section>

      {/* 4. PARTNER TESTIMONIAL SPOTLIGHT */}
      {partnerTestimonial && (
        <section className="py-16 md:py-20 bg-white border-b border-[#e2ebe2]">
          <div className="max-w-[1100px] mx-auto px-5 sm:px-8">
            <Reveal animation="fadeInLeft">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center bg-[#f8f7f2] border border-[#e2ebe2] p-8 sm:p-12">
                <div className="lg:col-span-8">
                  <p className="text-[#181e19] text-lg sm:text-xl leading-[1.75] italic">
                    “{partnerTestimonial.quote}”
                  </p>
                  <AnimatedRule className="w-14 h-[2px] bg-[#1ecd56] my-5" />
                  <p className="font-display text-lg font-semibold text-[#181e19]">
                    {partnerTestimonial.author}
                  </p>
                  <p className="font-display text-xs text-[#5f695f] mt-0.5">
                    {partnerTestimonial.role}
                  </p>
                </div>
                <div className="lg:col-span-4">
                  <div className="group relative pl-4 pb-4">
                    <div
                      className="absolute left-0 bottom-0 w-4/5 h-4/5 vil-dots-bg opacity-70 pointer-events-none transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:-translate-x-1 group-hover:translate-y-1"
                      aria-hidden="true"
                    />
                    <div className="relative overflow-hidden border border-[#e2ebe2] bg-white">
                      <SafeImage
                        src={ASSETS.ceoPortrait}
                        alt={settings.ceoName}
                        loading="lazy"
                        className="w-full aspect-[4/5] object-cover object-top vil-img-zoom"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </Reveal>
          </div>
        </section>
      )}

      {/* 5. INTERACTIVE ORDER & BANK TRANSFER CHECKOUT WITH GEMINI AI VERIFICATION */}
      <section id="request-form" className="py-20 md:py-24 bg-[#f1f6f2] scroll-mt-24">
        <div className="max-w-[1000px] mx-auto px-5 sm:px-8">
          <Reveal animation="fadeInDown" className="text-center mb-10">
            <AnimatedRule origin="center" className="w-14 h-[2px] bg-[#1ecd56] mx-auto mb-4" />
            <h2 className="font-display text-3xl sm:text-[40px] font-semibold text-[#181e19]">
              Order Products &amp; Pay via Bank Transfer
            </h2>
            <p className="mt-3 text-[#5f695f] text-base max-w-2xl mx-auto">
              Select your Royal Value Foods items below, transfer the calculated total to our
              official bank account, and upload your receipt for instant AI payment verification.
            </p>
          </Reveal>

          <Reveal animation="fadeInUp">
            <div className="bg-white border border-[#e2ebe2] p-6 sm:p-10 shadow-xs">
              {submitState === 'success' ? (
                <div className="py-8 text-center space-y-6">
                  <div className="w-16 h-16 rounded-full bg-[#1ecd56]/15 text-[#1ecd56] flex items-center justify-center mx-auto">
                    <CheckCircle2 className="w-9 h-9" />
                  </div>
                  <div>
                    <h3 className="font-display text-2xl font-semibold text-[#181e19]">
                      Order Submitted Successfully
                    </h3>
                    <p className="font-display text-sm font-medium text-[#181e19] mt-2 tabular-nums">
                      Order Reference: <span className="text-[#1ecd56] font-bold">{orderRef}</span> ·
                      Total: <strong>₦{orderTotalNgn.toLocaleString()}</strong>
                    </p>
                  </div>

                  {aiVerifying && (
                    <div className="bg-[#f1f6f2] border border-[#e2ebe2] p-5 max-w-lg mx-auto flex items-center justify-center gap-3">
                      <Loader2 className="w-5 h-5 text-[#1ecd56] animate-spin shrink-0" />
                      <span className="font-display text-sm font-medium text-[#181e19]">
                        AI Payment Verifier is scanning your bank transfer receipt...
                      </span>
                    </div>
                  )}

                  {aiResult && (
                    <div
                      className={`p-6 max-w-xl mx-auto border text-left space-y-3 ${
                        aiResult.verified
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                          : 'bg-amber-50 border-amber-200 text-amber-950'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 font-display font-semibold text-sm">
                          <Sparkles className="w-4 h-4 text-[#1ecd56]" />
                          <span>
                            {aiResult.verified
                              ? 'AI Payment Receipt Verified'
                              : 'Needs Manual Accounts Review'}
                          </span>
                        </div>
                        <span className="font-mono text-xs font-bold tabular-nums px-2.5 py-0.5 bg-white border border-black/10">
                          {aiResult.confidence}% match
                        </span>
                      </div>
                      <p className="text-sm leading-relaxed">{aiResult.reason}</p>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-2 border-t border-black/10 text-xs">
                        {aiResult.detectedBank && (
                          <div>
                            <span className="opacity-70 block">Bank</span>
                            <strong>{aiResult.detectedBank}</strong>
                          </div>
                        )}
                        {aiResult.detectedAmount && (
                          <div>
                            <span className="opacity-70 block">Amount Detected</span>
                            <strong className="tabular-nums">{aiResult.detectedAmount}</strong>
                          </div>
                        )}
                        {aiResult.detectedAccountNumber && (
                          <div>
                            <span className="opacity-70 block">Account</span>
                            <strong className="font-mono">{aiResult.detectedAccountNumber}</strong>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {aiError && (
                    <div className="p-4 max-w-lg mx-auto bg-amber-50 border border-amber-200 text-amber-900 text-xs font-display">
                      {aiError}
                    </div>
                  )}

                  <p className="text-[#5f695f] max-w-lg mx-auto text-sm leading-relaxed">
                    {submitMessage} Save your reference number ({orderRef}) to check your payment
                    and dispatch status anytime below.
                  </p>

                  <div className="flex flex-wrap justify-center gap-4 pt-2">
                    <button type="button" onClick={resetForm} className="vil-btn-outline">
                      Place Another Order
                    </button>
                    <a
                      href={`${settings.socialLinks.whatsapp}?text=${encodeURIComponent(
                        `Hello ${settings.companyName}, I placed order ${orderRef} (Total: ₦${orderTotalNgn.toLocaleString()}) via Bank Transfer.`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="vil-btn-solid"
                    >
                      <WhatsAppIcon className="w-4 h-4" />
                      <span>Confirm on WhatsApp</span>
                    </a>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleOrderSubmit} noValidate className="space-y-9">
                  {/* Step 1: Select Products & Quantities */}
                  <div>
                    <div className="flex items-center justify-between pb-3 border-b border-[#e2ebe2] mb-5">
                      <h3 className="font-display text-lg font-semibold text-[#181e19] flex items-center gap-2">
                        <ShoppingCart className="w-5 h-5 text-[#1ecd56]" />
                        <span>1. Select Products &amp; Quantities</span>
                      </h3>
                      <span className="font-display text-sm font-semibold text-[#181e19] tabular-nums">
                        Total: <span className="text-[#1ecd56]">₦{orderTotalNgn.toLocaleString()}</span>
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                      {products.filter((p) => p.inStock).map((product) => {
                        const sel = cart[product.id];
                        const checked = Boolean(sel?.selected);
                        const pkg = sel?.packagingSize || '5 kg';
                        const mult = PACKAGING_MULTIPLIER[pkg] ?? 1;
                        const computedUnit = Math.round(product.priceNgn * mult);

                        return (
                          <div
                            key={product.id}
                            className={`p-4 border transition-colors ${
                              checked
                                ? 'border-[#1ecd56] bg-[#f1f6f2]'
                                : 'border-[#e2ebe2] bg-white hover:border-[#a4b6a4]'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-3">
                              <label className="flex items-start gap-3 cursor-pointer flex-1">
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={() => toggleProduct(product.id)}
                                  className="w-4 h-4 mt-1 accent-[#1ecd56] shrink-0"
                                />
                                <div>
                                  <span className="block font-display text-sm font-semibold text-[#181e19]">
                                    {product.name}
                                  </span>
                                  <span className="block text-xs text-[#5f695f] tabular-nums">
                                    ₦{computedUnit.toLocaleString()} · {pkg}
                                  </span>
                                </div>
                              </label>
                            </div>

                            {checked && (
                              <div className="mt-3 pt-3 border-t border-[#d8e4d8] flex flex-wrap items-center justify-between gap-3">
                                <select
                                  aria-label={`Packaging size for ${product.name}`}
                                  value={pkg}
                                  onChange={(e) => updateCartPkg(product.id, e.target.value)}
                                  className="bg-white border border-[#d4dfd4] px-2.5 py-1.5 text-xs text-[#181e19] focus:outline-none focus:border-[#1ecd56]"
                                >
                                  {(product.packagingSizes || ['1 kg', '5 kg', '10 kg', 'Bulk order']).map(
                                    (sz) => (
                                      <option key={sz} value={sz}>
                                        {sz}
                                      </option>
                                    )
                                  )}
                                </select>

                                <div className="inline-flex items-center border border-[#d4dfd4] bg-white">
                                  <button
                                    type="button"
                                    onClick={() => updateCartQty(product.id, -1)}
                                    aria-label={`Decrease quantity for ${product.name}`}
                                    className="w-8 h-8 flex items-center justify-center text-[#181e19] hover:bg-[#f1f6f2] cursor-pointer"
                                  >
                                    <Minus className="w-3.5 h-3.5" />
                                  </button>
                                  <span className="w-9 text-center font-mono text-xs font-semibold text-[#181e19] tabular-nums">
                                    {sel.quantity}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => updateCartQty(product.id, 1)}
                                    aria-label={`Increase quantity for ${product.name}`}
                                    className="w-8 h-8 flex items-center justify-center text-[#181e19] hover:bg-[#f1f6f2] cursor-pointer"
                                  >
                                    <Plus className="w-3.5 h-3.5" />
                                  </button>
                                </div>

                                <span className="font-mono text-xs font-bold text-[#181e19] tabular-nums">
                                  ₦{(computedUnit * sel.quantity).toLocaleString()}
                                </span>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Step 2: Customer & Delivery Details */}
                  <div>
                    <h3 className="font-display text-lg font-semibold text-[#181e19] pb-3 border-b border-[#e2ebe2] mb-5">
                      2. Customer &amp; Delivery Information
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label htmlFor="ord-first" className="block text-sm font-medium text-[#181e19] mb-1.5">
                          First Name <span className="text-rose-600">*</span>
                        </label>
                        <input
                          id="ord-first"
                          type="text"
                          required
                          value={firstName}
                          onChange={(e) => setFirstName(e.target.value)}
                          placeholder="First name"
                          className="w-full border border-[#d4dfd4] px-4 py-3 text-sm text-[#181e19] focus:outline-none focus:border-[#1ecd56]"
                        />
                      </div>
                      <div>
                        <label htmlFor="ord-last" className="block text-sm font-medium text-[#181e19] mb-1.5">
                          Last Name <span className="text-rose-600">*</span>
                        </label>
                        <input
                          id="ord-last"
                          type="text"
                          required
                          value={lastName}
                          onChange={(e) => setLastName(e.target.value)}
                          placeholder="Last name"
                          className="w-full border border-[#d4dfd4] px-4 py-3 text-sm text-[#181e19] focus:outline-none focus:border-[#1ecd56]"
                        />
                      </div>
                      <div>
                        <label htmlFor="ord-email" className="block text-sm font-medium text-[#181e19] mb-1.5">
                          Email <span className="text-rose-600">*</span>
                        </label>
                        <input
                          id="ord-email"
                          type="email"
                          required
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="you@example.com"
                          className="w-full border border-[#d4dfd4] px-4 py-3 text-sm text-[#181e19] focus:outline-none focus:border-[#1ecd56]"
                        />
                      </div>
                      <div>
                        <label htmlFor="ord-phone" className="block text-sm font-medium text-[#181e19] mb-1.5">
                          Phone Number
                        </label>
                        <input
                          id="ord-phone"
                          type="tel"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="+234 ..."
                          className="w-full border border-[#d4dfd4] px-4 py-3 text-sm text-[#181e19] focus:outline-none focus:border-[#1ecd56]"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label htmlFor="ord-addr1" className="block text-sm font-medium text-[#181e19] mb-1.5">
                          Delivery Street Address
                        </label>
                        <input
                          id="ord-addr1"
                          type="text"
                          value={addressLine1}
                          onChange={(e) => setAddressLine1(e.target.value)}
                          placeholder="House number, street, landmark"
                          className="w-full border border-[#d4dfd4] px-4 py-3 text-sm text-[#181e19] focus:outline-none focus:border-[#1ecd56]"
                        />
                      </div>
                      <div>
                        <label htmlFor="ord-city" className="block text-sm font-medium text-[#181e19] mb-1.5">
                          City
                        </label>
                        <input
                          id="ord-city"
                          type="text"
                          value={city}
                          onChange={(e) => setCity(e.target.value)}
                          className="w-full border border-[#d4dfd4] px-4 py-3 text-sm text-[#181e19] focus:outline-none focus:border-[#1ecd56]"
                        />
                      </div>
                      <div>
                        <label htmlFor="ord-state" className="block text-sm font-medium text-[#181e19] mb-1.5">
                          State / Region
                        </label>
                        <input
                          id="ord-state"
                          type="text"
                          value={stateRegion}
                          onChange={(e) => setStateRegion(e.target.value)}
                          className="w-full border border-[#d4dfd4] px-4 py-3 text-sm text-[#181e19] focus:outline-none focus:border-[#1ecd56]"
                        />
                      </div>
                      <div>
                        <label htmlFor="ord-country" className="block text-sm font-medium text-[#181e19] mb-1.5">
                          Country
                        </label>
                        <select
                          id="ord-country"
                          value={country}
                          onChange={(e) => setCountry(e.target.value)}
                          className="w-full border border-[#d4dfd4] bg-white px-4 py-3 text-sm text-[#181e19] focus:outline-none focus:border-[#1ecd56]"
                        >
                          {COUNTRIES.map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label htmlFor="ord-delivery" className="block text-sm font-medium text-[#181e19] mb-1.5">
                          Delivery Method
                        </label>
                        <select
                          id="ord-delivery"
                          value={deliveryMethod}
                          onChange={(e) => setDeliveryMethod(e.target.value)}
                          className="w-full border border-[#d4dfd4] bg-white px-4 py-3 text-sm text-[#181e19] focus:outline-none focus:border-[#1ecd56]"
                        >
                          <option value="Home Delivery">Home Delivery</option>
                          <option value="Factory / Office Pickup">Factory / Office Pickup</option>
                        </select>
                      </div>
                      <div className="sm:col-span-2">
                        <label htmlFor="ord-notes" className="block text-sm font-medium text-[#181e19] mb-1.5">
                          Bulk Order Details / Special Notes (Optional)
                        </label>
                        <textarea
                          id="ord-notes"
                          rows={2}
                          value={orderNotes}
                          onChange={(e) => setOrderNotes(e.target.value)}
                          placeholder="Delivery timing, wholesale requests, or custom instructions..."
                          className="w-full border border-[#d4dfd4] px-4 py-3 text-sm text-[#181e19] focus:outline-none focus:border-[#1ecd56]"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Step 3: Bank Transfer & AI Payment Verification */}
                  <div>
                    <h3 className="font-display text-lg font-semibold text-[#181e19] pb-3 border-b border-[#e2ebe2] mb-5">
                      3. Bank Transfer &amp; AI Payment Verification
                    </h3>

                    <div className="bg-[#f8f7f2] border-2 border-[#1ecd56]/55 p-6 space-y-5">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="flex items-start gap-3">
                          <div className="w-10 h-10 bg-white border border-[#e2ebe2] flex items-center justify-center shrink-0">
                            <Building className="w-5 h-5 text-[#1ecd56]" />
                          </div>
                          <div>
                            <h4 className="font-display text-base font-semibold text-[#181e19]">
                              Official Company Bank Account
                            </h4>
                            <p className="text-xs text-[#5f695f] mt-0.5">
                              {settings.bankDetails.instructions}
                            </p>
                          </div>
                        </div>
                        <div className="bg-[#181e19] text-white px-4 py-2.5 text-right shrink-0">
                          <span className="block text-[11px] text-white/70 font-display">
                            Amount Due
                          </span>
                          <span className="font-mono text-lg font-bold text-[#1ecd56] tabular-nums">
                            ₦{orderTotalNgn.toLocaleString()}
                          </span>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-white p-4 border border-[#e2ebe2] text-sm">
                        <div>
                          <span className="block text-xs text-[#5f695f]">Bank Name</span>
                          <strong className="text-[#181e19]">{settings.bankDetails.bankName}</strong>
                        </div>
                        <div>
                          <span className="block text-xs text-[#5f695f]">Account Name</span>
                          <strong className="text-[#181e19]">
                            {settings.bankDetails.accountName}
                          </strong>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <span className="block text-xs text-[#5f695f]">Account Number</span>
                            <strong className="font-mono text-base text-[#1ecd56] tabular-nums">
                              {settings.bankDetails.accountNumber}
                            </strong>
                          </div>
                          <button
                            type="button"
                            onClick={handleCopyAccount}
                            className="inline-flex items-center gap-1 text-xs font-display font-medium px-2.5 py-1.5 border border-[#e2ebe2] hover:border-[#1ecd56] text-[#181e19] cursor-pointer"
                          >
                            <Copy className="w-3.5 h-3.5" />
                            <span>{copiedAcct ? 'Copied' : 'Copy'}</span>
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-2">
                        <div>
                          <label
                            htmlFor="ord-txref"
                            className="block text-sm font-medium text-[#181e19] mb-1.5"
                          >
                            Bank Transfer Reference / Session ID
                          </label>
                          <input
                            id="ord-txref"
                            type="text"
                            value={transactionRef}
                            onChange={(e) => setTransactionRef(e.target.value)}
                            placeholder="e.g., 000013261202..."
                            className="w-full bg-white border border-[#d4dfd4] px-4 py-3 text-sm font-mono text-[#181e19] focus:outline-none focus:border-[#1ecd56]"
                          />
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-[#181e19] mb-1.5">
                            Upload Transfer Receipt Screenshot (Recommended)
                          </label>
                          <div className="flex items-center gap-3">
                            <label className="inline-flex items-center justify-center gap-2 px-4 py-3 bg-white hover:bg-[#f1f6f2] border border-[#d4dfd4] text-sm font-display font-medium text-[#181e19] cursor-pointer">
                              <Upload className="w-4 h-4 text-[#1ecd56]" />
                              <span>{receiptFileName ? 'Replace Receipt' : 'Upload Receipt'}</span>
                              <input
                                type="file"
                                accept="image/*"
                                onChange={handleReceiptUpload}
                                className="hidden"
                              />
                            </label>
                            {receiptFileName && (
                              <span className="text-xs text-emerald-700 font-medium truncate max-w-[180px]">
                                ✓ {receiptFileName}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {paymentReceiptImage && (
                        <div className="flex items-center gap-4 bg-white border border-[#e2ebe2] p-3">
                          <img
                            src={paymentReceiptImage}
                            alt="Uploaded payment receipt preview"
                            className="w-16 h-16 object-cover border border-[#e2ebe2]"
                          />
                          <div className="text-xs text-[#5f695f]">
                            <p className="font-display font-semibold text-[#181e19]">
                              Receipt attached for AI verification
                            </p>
                            <p>
                              Gemini AI will read this screenshot upon submission to verify your
                              bank transfer automatically.
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {submitState === 'error' && (
                    <div
                      role="alert"
                      className="flex items-center gap-2.5 text-sm text-rose-700 bg-rose-50 border border-rose-200 px-4 py-3 font-display"
                    >
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{submitMessage}</span>
                    </div>
                  )}

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2 border-t border-[#e2ebe2]">
                    <p className="text-xs text-[#5f695f] font-display">
                      {activeLineItems.length} product(s) selected · Total{' '}
                      <strong className="text-[#181e19] tabular-nums">
                        ₦{orderTotalNgn.toLocaleString()}
                      </strong>
                    </p>
                    <button
                      type="submit"
                      disabled={submitState === 'loading'}
                      className="vil-btn-solid px-9 py-4 disabled:opacity-70"
                    >
                      {submitState === 'loading' ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Submitting Order...</span>
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-4 h-4" />
                          <span>Place Order &amp; Verify Payment</span>
                        </>
                      )}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </Reveal>

          {/* Order & Payment Status Tracker */}
          <div className="mt-10 bg-white border border-[#e2ebe2] p-6 sm:p-8">
            <h3 className="font-display text-lg font-semibold text-[#181e19] mb-2">
              Track Order &amp; Payment Verification Status
            </h3>
            <p className="text-sm text-[#5f695f] mb-4">
              Already placed an order? Enter your order reference (e.g.,{' '}
              <code className="font-mono text-xs bg-[#f1f6f2] px-1.5 py-0.5">VIL-ORD-2026-991A</code>
              ) to check your AI verification and confirmation status.
            </p>
            <form onSubmit={handleLookupOrder} className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                value={lookupId}
                onChange={(e) => setLookupId(e.target.value)}
                placeholder="Enter Order Reference ID"
                className="flex-1 border border-[#d4dfd4] px-4 py-3 text-sm font-mono text-[#181e19] focus:outline-none focus:border-[#1ecd56]"
              />
              <button
                type="submit"
                disabled={lookupLoading}
                className="vil-btn-outline shrink-0"
              >
                <Search className="w-4 h-4" />
                <span>{lookupLoading ? 'Checking...' : 'Check Status'}</span>
              </button>
            </form>

            {lookupError && (
              <p className="mt-3 text-xs text-rose-600 font-display">{lookupError}</p>
            )}

            {lookupResult && (
              <div className="mt-4 bg-[#f1f6f2] border border-[#e2ebe2] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-sm">
                <div>
                  <p className="font-display font-semibold text-[#181e19]">
                    {lookupResult.id} · {lookupResult.customer}
                  </p>
                  <p className="text-xs text-[#5f695f] mt-0.5">
                    {lookupResult.items.join(', ')} ·{' '}
                    <strong className="tabular-nums">
                      ₦{lookupResult.totalAmountNgn.toLocaleString()}
                    </strong>
                  </p>
                </div>
                <span className="font-display text-xs font-semibold px-3 py-1.5 bg-white border border-[#1ecd56] text-[#181e19] self-start sm:self-auto">
                  Status: {lookupResult.paymentStatus}
                </span>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 6. SUBSCRIBE */}
      <SubscribeSection source="products" />
    </div>
  );
}
