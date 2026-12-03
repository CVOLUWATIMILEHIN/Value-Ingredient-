import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertCircle,
  ArrowLeft,
  BadgeCheck,
  BookOpen,
  Briefcase,
  Building2,
  CheckCircle2,
  Copy,
  CreditCard,
  Download,
  Edit3,
  ExternalLink,
  Eye,
  FileImage,
  FileText,
  Globe,
  Image as ImageIcon,
  LayoutDashboard,
  Lock,
  LogOut,
  Mail,
  Menu,
  MessageSquareQuote,
  Package,
  Plus,
  RefreshCw,
  Save,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Trash2,
  Upload,
  UserCog,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import { useCms } from '../context/CmsContext';
import { useRouter } from '../context/RouterContext';
import { AdminUsersTab } from '../components/admin/AdminUsersTab';
import { CmsPagesTab } from '../components/admin/CmsPagesTab';
import { BlogPostsTab } from '../components/admin/BlogPostsTab';
import { AuditLogTab } from '../components/admin/AuditLogTab';
import { fileToCompressedDataUrl } from '../utils/imageCompress';
import { trackAdminLeave } from '../utils/visitorTracking';
import type {
  AdminRole,
  AdminSessionRecord,
  AdminUserPublic,
  AuditLogEntry,
  CmsBlogPost,
  CmsCustomPage,
  CmsGalleryItem,
  CmsMediaItem,
  CmsProduct,
  CmsService,
  CmsSiteSettings,
  CmsTestimonial,
  ContactRecord,
  OrderRecord,
  PageRoute,
  PaymentStatus,
  SubscriberRecord,
  VisitorSessionRecord,
} from '../types/cms';

type AdminTab =
  | 'overview'
  | 'orders'
  | 'pages'
  | 'blog'
  | 'products'
  | 'services'
  | 'content'
  | 'media'
  | 'inbox'
  | 'users'
  | 'audit';

interface CurrentAdminInfo {
  id: string;
  name: string;
  email: string;
  role: AdminRole;
  isEnvOwner: boolean;
}

interface AdminDataset {
  currentUser: CurrentAdminInfo;
  adminUsers: AdminUserPublic[];
  settings: CmsSiteSettings;
  products: CmsProduct[];
  services: CmsService[];
  testimonials: CmsTestimonial[];
  gallery: CmsGalleryItem[];
  pages: CmsCustomPage[];
  posts: CmsBlogPost[];
  media: CmsMediaItem[];
  orders: OrderRecord[];
  contacts: ContactRecord[];
  subscribers: SubscriberRecord[];
  auditLogs: AuditLogEntry[];
  adminSessions: AdminSessionRecord[];
  visitorSessions: VisitorSessionRecord[];
}

function formatNgn(amount: number): string {
  return `₦${Math.round(amount || 0).toLocaleString('en-NG')}`;
}

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleString('en-NG', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

function downloadCsv(filename: string, headers: string[], rows: Array<Array<string | number>>) {
  const escapeCell = (val: string | number) => {
    const s = String(val ?? '');
    if (s.includes(',') || s.includes('"') || s.includes('\n')) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };
  const csvContent = [
    headers.map(escapeCell).join(','),
    ...rows.map((r) => r.map(escapeCell).join(',')),
  ].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function statusBadgeStyle(status: PaymentStatus): string {
  switch (status) {
    case 'Confirmed':
      return 'bg-emerald-50 text-emerald-800 border-emerald-200';
    case 'AI Verified':
      return 'bg-teal-50 text-teal-800 border-teal-200';
    case 'Rejected':
      return 'bg-rose-50 text-rose-800 border-rose-200';
    default:
      return 'bg-amber-50 text-amber-800 border-amber-200';
  }
}

function roleLabel(role: AdminRole): string {
  if (role === 'super_admin') return 'Super Admin';
  if (role === 'admin') return 'Manager Admin (No Delete)';
  if (role === 'finance_manager') return 'Finance Manager';
  return 'Content Editor';
}

export function AdminPage() {
  const { navigate } = useRouter();
  const { adminToken, setAdminToken, refreshCms } = useCms();

  // Auth status & form state
  const [authChecking, setAuthChecking] = useState(true);
  const [isClaimed, setIsClaimed] = useState(false);
  const [hasUsers, setHasUsers] = useState(false);
  const [usingEnvPasscode, setUsingEnvPasscode] = useState(false);
  const [setupName, setSetupName] = useState('');
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [confirmPasswordInput, setConfirmPasswordInput] = useState('');
  const [authError, setAuthError] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  // Portal workspace state
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [data, setData] = useState<AdminDataset | null>(null);
  const [loadingData, setLoadingData] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Orders & Payment Records state
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState<'ALL' | PaymentStatus>('ALL');
  const [verifyingOrderId, setVerifyingOrderId] = useState<string | null>(null);
  const [receiptPreviewOrder, setReceiptPreviewOrder] = useState<OrderRecord | null>(null);
  const [orderNoteDrafts, setOrderNoteDrafts] = useState<Record<string, string>>({});

  // Products CRUD state
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [productForm, setProductForm] = useState({
    name: '',
    shortTitle: '',
    category: 'Grains & Flours' as CmsProduct['category'],
    description: '',
    priceNgn: '5000',
    unitLabel: 'per 5 kg pack',
    packagingSizes: '1 kg, 5 kg, 10 kg, Bulk order',
    image: '/src/assets/vil/Untitled-design-3.png',
    featuredOnHome: true,
    highlighted: false,
    inStock: true,
  });
  const [savingProduct, setSavingProduct] = useState(false);
  const [uploadingField, setUploadingField] = useState<string | null>(null);

  // Services CRUD state
  const [editingServiceId, setEditingServiceId] = useState<string | null>(null);
  const [serviceForm, setServiceForm] = useState({
    title: '',
    description: '',
    bulletsText: '',
    image: '/src/assets/vil/1002421829-1024x682.jpg',
  });
  const [savingService, setSavingService] = useState(false);

  // Settings / Site Content draft
  const [settingsDraft, setSettingsDraft] = useState<CmsSiteSettings | null>(null);
  const [nigeriaPhonesText, setNigeriaPhonesText] = useState('');
  const [allEmailsText, setAllEmailsText] = useState('');
  const [savingSettings, setSavingSettings] = useState(false);

  // Media (Gallery & Testimonials) state
  const [galleryForm, setGalleryForm] = useState({
    src: '',
    caption: '',
    category: 'Products' as CmsGalleryItem['category'],
  });
  const [savingGallery, setSavingGallery] = useState(false);

  const [testimonialForm, setTestimonialForm] = useState({
    quote: '',
    author: '',
    role: 'Verified Royal Value Foods Customer',
    featuredOnHome: true,
  });
  const [savingTestimonial, setSavingTestimonial] = useState(false);

  const showToast = useCallback((type: 'success' | 'error', text: string) => {
    setToast({ type, text });
    window.setTimeout(() => {
      setToast((prev) => (prev?.text === text ? null : prev));
    }, 4500);
  }, []);

  const authHeaders = useCallback(
    (extra: Record<string, string> = {}): Record<string, string> => ({
      'Content-Type': 'application/json',
      ...(adminToken ? { Authorization: `Bearer ${adminToken}` } : {}),
      ...extra,
    }),
    [adminToken]
  );

  // Check admin auth status on load
  useEffect(() => {
    let active = true;
    async function checkAuth() {
      setAuthChecking(true);
      try {
        const res = await fetch('/api/admin/auth/status', {
          headers: adminToken ? { Authorization: `Bearer ${adminToken}` } : undefined,
        });
        const json = await res.json();
        if (!active) return;
        setIsClaimed(Boolean(json.isClaimed));
        setHasUsers(Boolean(json.hasUsers));
        setUsingEnvPasscode(Boolean(json.usingEnvPasscode));
        if (adminToken && !json.authenticated) {
          setAdminToken(null);
        }
      } catch {
        // Ignore network errors while checking status
      } finally {
        if (active) setAuthChecking(false);
      }
    }
    checkAuth();
    return () => {
      active = false;
    };
  }, [adminToken, setAdminToken]);

  const loadAdminData = useCallback(async () => {
    if (!adminToken) return;
    setLoadingData(true);
    try {
      const res = await fetch('/api/admin/data', {
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      if (res.status === 401) {
        setAdminToken(null);
        showToast('error', 'Admin session expired. Please sign in again.');
        return;
      }
      const json = await res.json();
      if (res.ok && json.ok) {
        const next: AdminDataset = {
          currentUser: json.currentUser,
          adminUsers: json.adminUsers || [],
          settings: json.settings,
          products: json.products || [],
          services: json.services || [],
          testimonials: json.testimonials || [],
          gallery: json.gallery || [],
          pages: json.pages || [],
          posts: json.posts || [],
          media: json.media || [],
          orders: json.orders || [],
          contacts: json.contacts || [],
          subscribers: json.subscribers || [],
          auditLogs: json.auditLogs || [],
          adminSessions: json.adminSessions || [],
          visitorSessions: json.visitorSessions || [],
        };
        setData(next);
        setSettingsDraft(next.settings);
        setNigeriaPhonesText((next.settings.nigeriaPhones || []).join(', '));
        setAllEmailsText((next.settings.allEmails || []).join(', '));
        const notes: Record<string, string> = {};
        next.orders.forEach((o) => {
          notes[o.id] = o.adminNote || '';
        });
        setOrderNoteDrafts(notes);
      } else {
        showToast('error', json.error || 'Could not load CMS records.');
      }
    } catch {
      showToast('error', 'Network error while loading CMS data.');
    } finally {
      setLoadingData(false);
    }
  }, [adminToken, setAdminToken, showToast]);

  useEffect(() => {
    if (adminToken) {
      loadAdminData();
    }
  }, [adminToken, loadAdminData]);

  // Track when an admin closes or leaves the /admin browser tab
  useEffect(() => {
    if (!adminToken) return;
    const handleUnload = () => {
      trackAdminLeave(adminToken, 'Closed Admin Page');
    };
    window.addEventListener('pagehide', handleUnload);
    window.addEventListener('beforeunload', handleUnload);
    return () => {
      window.removeEventListener('pagehide', handleUnload);
      window.removeEventListener('beforeunload', handleUnload);
    };
  }, [adminToken]);

  const handleSelectTab = useCallback(
    (tab: AdminTab) => {
      setActiveTab(tab);
      if (adminToken) {
        fetch('/api/admin/audit/activity', {
          method: 'POST',
          headers: authHeaders(),
          body: JSON.stringify({ tab }),
          keepalive: true,
        }).catch(() => {});
      }
    },
    [adminToken, authHeaders]
  );

  const handleLeaveToWebsite = useCallback(
    (target: PageRoute) => {
      if (adminToken) {
        trackAdminLeave(adminToken, `Navigated to Website (${target})`);
      }
      navigate(target);
    },
    [adminToken, navigate]
  );

  // --- Auth Handlers ---
  async function handleFirstRunSetup(e: React.FormEvent) {
    e.preventDefault();
    setAuthError('');
    if (!setupName.trim()) {
      setAuthError('Please enter your full name.');
      return;
    }
    if (!emailInput.trim()) {
      setAuthError('Please enter your admin email address.');
      return;
    }
    if (passwordInput.trim().length < 6) {
      setAuthError('Password must be at least 6 characters.');
      return;
    }
    if (passwordInput !== confirmPasswordInput) {
      setAuthError('Passwords do not match.');
      return;
    }
    setAuthBusy(true);
    try {
      const res = await fetch('/api/admin/auth/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: setupName.trim(),
          email: emailInput.trim(),
          password: passwordInput.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setAuthError(json.error || 'Failed to configure Super Admin account.');
        return;
      }
      setIsClaimed(true);
      setHasUsers(true);
      setPasswordInput('');
      setConfirmPasswordInput('');
      setAdminToken(json.token);
    } catch {
      setAuthError('Unable to reach server. Please try again.');
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setAuthError('');
    if (!passwordInput.trim()) {
      setAuthError('Please enter your password.');
      return;
    }
    setAuthBusy(true);
    try {
      const res = await fetch('/api/admin/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: emailInput.trim(),
          password: passwordInput.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setAuthError(json.error || 'Invalid credentials.');
        return;
      }
      setPasswordInput('');
      setAdminToken(json.token);
    } catch {
      setAuthError('Unable to reach server. Please try again.');
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleLogout() {
    if (adminToken) {
      try {
        await fetch('/api/admin/auth/logout', {
          method: 'POST',
          headers: authHeaders(),
        });
      } catch {
        // Proceed with client logout
      }
    }
    setAdminToken(null);
    setData(null);
  }

  // --- Image Upload Helper ---
  async function handleImageUpload(
    file: File,
    fieldKey: string,
    onUrlReady: (url: string) => void
  ) {
    if (!file.type.startsWith('image/')) {
      showToast('error', 'Please select a PNG, JPG, or WEBP image file.');
      return;
    }
    if (file.size > 12 * 1024 * 1024) {
      showToast('error', 'Image must be smaller than 12 MB.');
      return;
    }
    setUploadingField(fieldKey);
    try {
      const dataUrl = await fileToCompressedDataUrl(file);

      const res = await fetch('/api/admin/upload', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({ dataUrl, name: file.name }),
      });
      if (res.status === 401) {
        setAdminToken(null);
        return;
      }
      const json = await res.json();
      if (!res.ok || !json.ok) {
        showToast('error', json.error || 'Image upload failed.');
        return;
      }
      if (Array.isArray(json.media)) {
        setData((prev) => (prev ? { ...prev, media: json.media } : prev));
      }
      onUrlReady(json.url);
      showToast('success', 'Image uploaded and added to Media Library.');
    } catch {
      showToast('error', 'Error uploading image.');
    } finally {
      setUploadingField(null);
    }
  }

  async function handleDeleteMedia(id: string) {
    try {
      const res = await fetch(`/api/admin/media/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: authHeaders(),
      });
      if (res.status === 401) {
        setAdminToken(null);
        return;
      }
      const json = await res.json();
      if (res.ok && json.ok) {
        setData((prev) => (prev ? { ...prev, media: json.media } : prev));
        showToast('success', 'Media asset deleted.');
      }
    } catch {
      showToast('error', 'Failed to delete media item.');
    }
  }

  // --- Orders & Payment Handlers ---
  async function handleUpdateOrderStatus(orderId: string, status: PaymentStatus) {
    try {
      const res = await fetch(`/api/admin/orders/${encodeURIComponent(orderId)}/status`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          status,
          adminNote: orderNoteDrafts[orderId] ?? '',
        }),
      });
      if (res.status === 401) {
        setAdminToken(null);
        return;
      }
      const json = await res.json();
      if (!res.ok || !json.ok) {
        showToast('error', json.error || 'Could not update order status.');
        return;
      }
      setData((prev) => (prev ? { ...prev, orders: json.orders } : prev));
      showToast('success', `Order ${orderId} updated to "${status}".`);
    } catch {
      showToast('error', 'Network error updating order.');
    }
  }

  async function handleRunAiVerify(order: OrderRecord) {
    setVerifyingOrderId(order.id);
    try {
      const res = await fetch('/api/verify-payment', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          orderId: order.id,
          transactionRef: order.transactionRef || '',
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        showToast('error', json.error || 'AI payment verification failed.');
        return;
      }
      showToast(
        'success',
        `AI Verification completed (${json.aiVerificationResult?.confidence ?? 0}% confidence): ${json.paymentStatus}`
      );
      await loadAdminData();
    } catch {
      showToast('error', 'Network error running AI payment verification.');
    } finally {
      setVerifyingOrderId(null);
    }
  }

  async function handleDeleteOrder(orderId: string) {
    try {
      const res = await fetch(`/api/admin/orders/${encodeURIComponent(orderId)}`, {
        method: 'DELETE',
        headers: authHeaders(),
      });
      if (res.status === 401) {
        setAdminToken(null);
        return;
      }
      const json = await res.json();
      if (!res.ok || !json.ok) {
        showToast('error', json.error || 'Could not delete order.');
        return;
      }
      setData((prev) => (prev ? { ...prev, orders: json.orders } : prev));
      showToast('success', `Order ${orderId} deleted.`);
    } catch {
      showToast('error', 'Failed to delete order.');
    }
  }

  function handleExportOrdersCsv() {
    if (!data) return;
    downloadCsv(
      `vil-payment-records-${new Date().toISOString().slice(0, 10)}.csv`,
      [
        'Order ID',
        'Date',
        'Customer Name',
        'Email',
        'Phone',
        'Items',
        'Total (NGN)',
        'Delivery',
        'Payment Method',
        'Transaction Ref',
        'Payment Status',
        'AI Confidence %',
        'AI Detected Amount',
        'AI Detected Bank',
        'Admin Note',
      ],
      data.orders.map((o) => [
        o.id,
        o.submittedAt,
        `${o.firstName} ${o.lastName}`,
        o.email,
        o.phone,
        o.items.join(' | '),
        o.totalAmountNgn,
        o.deliveryMethod,
        o.paymentMethod,
        o.transactionRef || '',
        o.paymentStatus,
        o.aiVerificationResult ? o.aiVerificationResult.confidence : '',
        o.aiVerificationResult?.detectedAmount || '',
        o.aiVerificationResult?.detectedBank || '',
        o.adminNote || '',
      ])
    );
  }

  // --- Products CRUD Handlers ---
  function resetProductForm() {
    setEditingProductId(null);
    setProductForm({
      name: '',
      shortTitle: '',
      category: 'Grains & Flours',
      description: '',
      priceNgn: '5000',
      unitLabel: 'per 5 kg pack',
      packagingSizes: '1 kg, 5 kg, 10 kg, Bulk order',
      image: '/src/assets/vil/Untitled-design-3.png',
      featuredOnHome: true,
      highlighted: false,
      inStock: true,
    });
  }

  function startEditProduct(p: CmsProduct) {
    setEditingProductId(p.id);
    setProductForm({
      name: p.name,
      shortTitle: p.shortTitle,
      category: p.category,
      description: p.description,
      priceNgn: String(p.priceNgn),
      unitLabel: p.unitLabel,
      packagingSizes: p.packagingSizes.join(', '),
      image: p.image,
      featuredOnHome: p.featuredOnHome,
      highlighted: p.highlighted,
      inStock: p.inStock,
    });
  }

  async function handleSaveProduct(e: React.FormEvent) {
    e.preventDefault();
    if (!productForm.name.trim()) {
      showToast('error', 'Product name is required.');
      return;
    }
    setSavingProduct(true);
    try {
      const payload = {
        name: productForm.name.trim(),
        shortTitle: productForm.shortTitle.trim() || `VIL Royal Value ${productForm.name.trim()}`,
        category: productForm.category,
        description: productForm.description.trim(),
        priceNgn: Math.max(0, Number(productForm.priceNgn) || 0),
        unitLabel: productForm.unitLabel.trim() || 'per 5 kg pack',
        packagingSizes: productForm.packagingSizes
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        image: productForm.image.trim(),
        featuredOnHome: productForm.featuredOnHome,
        highlighted: productForm.highlighted,
        inStock: productForm.inStock,
      };
      const url = editingProductId
        ? `/api/admin/products/${encodeURIComponent(editingProductId)}`
        : '/api/admin/products';
      const method = editingProductId ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: authHeaders(),
        body: JSON.stringify(payload),
      });
      if (res.status === 401) {
        setAdminToken(null);
        return;
      }
      const json = await res.json();
      if (!res.ok || !json.ok) {
        showToast('error', json.error || 'Could not save product.');
        return;
      }
      setData((prev) => (prev ? { ...prev, products: json.products } : prev));
      await refreshCms();
      showToast(
        'success',
        editingProductId ? 'Product updated on live storefront.' : 'New product published.'
      );
      resetProductForm();
    } catch {
      showToast('error', 'Network error saving product.');
    } finally {
      setSavingProduct(false);
    }
  }

  async function handleDeleteProduct(id: string) {
    try {
      const res = await fetch(`/api/admin/products/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: authHeaders(),
      });
      if (res.status === 401) {
        setAdminToken(null);
        return;
      }
      const json = await res.json();
      if (!res.ok || !json.ok) {
        showToast('error', json.error || 'Failed to remove product.');
        return;
      }
      setData((prev) => (prev ? { ...prev, products: json.products } : prev));
      if (editingProductId === id) resetProductForm();
      await refreshCms();
      showToast('success', 'Product removed.');
    } catch {
      showToast('error', 'Failed to remove product.');
    }
  }

  // --- Services CRUD Handlers ---
  function resetServiceForm() {
    setEditingServiceId(null);
    setServiceForm({
      title: '',
      description: '',
      bulletsText: '',
      image: '/src/assets/vil/1002421829-1024x682.jpg',
    });
  }

  function startEditService(svc: CmsService) {
    setEditingServiceId(svc.id);
    setServiceForm({
      title: svc.title,
      description: svc.description,
      bulletsText: svc.bullets.join('\n'),
      image: svc.image,
    });
  }

  async function handleSaveService(e: React.FormEvent) {
    e.preventDefault();
    if (!serviceForm.title.trim()) {
      showToast('error', 'Service title is required.');
      return;
    }
    setSavingService(true);
    try {
      const payload = {
        title: serviceForm.title.trim(),
        description: serviceForm.description.trim(),
        bullets: serviceForm.bulletsText
          .split('\n')
          .map((l) => l.trim())
          .filter(Boolean),
        image: serviceForm.image.trim(),
      };
      const url = editingServiceId
        ? `/api/admin/services/${encodeURIComponent(editingServiceId)}`
        : '/api/admin/services';
      const method = editingServiceId ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: authHeaders(),
        body: JSON.stringify(payload),
      });
      if (res.status === 401) {
        setAdminToken(null);
        return;
      }
      const json = await res.json();
      if (!res.ok || !json.ok) {
        showToast('error', json.error || 'Could not save service.');
        return;
      }
      setData((prev) => (prev ? { ...prev, services: json.services } : prev));
      await refreshCms();
      showToast('success', editingServiceId ? 'Service updated.' : 'Service added.');
      resetServiceForm();
    } catch {
      showToast('error', 'Network error saving service.');
    } finally {
      setSavingService(false);
    }
  }

  async function handleDeleteService(id: string) {
    try {
      const res = await fetch(`/api/admin/services/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: authHeaders(),
      });
      if (res.status === 401) {
        setAdminToken(null);
        return;
      }
      const json = await res.json();
      if (res.ok && json.ok) {
        setData((prev) => (prev ? { ...prev, services: json.services } : prev));
        if (editingServiceId === id) resetServiceForm();
        await refreshCms();
        showToast('success', 'Service removed.');
      }
    } catch {
      showToast('error', 'Failed to remove service.');
    }
  }

  // --- Site Settings Save Handler ---
  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    if (!settingsDraft) return;
    setSavingSettings(true);
    try {
      const payload: CmsSiteSettings = {
        ...settingsDraft,
        nigeriaPhones: nigeriaPhonesText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        allEmails: allEmailsText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      };
      const res = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: authHeaders(),
        body: JSON.stringify({ settings: payload }),
      });
      if (res.status === 401) {
        setAdminToken(null);
        return;
      }
      const json = await res.json();
      if (!res.ok || !json.ok) {
        showToast('error', json.error || 'Could not save site settings.');
        return;
      }
      setSettingsDraft(json.settings);
      setData((prev) => (prev ? { ...prev, settings: json.settings } : prev));
      await refreshCms();
      showToast('success', 'All site content, branding, offices, and bank details published live.');
    } catch {
      showToast('error', 'Network error saving settings.');
    } finally {
      setSavingSettings(false);
    }
  }

  // --- Gallery & Testimonials Handlers ---
  async function handleAddGallery(e: React.FormEvent) {
    e.preventDefault();
    if (!galleryForm.src.trim()) {
      showToast('error', 'Please upload an image or enter an image URL.');
      return;
    }
    setSavingGallery(true);
    try {
      const res = await fetch('/api/admin/gallery', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify(galleryForm),
      });
      if (res.status === 401) {
        setAdminToken(null);
        return;
      }
      const json = await res.json();
      if (!res.ok || !json.ok) {
        showToast('error', json.error || 'Could not add gallery photo.');
        return;
      }
      setData((prev) => (prev ? { ...prev, gallery: json.gallery } : prev));
      setGalleryForm({ src: '', caption: '', category: 'Products' });
      await refreshCms();
      showToast('success', 'Photo published to Gallery.');
    } catch {
      showToast('error', 'Network error adding photo.');
    } finally {
      setSavingGallery(false);
    }
  }

  async function handleDeleteGallery(id: string) {
    try {
      const res = await fetch(`/api/admin/gallery/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: authHeaders(),
      });
      if (res.status === 401) {
        setAdminToken(null);
        return;
      }
      const json = await res.json();
      if (res.ok && json.ok) {
        setData((prev) => (prev ? { ...prev, gallery: json.gallery } : prev));
        await refreshCms();
        showToast('success', 'Photo deleted from Gallery.');
      }
    } catch {
      showToast('error', 'Failed to delete gallery photo.');
    }
  }

  async function handleAddTestimonial(e: React.FormEvent) {
    e.preventDefault();
    if (!testimonialForm.quote.trim() || !testimonialForm.author.trim()) {
      showToast('error', 'Quote and author name are required.');
      return;
    }
    setSavingTestimonial(true);
    try {
      const res = await fetch('/api/admin/testimonials', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify(testimonialForm),
      });
      if (res.status === 401) {
        setAdminToken(null);
        return;
      }
      const json = await res.json();
      if (!res.ok || !json.ok) {
        showToast('error', json.error || 'Could not add testimonial.');
        return;
      }
      setData((prev) => (prev ? { ...prev, testimonials: json.testimonials } : prev));
      setTestimonialForm({
        quote: '',
        author: '',
        role: 'Verified Royal Value Foods Customer',
        featuredOnHome: true,
      });
      await refreshCms();
      showToast('success', 'Testimonial added to website.');
    } catch {
      showToast('error', 'Network error adding testimonial.');
    } finally {
      setSavingTestimonial(false);
    }
  }

  async function handleDeleteTestimonial(id: string) {
    try {
      const res = await fetch(`/api/admin/testimonials/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: authHeaders(),
      });
      if (res.status === 401) {
        setAdminToken(null);
        return;
      }
      const json = await res.json();
      if (res.ok && json.ok) {
        setData((prev) => (prev ? { ...prev, testimonials: json.testimonials } : prev));
        await refreshCms();
        showToast('success', 'Testimonial removed.');
      }
    } catch {
      showToast('error', 'Failed to remove testimonial.');
    }
  }

  // --- Inbox & Subscribers Handlers ---
  async function handleUpdateContactStatus(id: string, status: ContactRecord['status']) {
    try {
      const res = await fetch(`/api/admin/contacts/${encodeURIComponent(id)}/status`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({ status }),
      });
      if (res.status === 401) {
        setAdminToken(null);
        return;
      }
      const json = await res.json();
      if (res.ok && json.ok) {
        setData((prev) => (prev ? { ...prev, contacts: json.contacts } : prev));
        showToast('success', `Message marked as ${status}.`);
      }
    } catch {
      showToast('error', 'Failed to update message.');
    }
  }

  async function handleDeleteContact(id: string) {
    try {
      const res = await fetch(`/api/admin/contacts/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: authHeaders(),
      });
      if (res.status === 401) {
        setAdminToken(null);
        return;
      }
      const json = await res.json();
      if (res.ok && json.ok) {
        setData((prev) => (prev ? { ...prev, contacts: json.contacts } : prev));
        showToast('success', 'Contact message deleted.');
      }
    } catch {
      showToast('error', 'Failed to delete contact.');
    }
  }

  async function handleDeleteSubscriber(id: string) {
    try {
      const res = await fetch(`/api/admin/subscribers/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: authHeaders(),
      });
      if (res.status === 401) {
        setAdminToken(null);
        return;
      }
      const json = await res.json();
      if (res.ok && json.ok) {
        setData((prev) => (prev ? { ...prev, subscribers: json.subscribers } : prev));
        showToast('success', 'Subscriber removed.');
      }
    } catch {
      showToast('error', 'Failed to remove subscriber.');
    }
  }

  function handleExportSubscribersCsv() {
    if (!data) return;
    downloadCsv(
      `vil-subscribers-${new Date().toISOString().slice(0, 10)}.csv`,
      ['ID', 'Email', 'Source', 'Subscribed At'],
      data.subscribers.map((s) => [s.id, s.email, s.source, s.subscribedAt])
    );
  }

  // --- Computed Metrics & Filtered Orders ---
  const metrics = useMemo(() => {
    const orders = data?.orders || [];
    const totalRevenue = orders
      .filter((o) => o.paymentStatus === 'Confirmed' || o.paymentStatus === 'AI Verified')
      .reduce((sum, o) => sum + (o.totalAmountNgn || 0), 0);
    const pendingCount = orders.filter((o) => o.paymentStatus === 'Pending Verification').length;
    const verifiedCount = orders.filter(
      (o) => o.paymentStatus === 'Confirmed' || o.paymentStatus === 'AI Verified'
    ).length;
    const newMessagesCount = (data?.contacts || []).filter((c) => c.status === 'New').length;
    return {
      totalOrders: orders.length,
      totalRevenue,
      pendingCount,
      verifiedCount,
      productsCount: data?.products.length || 0,
      pagesCount: data?.pages.length || 0,
      postsCount: data?.posts.length || 0,
      subscribersCount: data?.subscribers.length || 0,
      newMessagesCount,
    };
  }, [data]);

  const filteredOrders = useMemo(() => {
    const orders = data?.orders || [];
    const q = orderSearch.trim().toLowerCase();
    return orders.filter((o) => {
      if (orderStatusFilter !== 'ALL' && o.paymentStatus !== orderStatusFilter) return false;
      if (!q) return true;
      return (
        o.id.toLowerCase().includes(q) ||
        `${o.firstName} ${o.lastName}`.toLowerCase().includes(q) ||
        o.email.toLowerCase().includes(q) ||
        (o.transactionRef || '').toLowerCase().includes(q) ||
        o.items.some((i) => i.toLowerCase().includes(q))
      );
    });
  }, [data, orderSearch, orderStatusFilter]);

  const role: AdminRole = data?.currentUser?.role || 'super_admin';
  const isSuperAdmin = role === 'super_admin';
  const canDelete = isSuperAdmin;
  const canEditContent = role === 'super_admin' || role === 'admin' || role === 'content_editor';
  const canManageFinance = role === 'super_admin' || role === 'admin' || role === 'finance_manager';
  const canManageUsers = role === 'super_admin' || role === 'admin';

  const navItems = useMemo(() => {
    const all: Array<{
      id: AdminTab;
      label: string;
      icon: React.ComponentType<{ className?: string }>;
      badge?: number;
      allowed: boolean;
    }> = [
      { id: 'overview', label: 'Overview', icon: LayoutDashboard, allowed: true },
      {
        id: 'orders',
        label: 'Orders & Payments',
        icon: CreditCard,
        badge: metrics.pendingCount > 0 ? metrics.pendingCount : undefined,
        allowed: true,
      },
      { id: 'pages', label: 'Website Pages', icon: FileText, allowed: canEditContent },
      { id: 'blog', label: 'Blog & News', icon: BookOpen, allowed: canEditContent },
      { id: 'products', label: 'Products & Pricing', icon: Package, allowed: canEditContent },
      { id: 'services', label: 'Services', icon: Briefcase, allowed: canEditContent },
      { id: 'content', label: 'Site Content & Bank', icon: Globe, allowed: canEditContent },
      { id: 'media', label: 'Media & Gallery', icon: ImageIcon, allowed: canEditContent },
      {
        id: 'inbox',
        label: 'Inbox & Subscribers',
        icon: Mail,
        badge: metrics.newMessagesCount > 0 ? metrics.newMessagesCount : undefined,
        allowed: true,
      },
      {
        id: 'users',
        label: canManageUsers ? 'Admin Users & Team' : 'My Security',
        icon: UserCog,
        allowed: true,
      },
      {
        id: 'audit',
        label: 'Audit Trail',
        icon: Activity,
        allowed: isSuperAdmin,
      },
    ];
    return all.filter((i) => i.allowed);
  }, [canEditContent, canManageUsers, isSuperAdmin, metrics.newMessagesCount, metrics.pendingCount]);

  // =========================================================================
  // AUTH GATE (FIRST-RUN SUPER ADMIN SETUP OR MULTI-ADMIN SIGN IN)
  // =========================================================================
  if (!adminToken) {
    return (
      <div className="min-h-screen bg-[#F5F7F5] text-slate-900 flex flex-col justify-between">
        <header className="border-b border-slate-200 bg-white">
          <div className="max-w-5xl mx-auto px-6 h-16 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-[#125008] text-white flex items-center justify-center font-bold text-sm">
                VIL
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-900 leading-tight">
                  Value Ingredients LTD
                </p>
                <p className="text-xs text-slate-500">Full CMS &amp; Payment Verification Portal</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => navigate('/')}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-[#125008] transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Website
            </button>
          </div>
        </header>

        <main className="flex-1 flex items-center justify-center p-6">
          <div className="w-full max-w-md bg-white border border-slate-200 rounded-xl shadow-sm p-8">
            <div className="w-12 h-12 rounded-xl bg-[#125008]/10 text-[#125008] flex items-center justify-center mb-5">
              {isClaimed ? <Lock className="w-6 h-6" /> : <ShieldCheck className="w-6 h-6" />}
            </div>

            {authChecking ? (
              <div className="py-10 text-center text-sm text-slate-500">
                Checking admin portal configuration...
              </div>
            ) : !isClaimed ? (
              <>
                <h1 className="text-xl font-bold text-slate-900">Create Primary Super Admin</h1>
                <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
                  First-time setup: create your Super Admin account to manage pages, blog posts,
                  products, payments, and add other admin users.
                </p>
                <form onSubmit={handleFirstRunSetup} className="mt-6 space-y-4">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1.5">
                      Full Name
                    </label>
                    <input
                      type="text"
                      value={setupName}
                      onChange={(e) => setSetupName(e.target.value)}
                      placeholder="e.g. Dr. Olabode Adetoyi"
                      className="w-full h-11 px-3.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-[#125008] focus:ring-2 focus:ring-[#125008]/15"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1.5">
                      Admin Email
                    </label>
                    <input
                      type="email"
                      value={emailInput}
                      onChange={(e) => setEmailInput(e.target.value)}
                      placeholder="admin@valueingredientsltd.ng"
                      autoComplete="email"
                      className="w-full h-11 px-3.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-[#125008] focus:ring-2 focus:ring-[#125008]/15"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1.5">
                      Password
                    </label>
                    <input
                      type="password"
                      value={passwordInput}
                      onChange={(e) => setPasswordInput(e.target.value)}
                      placeholder="Minimum 6 characters"
                      autoComplete="new-password"
                      className="w-full h-11 px-3.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-[#125008] focus:ring-2 focus:ring-[#125008]/15"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1.5">
                      Confirm Password
                    </label>
                    <input
                      type="password"
                      value={confirmPasswordInput}
                      onChange={(e) => setConfirmPasswordInput(e.target.value)}
                      placeholder="Re-enter password"
                      autoComplete="new-password"
                      className="w-full h-11 px-3.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-[#125008] focus:ring-2 focus:ring-[#125008]/15"
                      required
                    />
                  </div>
                  {authError && (
                    <div className="flex items-start gap-2 text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg p-3">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{authError}</span>
                    </div>
                  )}
                  <button
                    type="submit"
                    disabled={authBusy}
                    className="w-full h-11 rounded-lg bg-[#125008] hover:bg-[#0e3f06] text-white text-sm font-semibold transition-colors disabled:opacity-60 cursor-pointer"
                  >
                    {authBusy ? 'Creating Super Admin...' : 'Create Super Admin & Enter CMS'}
                  </button>
                </form>
              </>
            ) : (
              <>
                <h1 className="text-xl font-bold text-slate-900">Sign In to CMS Portal</h1>
                <p className="text-sm text-slate-600 mt-1.5">
                  Sign in with your administrator email and password
                  {usingEnvPasscode && !hasUsers ? ' (or your owner passcode)' : ''}.
                </p>
                <form onSubmit={handleLogin} className="mt-6 space-y-4">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1.5">
                      Admin Email {!hasUsers && usingEnvPasscode ? '(Optional for Owner Passcode)' : ''}
                    </label>
                    <input
                      type="email"
                      value={emailInput}
                      onChange={(e) => setEmailInput(e.target.value)}
                      placeholder="admin@valueingredientsltd.ng"
                      autoComplete="email"
                      className="w-full h-11 px-3.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-[#125008] focus:ring-2 focus:ring-[#125008]/15"
                      required={hasUsers && !usingEnvPasscode}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1.5">
                      Password
                    </label>
                    <input
                      type="password"
                      value={passwordInput}
                      onChange={(e) => setPasswordInput(e.target.value)}
                      placeholder="Enter your password"
                      autoComplete="current-password"
                      className="w-full h-11 px-3.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-[#125008] focus:ring-2 focus:ring-[#125008]/15"
                      required
                    />
                  </div>
                  {authError && (
                    <div className="flex items-start gap-2 text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg p-3">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{authError}</span>
                    </div>
                  )}
                  <button
                    type="submit"
                    disabled={authBusy}
                    className="w-full h-11 rounded-lg bg-[#125008] hover:bg-[#0e3f06] text-white text-sm font-semibold transition-colors disabled:opacity-60 cursor-pointer"
                  >
                    {authBusy ? 'Signing In...' : 'Sign In'}
                  </button>
                </form>
              </>
            )}
          </div>
        </main>

        <footer className="py-4 text-center text-xs text-slate-500">
          Value Ingredients LTD • Protected Content &amp; Payment Operations Portal
        </footer>
      </div>
    );
  }

  // =========================================================================
  // AUTHENTICATED ADMIN CMS PORTAL
  // =========================================================================
  const activeNavMeta = navItems.find((i) => i.id === activeTab) || navItems[0];

  return (
    <div className="min-h-screen bg-[#F6F8F7] text-slate-900 flex">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex lg:flex-col w-64 shrink-0 bg-white border-r border-slate-200 sticky top-0 h-screen">
        <div className="h-16 px-5 border-b border-slate-200 flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-[#125008] text-white flex items-center justify-center font-bold text-sm">
            VIL
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold text-slate-900 truncate">Value Ingredients</p>
            <p className="text-xs text-slate-500 truncate">Full CMS Portal</p>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectTab(item.id)}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#125008] text-white'
                    : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <span className="flex items-center gap-2.5 truncate">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.badge !== undefined && (
                  <span
                    className={`text-xs font-semibold px-2 py-0.5 rounded-md tabular-nums ${
                      active ? 'bg-white/20 text-white' : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-slate-200 space-y-2">
          {data?.currentUser && (
            <div className="px-3 py-2 rounded-lg bg-slate-50 border border-slate-200">
              <p className="text-xs font-bold text-slate-900 truncate">{data.currentUser.name}</p>
              <p className="text-[11px] text-slate-500 truncate">{data.currentUser.email}</p>
              <span className="inline-block mt-1 text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[#125008]/10 text-[#125008]">
                {roleLabel(data.currentUser.role)}
              </span>
            </div>
          )}
          <button
            type="button"
            onClick={() => handleLeaveToWebsite('/')}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <ExternalLink className="w-4 h-4" />
            View Live Website
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium text-rose-700 hover:bg-rose-50 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="relative z-10 w-64 max-w-[80vw] bg-white h-full flex flex-col border-r border-slate-200 shadow-xl">
            <div className="h-16 px-4 border-b border-slate-200 flex items-center justify-between">
              <span className="font-bold text-sm text-[#125008]">VIL CMS Portal</span>
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      handleSelectTab(item.id);
                      setMobileNavOpen(false);
                    }}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium ${
                      active ? 'bg-[#125008] text-white' : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="w-4 h-4" />
                      {item.label}
                    </span>
                    {item.badge !== undefined && (
                      <span className="text-xs font-semibold px-2 py-0.5 rounded-md bg-amber-100 text-amber-800">
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
            <div className="p-3 border-t border-slate-200 space-y-1">
              <button
                type="button"
                onClick={() => handleLeaveToWebsite('/')}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-100"
              >
                <ExternalLink className="w-4 h-4" />
                View Live Website
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium text-rose-700 hover:bg-rose-50"
              >
                <LogOut className="w-4 h-4" />
                Sign Out
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Utility Bar */}
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <span>Admin CMS</span>
                <span>/</span>
                <span className="text-[#125008] font-medium">{activeNavMeta.label}</span>
              </div>
              <h1 className="text-base sm:text-lg font-bold text-slate-900 truncate">
                {activeNavMeta.label}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => loadAdminData()}
              disabled={loadingData}
              className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingData ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Refresh</span>
            </button>
            <button
              type="button"
              onClick={() => handleLeaveToWebsite('/our-products')}
              className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg bg-[#125008] hover:bg-[#0e3f06] text-white text-xs font-semibold cursor-pointer"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Storefront</span>
            </button>
          </div>
        </header>

        {/* Floating Toast Notification */}
        {toast && (
          <div className="px-4 sm:px-6 lg:px-8 pt-4">
            <div
              className={`max-w-6xl mx-auto flex items-center justify-between gap-3 px-4 py-3 rounded-lg border text-sm ${
                toast.type === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-rose-50 border-rose-200 text-rose-900'
              }`}
            >
              <span className="flex items-center gap-2">
                {toast.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                )}
                {toast.text}
              </span>
              <button
                type="button"
                onClick={() => setToast(null)}
                className="p-1 opacity-70 hover:opacity-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Workspace Body */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto space-y-6">
          {!data ? (
            <div className="bg-white border border-slate-200 rounded-xl p-12 text-center text-sm text-slate-500">
              Loading CMS database and payment records...
            </div>
          ) : (
            <>
              {/* =========================================================
                  TAB 1: OVERVIEW
              ========================================================= */}
              {activeTab === 'overview' && (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                    <div className="bg-white border border-slate-200 rounded-xl p-5">
                      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                        Verified Revenue
                      </p>
                      <p className="mt-2 text-2xl font-bold text-[#125008] tabular-nums">
                        {formatNgn(metrics.totalRevenue)}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        {metrics.verifiedCount} confirmed or AI-verified orders
                      </p>
                    </div>

                    <div className="bg-white border border-slate-200 rounded-xl p-5">
                      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                        Total Orders
                      </p>
                      <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">
                        {metrics.totalOrders}
                      </p>
                      <p className="mt-1 text-xs text-amber-700 font-medium">
                        {metrics.pendingCount} pending verification
                      </p>
                    </div>

                    <div className="bg-white border border-slate-200 rounded-xl p-5">
                      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                        CMS Website Content
                      </p>
                      <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">
                        {metrics.productsCount} Products
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        {metrics.pagesCount} custom pages • {metrics.postsCount} blog posts
                      </p>
                    </div>

                    <div className="bg-white border border-slate-200 rounded-xl p-5">
                      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                        Leads &amp; Team
                      </p>
                      <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">
                        {metrics.subscribersCount + data.contacts.length}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        {metrics.newMessagesCount} unread inquiries
                        {role === 'super_admin' ? ` • ${data.adminUsers.length} admin users` : ''}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                    <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-5">
                      <div className="flex items-center justify-between mb-4">
                        <h2 className="text-sm font-bold text-slate-900">
                          Recent Orders &amp; Bank Transfers
                        </h2>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={handleExportOrdersCsv}
                            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 hover:text-[#125008] px-2.5 py-1.5 rounded-lg border border-slate-200 cursor-pointer"
                          >
                            <Download className="w-3.5 h-3.5" />
                            Export CSV
                          </button>
                          <button
                            type="button"
                            onClick={() => setActiveTab('orders')}
                            className="text-xs font-semibold text-[#125008] hover:underline cursor-pointer"
                          >
                            Manage all
                          </button>
                        </div>
                      </div>

                      {data.orders.length === 0 ? (
                        <p className="text-sm text-slate-500 py-8 text-center">
                          No orders recorded yet.
                        </p>
                      ) : (
                        <div className="overflow-x-auto">
                          <table className="w-full text-left text-sm">
                            <thead>
                              <tr className="border-b border-slate-200 text-xs text-slate-500 uppercase">
                                <th className="py-2.5 pr-4 font-semibold">Order ID</th>
                                <th className="py-2.5 pr-4 font-semibold">Customer</th>
                                <th className="py-2.5 pr-4 font-semibold">Total</th>
                                <th className="py-2.5 pr-4 font-semibold">Status</th>
                                <th className="py-2.5 font-semibold">AI Check</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                              {data.orders.slice(0, 6).map((o) => (
                                <tr key={o.id} className="hover:bg-slate-50/60">
                                  <td className="py-3 pr-4 font-mono text-xs font-semibold text-slate-900 whitespace-nowrap">
                                    {o.id}
                                  </td>
                                  <td className="py-3 pr-4">
                                    <p className="font-medium text-slate-900">
                                      {o.firstName} {o.lastName}
                                    </p>
                                    <p className="text-xs text-slate-500 truncate max-w-[200px]">
                                      {o.items.join(', ')}
                                    </p>
                                  </td>
                                  <td className="py-3 pr-4 font-semibold tabular-nums whitespace-nowrap">
                                    {formatNgn(o.totalAmountNgn)}
                                  </td>
                                  <td className="py-3 pr-4 whitespace-nowrap">
                                    <span
                                      className={`inline-flex items-center px-2 py-0.5 text-xs font-semibold rounded-md border ${statusBadgeStyle(
                                        o.paymentStatus
                                      )}`}
                                    >
                                      {o.paymentStatus}
                                    </span>
                                  </td>
                                  <td className="py-3 text-xs text-slate-600 whitespace-nowrap">
                                    {o.aiVerificationResult ? (
                                      <span className="tabular-nums font-medium">
                                        {o.aiVerificationResult.verified ? 'Passed' : 'Review'} (
                                        {o.aiVerificationResult.confidence}%)
                                      </span>
                                    ) : (
                                      <span className="text-slate-400">Not run</span>
                                    )}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>

                    <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between space-y-4">
                      <div>
                        <div className="flex items-center justify-between">
                          <h2 className="text-sm font-bold text-slate-900">
                            Active Bank Transfer Account
                          </h2>
                          <Building2 className="w-4 h-4 text-[#125008]" />
                        </div>
                        <p className="text-xs text-slate-500 mt-1">
                          Shown to customers at checkout and used by Gemini AI to verify receipts.
                        </p>
                        <div className="mt-4 p-3.5 rounded-lg bg-[#F4F8F3] border border-[#125008]/15 space-y-2 text-sm">
                          <div className="flex justify-between gap-2">
                            <span className="text-slate-500 text-xs">Bank</span>
                            <span className="font-semibold text-slate-900 text-right">
                              {data.settings.bankDetails.bankName}
                            </span>
                          </div>
                          <div className="flex justify-between gap-2">
                            <span className="text-slate-500 text-xs">Account Name</span>
                            <span className="font-semibold text-slate-900 text-right">
                              {data.settings.bankDetails.accountName}
                            </span>
                          </div>
                          <div className="flex justify-between gap-2">
                            <span className="text-slate-500 text-xs">Account No.</span>
                            <span className="font-mono font-bold text-[#125008] tracking-wider">
                              {data.settings.bankDetails.accountNumber}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2 pt-2">
                        {canEditContent && (
                          <button
                            type="button"
                            onClick={() => handleSelectTab('pages')}
                            className="h-9 px-3 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
                          >
                            + New Page
                          </button>
                        )}
                        {canManageUsers && (
                          <button
                            type="button"
                            onClick={() => handleSelectTab('users')}
                            className="h-9 px-3 rounded-lg bg-[#125008] hover:bg-[#0e3f06] text-xs font-semibold text-white cursor-pointer"
                          >
                            + Add Admin
                          </button>
                        )}
                        {isSuperAdmin && (
                          <button
                            type="button"
                            onClick={() => handleSelectTab('audit')}
                            className="col-span-2 h-9 px-3 rounded-lg border border-[#125008]/30 bg-[#125008]/5 hover:bg-[#125008]/10 text-xs font-semibold text-[#125008] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <Activity className="w-3.5 h-3.5" />
                            View Full Audit Trail (Admin &amp; Website)
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* =========================================================
                  TAB 2: ORDERS & PAYMENT RECORDS
              ========================================================= */}
              {activeTab === 'orders' && (
                <div className="space-y-5">
                  <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
                    <div className="relative flex-1 max-w-md">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={orderSearch}
                        onChange={(e) => setOrderSearch(e.target.value)}
                        placeholder="Search by Order ID, customer, email, or transaction ref..."
                        className="w-full h-10 pl-9 pr-3 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-[#125008]"
                      />
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {(
                        [
                          'ALL',
                          'Pending Verification',
                          'AI Verified',
                          'Confirmed',
                          'Rejected',
                        ] as const
                      ).map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => setOrderStatusFilter(st)}
                          className={`h-8 px-3 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                            orderStatusFilter === st
                              ? 'bg-[#125008] text-white border-[#125008]'
                              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          {st === 'ALL' ? `All (${data.orders.length})` : st}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={handleExportOrdersCsv}
                        className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-slate-300 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-800 cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        Export CSV
                      </button>
                    </div>
                  </div>

                  {filteredOrders.length === 0 ? (
                    <div className="bg-white border border-slate-200 rounded-xl p-12 text-center text-sm text-slate-500">
                      No matching orders or payment records found.
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {filteredOrders.map((order) => (
                        <div
                          key={order.id}
                          className="bg-white border border-slate-200 rounded-xl p-5 space-y-4"
                        >
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-mono text-sm font-bold text-slate-900">
                                  {order.id}
                                </span>
                                <span
                                  className={`inline-flex items-center px-2.5 py-0.5 text-xs font-semibold rounded-md border ${statusBadgeStyle(
                                    order.paymentStatus
                                  )}`}
                                >
                                  {order.paymentStatus}
                                </span>
                                <span className="text-xs text-slate-500">
                                  {formatDate(order.submittedAt)}
                                </span>
                              </div>
                              <p className="text-sm font-semibold text-slate-800 mt-1">
                                {order.firstName} {order.lastName}{' '}
                                <span className="font-normal text-slate-500">
                                  • {order.email} {order.phone ? `• ${order.phone}` : ''}
                                </span>
                              </p>
                            </div>
                            <div className="text-left sm:text-right">
                              <p className="text-lg font-bold text-[#125008] tabular-nums">
                                {formatNgn(order.totalAmountNgn)}
                              </p>
                              <p className="text-xs text-slate-500">
                                {order.paymentMethod} • {order.deliveryMethod}
                              </p>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 text-sm">
                            <div className="space-y-2">
                              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                                Order Items &amp; Delivery
                              </p>
                              <ul className="space-y-1 text-slate-700 text-xs">
                                {order.lineItems && order.lineItems.length > 0
                                  ? order.lineItems.map((li, idx) => (
                                      <li key={idx} className="flex justify-between gap-2">
                                        <span>
                                          {li.name} ({li.quantity}× {li.packagingSize})
                                        </span>
                                        <span className="font-semibold tabular-nums">
                                          {formatNgn(li.subtotalNgn)}
                                        </span>
                                      </li>
                                    ))
                                  : order.items.map((item, idx) => <li key={idx}>• {item}</li>)}
                              </ul>
                              {(order.address?.line1 || order.address?.city) && (
                                <p className="text-xs text-slate-500 pt-1">
                                  Ship to:{' '}
                                  {[
                                    order.address.line1,
                                    order.address.city,
                                    order.address.state,
                                    order.address.country,
                                  ]
                                    .filter(Boolean)
                                    .join(', ')}
                                </p>
                              )}
                            </div>

                            <div className="space-y-2">
                              <div className="flex items-center justify-between">
                                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                                  Gemini AI Payment Analysis
                                </p>
                                {order.paymentReceiptImage && (
                                  <button
                                    type="button"
                                    onClick={() => setReceiptPreviewOrder(order)}
                                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#125008] hover:underline cursor-pointer"
                                  >
                                    <Eye className="w-3.5 h-3.5" />
                                    View Receipt
                                  </button>
                                )}
                              </div>
                              <p className="text-xs text-slate-600">
                                Customer Tx Ref:{' '}
                                <span className="font-mono font-semibold text-slate-900">
                                  {order.transactionRef || 'Not entered'}
                                </span>
                              </p>
                              {order.aiVerificationResult ? (
                                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-1.5 text-xs">
                                  <div className="flex items-center justify-between">
                                    <span className="inline-flex items-center gap-1 font-semibold text-slate-900">
                                      {order.aiVerificationResult.verified ? (
                                        <BadgeCheck className="w-4 h-4 text-emerald-600" />
                                      ) : (
                                        <XCircle className="w-4 h-4 text-amber-600" />
                                      )}
                                      {order.aiVerificationResult.verified
                                        ? 'Payment Verified by AI'
                                        : 'Needs Manual Review'}
                                    </span>
                                    <span className="font-bold tabular-nums text-[#125008]">
                                      {order.aiVerificationResult.confidence}% confidence
                                    </span>
                                  </div>
                                  <p className="text-slate-600 leading-relaxed">
                                    {order.aiVerificationResult.reason}
                                  </p>
                                  <div className="grid grid-cols-2 gap-x-2 gap-y-1 pt-1 text-[11px] text-slate-600">
                                    {order.aiVerificationResult.detectedAmount && (
                                      <span>
                                        Amount:{' '}
                                        <strong className="text-slate-900">
                                          {order.aiVerificationResult.detectedAmount}
                                        </strong>
                                      </span>
                                    )}
                                    {order.aiVerificationResult.detectedBank && (
                                      <span>
                                        Bank:{' '}
                                        <strong className="text-slate-900">
                                          {order.aiVerificationResult.detectedBank}
                                        </strong>
                                      </span>
                                    )}
                                    {order.aiVerificationResult.detectedAccountNumber && (
                                      <span>
                                        Acct:{' '}
                                        <strong className="font-mono text-slate-900">
                                          {order.aiVerificationResult.detectedAccountNumber}
                                        </strong>
                                      </span>
                                    )}
                                    {order.aiVerificationResult.senderName && (
                                      <span>
                                        Sender:{' '}
                                        <strong className="text-slate-900">
                                          {order.aiVerificationResult.senderName}
                                        </strong>
                                      </span>
                                    )}
                                  </div>
                                </div>
                              ) : (
                                <div className="p-3 rounded-lg bg-amber-50/60 border border-amber-200/70 text-xs text-amber-900">
                                  No AI verification report yet. Click &ldquo;Run AI Verify&rdquo;
                                  to analyze receipt &amp; transfer details.
                                </div>
                              )}
                            </div>

                            <div className="space-y-2.5">
                              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                                Payment Confirmation Controls
                              </p>
                              {canManageFinance ? (
                                <>
                                  <input
                                    type="text"
                                    value={orderNoteDrafts[order.id] ?? ''}
                                    onChange={(e) =>
                                      setOrderNoteDrafts((prev) => ({
                                        ...prev,
                                        [order.id]: e.target.value,
                                      }))
                                    }
                                    placeholder="Internal finance note (optional)..."
                                    className="w-full h-9 px-3 rounded-lg border border-slate-200 text-xs focus:outline-none focus:border-[#125008]"
                                  />
                                  <div className="grid grid-cols-2 gap-2">
                                    <button
                                      type="button"
                                      onClick={() => handleUpdateOrderStatus(order.id, 'Confirmed')}
                                      className="h-9 px-2.5 rounded-lg bg-[#125008] hover:bg-[#0e3f06] text-white text-xs font-semibold cursor-pointer"
                                    >
                                      Confirm Payment
                                    </button>
                                    <button
                                      type="button"
                                      disabled={verifyingOrderId === order.id}
                                      onClick={() => handleRunAiVerify(order)}
                                      className="inline-flex items-center justify-center gap-1 h-9 px-2.5 rounded-lg border border-[#125008] text-[#125008] hover:bg-[#125008]/5 text-xs font-semibold disabled:opacity-60 cursor-pointer"
                                    >
                                      <Sparkles className="w-3.5 h-3.5" />
                                      {verifyingOrderId === order.id
                                        ? 'Checking...'
                                        : 'Run AI Verify'}
                                    </button>
                                  </div>
                                  <div className="flex items-center justify-between gap-2 pt-1">
                                    <select
                                      value={order.paymentStatus}
                                      onChange={(e) =>
                                        handleUpdateOrderStatus(
                                          order.id,
                                          e.target.value as PaymentStatus
                                        )
                                      }
                                      className="flex-1 h-8 px-2 rounded-lg border border-slate-200 text-xs bg-white"
                                    >
                                      <option value="Pending Verification">
                                        Pending Verification
                                      </option>
                                      <option value="AI Verified">AI Verified</option>
                                      <option value="Confirmed">Confirmed</option>
                                      <option value="Rejected">Rejected</option>
                                    </select>
                                    {canDelete && (
                                      <button
                                        type="button"
                                        onClick={() => handleDeleteOrder(order.id)}
                                        className="h-8 px-2.5 rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
                                        title="Delete order (Super Admin only)"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    )}
                                  </div>
                                </>
                              ) : (
                                <p className="text-xs text-slate-500 bg-slate-50 p-3 rounded-lg border border-slate-200">
                                  Read-only view. Super Admin, Manager Admin, or Finance Manager role
                                  required to approve payment records.
                                </p>
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* =========================================================
                  TAB 3: CUSTOM CMS WEBSITE PAGES BUILDER
              ========================================================= */}
              {activeTab === 'pages' && canEditContent && (
                <CmsPagesTab
                  pages={data.pages}
                  canDelete={canDelete}
                  authHeaders={authHeaders}
                  uploadingField={uploadingField}
                  onImageUpload={handleImageUpload}
                  onPagesUpdated={(pages) => {
                    setData((prev) => (prev ? { ...prev, pages } : prev));
                    refreshCms();
                  }}
                  onPreviewRoute={(r) => handleLeaveToWebsite(r)}
                  onUnauthorized={() => setAdminToken(null)}
                  showToast={showToast}
                />
              )}

              {/* =========================================================
                  TAB 4: BLOG / NEWS & RECIPES CMS
              ========================================================= */}
              {activeTab === 'blog' && canEditContent && (
                <BlogPostsTab
                  posts={data.posts}
                  canDelete={canDelete}
                  defaultAuthor={data.currentUser.name || 'Value Ingredients Editorial'}
                  authHeaders={authHeaders}
                  uploadingField={uploadingField}
                  onImageUpload={handleImageUpload}
                  onPostsUpdated={(posts) => {
                    setData((prev) => (prev ? { ...prev, posts } : prev));
                    refreshCms();
                  }}
                  onPreviewRoute={(r) => handleLeaveToWebsite(r)}
                  onUnauthorized={() => setAdminToken(null)}
                  showToast={showToast}
                />
              )}

              {/* =========================================================
                  TAB 5: PRODUCTS & PRICING CRUD
              ========================================================= */}
              {activeTab === 'products' && canEditContent && (
                <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
                  <form
                    onSubmit={handleSaveProduct}
                    className="xl:col-span-5 bg-white border border-slate-200 rounded-xl p-5 space-y-4"
                  >
                    <div className="flex items-center justify-between">
                      <h2 className="text-sm font-bold text-slate-900">
                        {editingProductId ? 'Edit Product' : 'Add New Product'}
                      </h2>
                      {editingProductId && (
                        <button
                          type="button"
                          onClick={resetProductForm}
                          className="text-xs font-medium text-slate-500 hover:text-slate-900 cursor-pointer"
                        >
                          Cancel edit
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">
                          Product Name *
                        </label>
                        <input
                          type="text"
                          value={productForm.name}
                          onChange={(e) =>
                            setProductForm((f) => ({ ...f, name: e.target.value }))
                          }
                          placeholder="e.g. Gaari Ijebu"
                          className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">
                          Home Card Title
                        </label>
                        <input
                          type="text"
                          value={productForm.shortTitle}
                          onChange={(e) =>
                            setProductForm((f) => ({ ...f, shortTitle: e.target.value }))
                          }
                          placeholder="VIL Royal Value Gaari"
                          className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">
                          Category
                        </label>
                        <select
                          value={productForm.category}
                          onChange={(e) =>
                            setProductForm((f) => ({
                              ...f,
                              category: e.target.value as CmsProduct['category'],
                            }))
                          }
                          className="w-full h-9 px-2.5 rounded-lg border border-slate-200 text-sm bg-white"
                        >
                          <option value="Grains & Flours">Grains &amp; Flours</option>
                          <option value="Swallow Staples">Swallow Staples</option>
                          <option value="Snacks & Pap">Snacks &amp; Pap</option>
                          <option value="Agribusiness Service">Agribusiness Service</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">
                          Price (₦ NGN)
                        </label>
                        <input
                          type="number"
                          min={0}
                          step={50}
                          value={productForm.priceNgn}
                          onChange={(e) =>
                            setProductForm((f) => ({ ...f, priceNgn: e.target.value }))
                          }
                          className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">
                          Unit Label
                        </label>
                        <input
                          type="text"
                          value={productForm.unitLabel}
                          onChange={(e) =>
                            setProductForm((f) => ({ ...f, unitLabel: e.target.value }))
                          }
                          placeholder="per 5 kg pack"
                          className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        Packaging Sizes (comma separated)
                      </label>
                      <input
                        type="text"
                        value={productForm.packagingSizes}
                        onChange={(e) =>
                          setProductForm((f) => ({ ...f, packagingSizes: e.target.value }))
                        }
                        className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        Description
                      </label>
                      <textarea
                        rows={3}
                        value={productForm.description}
                        onChange={(e) =>
                          setProductForm((f) => ({ ...f, description: e.target.value }))
                        }
                        className="w-full p-3 rounded-lg border border-slate-200 text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        Product Image (URL or Upload)
                      </label>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={productForm.image}
                          onChange={(e) =>
                            setProductForm((f) => ({ ...f, image: e.target.value }))
                          }
                          className="flex-1 h-9 px-3 rounded-lg border border-slate-200 text-xs"
                        />
                        <label className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 cursor-pointer shrink-0">
                          <Upload className="w-3.5 h-3.5" />
                          {uploadingField === 'product' ? 'Uploading...' : 'Upload'}
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) {
                                handleImageUpload(file, 'product', (url) =>
                                  setProductForm((f) => ({ ...f, image: url }))
                                );
                              }
                            }}
                          />
                        </label>
                      </div>
                      {productForm.image && (
                        <img
                          src={productForm.image}
                          alt="Product preview"
                          className="mt-2 h-24 w-24 object-cover rounded-lg border border-slate-200 bg-slate-50"
                        />
                      )}
                    </div>

                    <div className="flex flex-wrap gap-4 pt-1 text-xs font-medium text-slate-700">
                      <label className="inline-flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={productForm.featuredOnHome}
                          onChange={(e) =>
                            setProductForm((f) => ({ ...f, featuredOnHome: e.target.checked }))
                          }
                          className="accent-[#125008]"
                        />
                        Show on Home Page
                      </label>
                      <label className="inline-flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={productForm.highlighted}
                          onChange={(e) =>
                            setProductForm((f) => ({ ...f, highlighted: e.target.checked }))
                          }
                          className="accent-[#125008]"
                        />
                        Highlighted Spotlight
                      </label>
                      <label className="inline-flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={productForm.inStock}
                          onChange={(e) =>
                            setProductForm((f) => ({ ...f, inStock: e.target.checked }))
                          }
                          className="accent-[#125008]"
                        />
                        In Stock
                      </label>
                    </div>

                    <button
                      type="submit"
                      disabled={savingProduct}
                      className="w-full h-10 rounded-lg bg-[#125008] hover:bg-[#0e3f06] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
                    >
                      {editingProductId ? <Save className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                      {savingProduct
                        ? 'Saving...'
                        : editingProductId
                          ? 'Update Product'
                          : 'Publish Product'}
                    </button>
                  </form>

                  <div className="xl:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
                    <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
                      <h2 className="text-sm font-bold text-slate-900">
                        Live Product Catalog ({data.products.length})
                      </h2>
                      <span className="text-xs text-slate-500">Synced with Home &amp; Order Form</span>
                    </div>
                    <div className="divide-y divide-slate-100">
                      {data.products.map((p) => (
                        <div
                          key={p.id}
                          className="p-4 flex items-center justify-between gap-4 hover:bg-slate-50/70"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <img
                              src={p.image}
                              alt={p.name}
                              className="w-12 h-12 rounded-lg object-cover border border-slate-200 bg-slate-50 shrink-0"
                            />
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <p className="text-sm font-semibold text-slate-900 truncate">
                                  {p.name}
                                </p>
                                {!p.inStock && (
                                  <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200">
                                    Out of Stock
                                  </span>
                                )}
                                {p.featuredOnHome && (
                                  <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                                    Home
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-slate-500 mt-0.5">
                                {p.category} •{' '}
                                <span className="font-semibold text-slate-800 tabular-nums">
                                  {formatNgn(p.priceNgn)}
                                </span>{' '}
                                ({p.unitLabel})
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => startEditProduct(p)}
                              className="p-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 cursor-pointer"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            {canDelete && (
                              <button
                                type="button"
                                onClick={() => handleDeleteProduct(p.id)}
                                className="p-2 rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 cursor-pointer"
                                title="Delete product (Super Admin only)"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* =========================================================
                  TAB 6: SERVICES CRUD
              ========================================================= */}
              {activeTab === 'services' && canEditContent && (
                <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
                  <form
                    onSubmit={handleSaveService}
                    className="xl:col-span-5 bg-white border border-slate-200 rounded-xl p-5 space-y-4"
                  >
                    <div className="flex items-center justify-between">
                      <h2 className="text-sm font-bold text-slate-900">
                        {editingServiceId ? 'Edit Service' : 'Add Agribusiness Service'}
                      </h2>
                      {editingServiceId && (
                        <button
                          type="button"
                          onClick={resetServiceForm}
                          className="text-xs text-slate-500 hover:text-slate-900 cursor-pointer"
                        >
                          Cancel edit
                        </button>
                      )}
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        Service Title *
                      </label>
                      <input
                        type="text"
                        value={serviceForm.title}
                        onChange={(e) =>
                          setServiceForm((f) => ({ ...f, title: e.target.value }))
                        }
                        className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        Description
                      </label>
                      <textarea
                        rows={3}
                        value={serviceForm.description}
                        onChange={(e) =>
                          setServiceForm((f) => ({ ...f, description: e.target.value }))
                        }
                        className="w-full p-3 rounded-lg border border-slate-200 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        Key Capabilities (one bullet per line)
                      </label>
                      <textarea
                        rows={4}
                        value={serviceForm.bulletsText}
                        onChange={(e) =>
                          setServiceForm((f) => ({ ...f, bulletsText: e.target.value }))
                        }
                        className="w-full p-3 rounded-lg border border-slate-200 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        Service Photo (URL or Upload)
                      </label>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={serviceForm.image}
                          onChange={(e) =>
                            setServiceForm((f) => ({ ...f, image: e.target.value }))
                          }
                          className="flex-1 h-9 px-3 rounded-lg border border-slate-200 text-xs"
                        />
                        <label className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 cursor-pointer shrink-0">
                          <Upload className="w-3.5 h-3.5" />
                          {uploadingField === 'service' ? '...' : 'Upload'}
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) {
                                handleImageUpload(file, 'service', (url) =>
                                  setServiceForm((f) => ({ ...f, image: url }))
                                );
                              }
                            }}
                          />
                        </label>
                      </div>
                    </div>
                    <button
                      type="submit"
                      disabled={savingService}
                      className="w-full h-10 rounded-lg bg-[#125008] hover:bg-[#0e3f06] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
                    >
                      {editingServiceId ? <Save className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                      {savingService
                        ? 'Saving...'
                        : editingServiceId
                          ? 'Update Service'
                          : 'Add Service'}
                    </button>
                  </form>

                  <div className="xl:col-span-7 space-y-3">
                    {data.services.map((svc) => (
                      <div
                        key={svc.id}
                        className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row gap-4"
                      >
                        <img
                          src={svc.image}
                          alt={svc.title}
                          className="w-full sm:w-28 h-24 rounded-lg object-cover border border-slate-200 shrink-0"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <h3 className="text-sm font-bold text-slate-900">{svc.title}</h3>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => startEditService(svc)}
                                className="p-1.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 cursor-pointer"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              {canDelete && (
                                <button
                                  type="button"
                                  onClick={() => handleDeleteService(svc.id)}
                                  className="p-1.5 rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 cursor-pointer"
                                  title="Delete service (Super Admin only)"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </div>
                          <p className="text-xs text-slate-600 mt-1 line-clamp-2">
                            {svc.description}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* =========================================================
                  TAB 7: SITE BRANDING, NAVIGATION, CONTENT & BANK DETAILS
              ========================================================= */}
              {activeTab === 'content' && canEditContent && settingsDraft && (
                <form onSubmit={handleSaveSettings} className="space-y-6">
                  {/* Branding & Navigation */}
                  <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
                    <h2 className="text-sm font-bold text-slate-900">
                      Site Identity, Brand Logo &amp; Navigation
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">
                          Company Name
                        </label>
                        <input
                          type="text"
                          value={settingsDraft.companyName}
                          onChange={(e) =>
                            setSettingsDraft({ ...settingsDraft, companyName: e.target.value })
                          }
                          className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">
                          Tagline
                        </label>
                        <input
                          type="text"
                          value={settingsDraft.tagline}
                          onChange={(e) =>
                            setSettingsDraft({ ...settingsDraft, tagline: e.target.value })
                          }
                          className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">
                          Footer Copyright Notice
                        </label>
                        <input
                          type="text"
                          value={settingsDraft.footerCopyright || ''}
                          onChange={(e) =>
                            setSettingsDraft({ ...settingsDraft, footerCopyright: e.target.value })
                          }
                          className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">
                          Website Logo (URL or Upload)
                        </label>
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={settingsDraft.logoUrl || ''}
                            onChange={(e) =>
                              setSettingsDraft({ ...settingsDraft, logoUrl: e.target.value })
                            }
                            className="flex-1 h-9 px-3 rounded-lg border border-slate-200 text-xs"
                          />
                          <label className="inline-flex items-center gap-1 h-9 px-3 rounded-lg border border-slate-200 bg-slate-50 text-xs font-semibold cursor-pointer">
                            <Upload className="w-3.5 h-3.5" />
                            {uploadingField === 'logo' ? '...' : 'Upload'}
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) {
                                  handleImageUpload(file, 'logo', (url) =>
                                    setSettingsDraft((s) => (s ? { ...s, logoUrl: url } : s))
                                  );
                                }
                              }}
                            />
                          </label>
                        </div>
                      </div>

                      <div className="pt-4">
                        <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={settingsDraft.showBlogInNav}
                            onChange={(e) =>
                              setSettingsDraft({
                                ...settingsDraft,
                                showBlogInNav: e.target.checked,
                              })
                            }
                            className="accent-[#125008]"
                          />
                          Show &ldquo;Blog&rdquo; link in Header &amp; Footer navigation
                        </label>
                      </div>
                    </div>
                  </section>

                  {/* Bank Details Section */}
                  <section className="bg-white border-2 border-[#125008]/25 rounded-xl p-5 space-y-4">
                    <div>
                      <h2 className="text-sm font-bold text-[#125008] flex items-center gap-2">
                        <Building2 className="w-4 h-4" />
                        Official Bank Transfer Account Details
                      </h2>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Displayed on the checkout screen and checked by Gemini AI during receipt
                        verification.
                      </p>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">
                          Bank Name
                        </label>
                        <input
                          type="text"
                          value={settingsDraft.bankDetails.bankName}
                          onChange={(e) =>
                            setSettingsDraft({
                              ...settingsDraft,
                              bankDetails: {
                                ...settingsDraft.bankDetails,
                                bankName: e.target.value,
                              },
                            })
                          }
                          className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">
                          Account Name
                        </label>
                        <input
                          type="text"
                          value={settingsDraft.bankDetails.accountName}
                          onChange={(e) =>
                            setSettingsDraft({
                              ...settingsDraft,
                              bankDetails: {
                                ...settingsDraft.bankDetails,
                                accountName: e.target.value,
                              },
                            })
                          }
                          className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">
                          Account Number
                        </label>
                        <input
                          type="text"
                          value={settingsDraft.bankDetails.accountNumber}
                          onChange={(e) =>
                            setSettingsDraft({
                              ...settingsDraft,
                              bankDetails: {
                                ...settingsDraft.bankDetails,
                                accountNumber: e.target.value,
                              },
                            })
                          }
                          className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm font-mono font-semibold"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        Checkout Transfer Instructions
                      </label>
                      <textarea
                        rows={2}
                        value={settingsDraft.bankDetails.instructions}
                        onChange={(e) =>
                          setSettingsDraft({
                            ...settingsDraft,
                            bankDetails: {
                              ...settingsDraft.bankDetails,
                              instructions: e.target.value,
                            },
                          })
                        }
                        className="w-full p-3 rounded-lg border border-slate-200 text-sm"
                      />
                    </div>
                  </section>

                  {/* Hero & Home Story */}
                  <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
                    <h2 className="text-sm font-bold text-slate-900">Home Page Hero &amp; Story</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">
                          Hero Kicker
                        </label>
                        <input
                          type="text"
                          value={settingsDraft.heroKicker}
                          onChange={(e) =>
                            setSettingsDraft({ ...settingsDraft, heroKicker: e.target.value })
                          }
                          className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">
                          Hero Title
                        </label>
                        <input
                          type="text"
                          value={settingsDraft.heroTitle}
                          onChange={(e) =>
                            setSettingsDraft({ ...settingsDraft, heroTitle: e.target.value })
                          }
                          className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        Hero Subtitle
                      </label>
                      <textarea
                        rows={3}
                        value={settingsDraft.heroSubtitle}
                        onChange={(e) =>
                          setSettingsDraft({ ...settingsDraft, heroSubtitle: e.target.value })
                        }
                        className="w-full p-3 rounded-lg border border-slate-200 text-sm"
                      />
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">
                          Hero Background Image
                        </label>
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={settingsDraft.heroBgImage}
                            onChange={(e) =>
                              setSettingsDraft({ ...settingsDraft, heroBgImage: e.target.value })
                            }
                            className="flex-1 h-9 px-3 rounded-lg border border-slate-200 text-xs"
                          />
                          <label className="inline-flex items-center gap-1 h-9 px-3 rounded-lg border border-slate-200 bg-slate-50 text-xs font-semibold cursor-pointer">
                            <Upload className="w-3.5 h-3.5" />
                            {uploadingField === 'heroBg' ? '...' : 'Upload'}
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) {
                                  handleImageUpload(file, 'heroBg', (url) =>
                                    setSettingsDraft((s) => (s ? { ...s, heroBgImage: url } : s))
                                  );
                                }
                              }}
                            />
                          </label>
                        </div>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">
                          Story Section Image
                        </label>
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={settingsDraft.storyImage}
                            onChange={(e) =>
                              setSettingsDraft({ ...settingsDraft, storyImage: e.target.value })
                            }
                            className="flex-1 h-9 px-3 rounded-lg border border-slate-200 text-xs"
                          />
                          <label className="inline-flex items-center gap-1 h-9 px-3 rounded-lg border border-slate-200 bg-slate-50 text-xs font-semibold cursor-pointer">
                            <Upload className="w-3.5 h-3.5" />
                            {uploadingField === 'storyImg' ? '...' : 'Upload'}
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) {
                                  handleImageUpload(file, 'storyImg', (url) =>
                                    setSettingsDraft((s) => (s ? { ...s, storyImage: url } : s))
                                  );
                                }
                              }}
                            />
                          </label>
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        Our Story Heading
                      </label>
                      <input
                        type="text"
                        value={settingsDraft.storyHeading}
                        onChange={(e) =>
                          setSettingsDraft({ ...settingsDraft, storyHeading: e.target.value })
                        }
                        className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm"
                      />
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">
                          Our Story — Paragraph 1
                        </label>
                        <textarea
                          rows={4}
                          value={settingsDraft.storyParagraph1}
                          onChange={(e) =>
                            setSettingsDraft({ ...settingsDraft, storyParagraph1: e.target.value })
                          }
                          className="w-full p-3 rounded-lg border border-slate-200 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">
                          Our Story — Paragraph 2
                        </label>
                        <textarea
                          rows={4}
                          value={settingsDraft.storyParagraph2}
                          onChange={(e) =>
                            setSettingsDraft({ ...settingsDraft, storyParagraph2: e.target.value })
                          }
                          className="w-full p-3 rounded-lg border border-slate-200 text-sm"
                        />
                      </div>
                    </div>
                  </section>

                  {/* About & Leadership */}
                  <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
                    <h2 className="text-sm font-bold text-slate-900">About Us &amp; Leadership</h2>
                    <textarea
                      rows={3}
                      value={settingsDraft.aboutIntro}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, aboutIntro: e.target.value })
                      }
                      className="w-full p-3 rounded-lg border border-slate-200 text-sm"
                    />
                    <input
                      type="text"
                      value={settingsDraft.aboutGoalHeading}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, aboutGoalHeading: e.target.value })
                      }
                      className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm"
                    />
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <textarea
                        rows={3}
                        value={settingsDraft.aboutGoalBody1}
                        onChange={(e) =>
                          setSettingsDraft({ ...settingsDraft, aboutGoalBody1: e.target.value })
                        }
                        className="w-full p-3 rounded-lg border border-slate-200 text-sm"
                      />
                      <textarea
                        rows={3}
                        value={settingsDraft.aboutGoalBody2}
                        onChange={(e) =>
                          setSettingsDraft({ ...settingsDraft, aboutGoalBody2: e.target.value })
                        }
                        className="w-full p-3 rounded-lg border border-slate-200 text-sm"
                      />
                      <input
                        type="text"
                        value={settingsDraft.ceoName}
                        onChange={(e) =>
                          setSettingsDraft({ ...settingsDraft, ceoName: e.target.value })
                        }
                        className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm"
                      />
                      <input
                        type="text"
                        value={settingsDraft.ceoTitle}
                        onChange={(e) =>
                          setSettingsDraft({ ...settingsDraft, ceoTitle: e.target.value })
                        }
                        className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm"
                      />
                      <textarea
                        rows={3}
                        value={settingsDraft.ceoBio1}
                        onChange={(e) =>
                          setSettingsDraft({ ...settingsDraft, ceoBio1: e.target.value })
                        }
                        className="w-full p-3 rounded-lg border border-slate-200 text-sm"
                      />
                      <textarea
                        rows={3}
                        value={settingsDraft.ceoBio2}
                        onChange={(e) =>
                          setSettingsDraft({ ...settingsDraft, ceoBio2: e.target.value })
                        }
                        className="w-full p-3 rounded-lg border border-slate-200 text-sm"
                      />
                    </div>
                  </section>

                  {/* Offices, Contact & Socials */}
                  <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
                    <h2 className="text-sm font-bold text-slate-900">
                      Offices, Contact Info &amp; Social Media
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">
                          Factory Address
                        </label>
                        <input
                          type="text"
                          value={settingsDraft.factoryAddress}
                          onChange={(e) =>
                            setSettingsDraft({ ...settingsDraft, factoryAddress: e.target.value })
                          }
                          className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">
                          Lagos Office Address
                        </label>
                        <input
                          type="text"
                          value={settingsDraft.lagosAddress}
                          onChange={(e) =>
                            setSettingsDraft({ ...settingsDraft, lagosAddress: e.target.value })
                          }
                          className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">
                          UK Office Address
                        </label>
                        <input
                          type="text"
                          value={settingsDraft.ukAddress}
                          onChange={(e) =>
                            setSettingsDraft({ ...settingsDraft, ukAddress: e.target.value })
                          }
                          className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">
                          Nigeria Phones (comma separated)
                        </label>
                        <input
                          type="text"
                          value={nigeriaPhonesText}
                          onChange={(e) => setNigeriaPhonesText(e.target.value)}
                          className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">
                          UK Phone
                        </label>
                        <input
                          type="text"
                          value={settingsDraft.ukPhone}
                          onChange={(e) =>
                            setSettingsDraft({ ...settingsDraft, ukPhone: e.target.value })
                          }
                          className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">
                          Primary Email
                        </label>
                        <input
                          type="email"
                          value={settingsDraft.primaryEmail}
                          onChange={(e) =>
                            setSettingsDraft({ ...settingsDraft, primaryEmail: e.target.value })
                          }
                          className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">
                          All Contact Emails (comma separated)
                        </label>
                        <input
                          type="text"
                          value={allEmailsText}
                          onChange={(e) => setAllEmailsText(e.target.value)}
                          className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-2">
                      {(
                        [
                          ['facebook', 'Facebook URL'],
                          ['instagram', 'Instagram URL'],
                          ['tiktok', 'TikTok URL'],
                          ['x', 'X (Twitter) URL'],
                          ['whatsapp', 'WhatsApp Chat URL'],
                          ['farmVideo', 'Farm Video URL'],
                        ] as const
                      ).map(([key, label]) => (
                        <div key={key}>
                          <label className="block text-xs font-semibold text-slate-600 mb-1">
                            {label}
                          </label>
                          <input
                            type="text"
                            value={settingsDraft.socialLinks[key]}
                            onChange={(e) =>
                              setSettingsDraft({
                                ...settingsDraft,
                                socialLinks: {
                                  ...settingsDraft.socialLinks,
                                  [key]: e.target.value,
                                },
                              })
                            }
                            className="w-full h-9 px-3 rounded-lg border border-slate-200 text-xs"
                          />
                        </div>
                      ))}
                    </div>
                  </section>

                  <div className="sticky bottom-4 flex justify-end">
                    <button
                      type="submit"
                      disabled={savingSettings}
                      className="inline-flex items-center gap-2 h-11 px-6 rounded-lg bg-[#125008] hover:bg-[#0e3f06] text-white text-sm font-semibold shadow-md disabled:opacity-60 cursor-pointer"
                    >
                      <Save className="w-4 h-4" />
                      {savingSettings ? 'Saving Changes...' : 'Save & Publish All Site Content'}
                    </button>
                  </div>
                </form>
              )}

              {/* =========================================================
                  TAB 8: MEDIA LIBRARY, GALLERY & TESTIMONIALS
              ========================================================= */}
              {activeTab === 'media' && canEditContent && (
                <div className="space-y-6">
                  {/* Uploaded Media Library */}
                  <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <h2 className="text-sm font-bold text-slate-900">
                          CMS Media Library ({data.media.length} uploads)
                        </h2>
                        <p className="text-xs text-slate-500">
                          Upload images once and copy their URL into any page, blog post, product,
                          or banner.
                        </p>
                      </div>
                      <label className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg bg-[#125008] hover:bg-[#0e3f06] text-white text-xs font-semibold cursor-pointer self-start">
                        <Upload className="w-3.5 h-3.5" />
                        {uploadingField === 'media-lib' ? 'Uploading...' : 'Upload Image'}
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) handleImageUpload(file, 'media-lib', () => {});
                          }}
                        />
                      </label>
                    </div>

                    {data.media.length === 0 ? (
                      <p className="text-xs text-slate-500 py-4">
                        No uploaded images yet. Upload an image here or inside any editor form to
                        populate your reusable Media Library.
                      </p>
                    ) : (
                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                        {data.media.map((m) => (
                          <div
                            key={m.id}
                            className="border border-slate-200 rounded-lg overflow-hidden bg-slate-50"
                          >
                            <img src={m.url} alt={m.name} className="w-full h-28 object-cover" />
                            <div className="p-2 bg-white space-y-1.5">
                              <p className="text-[11px] font-semibold text-slate-800 truncate">
                                {m.name}
                              </p>
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => {
                                    navigator.clipboard?.writeText(m.url);
                                    showToast('success', `Copied URL: ${m.url}`);
                                  }}
                                  className="flex-1 h-7 rounded border border-slate-200 text-[11px] font-medium text-slate-700 hover:bg-slate-50 inline-flex items-center justify-center gap-1 cursor-pointer"
                                >
                                  <Copy className="w-3 h-3" />
                                  Copy URL
                                </button>
                                {canDelete && (
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteMedia(m.id)}
                                    className="h-7 px-2 rounded border border-rose-200 text-rose-700 hover:bg-rose-50 cursor-pointer"
                                    title="Delete media asset (Super Admin only)"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </section>

                  {/* Gallery Section */}
                  <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-5">
                    <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                      <FileImage className="w-4 h-4 text-[#125008]" />
                      Public Gallery Photos ({data.gallery.length})
                    </h2>
                    <form
                      onSubmit={handleAddGallery}
                      className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end bg-slate-50 border border-slate-200 rounded-lg p-4"
                    >
                      <div className="md:col-span-5">
                        <label className="block text-xs font-semibold text-slate-600 mb-1">
                          Photo URL or Upload
                        </label>
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={galleryForm.src}
                            onChange={(e) =>
                              setGalleryForm((g) => ({ ...g, src: e.target.value }))
                            }
                            placeholder="https://... or upload file"
                            className="flex-1 h-9 px-3 rounded-lg border border-slate-200 bg-white text-xs"
                          />
                          <label className="inline-flex items-center gap-1 h-9 px-3 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-xs font-semibold cursor-pointer shrink-0">
                            <Upload className="w-3.5 h-3.5" />
                            {uploadingField === 'gallery' ? '...' : 'Upload'}
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) {
                                  handleImageUpload(file, 'gallery', (url) =>
                                    setGalleryForm((g) => ({ ...g, src: url }))
                                  );
                                }
                              }}
                            />
                          </label>
                        </div>
                      </div>
                      <div className="md:col-span-3">
                        <label className="block text-xs font-semibold text-slate-600 mb-1">
                          Caption
                        </label>
                        <input
                          type="text"
                          value={galleryForm.caption}
                          onChange={(e) =>
                            setGalleryForm((g) => ({ ...g, caption: e.target.value }))
                          }
                          placeholder="Photo caption"
                          className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-white text-sm"
                        />
                      </div>
                      <div className="md:col-span-2">
                        <label className="block text-xs font-semibold text-slate-600 mb-1">
                          Category
                        </label>
                        <select
                          value={galleryForm.category}
                          onChange={(e) =>
                            setGalleryForm((g) => ({
                              ...g,
                              category: e.target.value as CmsGalleryItem['category'],
                            }))
                          }
                          className="w-full h-9 px-2.5 rounded-lg border border-slate-200 bg-white text-sm"
                        >
                          <option value="Products">Products</option>
                          <option value="Operations">Operations</option>
                          <option value="Farm & Field">Farm &amp; Field</option>
                        </select>
                      </div>
                      <div className="md:col-span-2">
                        <button
                          type="submit"
                          disabled={savingGallery}
                          className="w-full h-9 rounded-lg bg-[#125008] hover:bg-[#0e3f06] text-white text-xs font-semibold cursor-pointer"
                        >
                          {savingGallery ? 'Adding...' : 'Add Photo'}
                        </button>
                      </div>
                    </form>

                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                      {data.gallery.map((item) => (
                        <div
                          key={item.id}
                          className="group relative border border-slate-200 rounded-lg overflow-hidden bg-slate-50"
                        >
                          <img
                            src={item.src}
                            alt={item.caption}
                            className="w-full h-32 object-cover"
                          />
                          <div className="p-2.5 bg-white">
                            <p className="text-xs font-semibold text-slate-800 truncate">
                              {item.caption}
                            </p>
                            <p className="text-[11px] text-slate-500">{item.category}</p>
                          </div>
                          {canDelete && (
                            <button
                              type="button"
                              onClick={() => handleDeleteGallery(item.id)}
                              className="absolute top-2 right-2 p-1.5 rounded-lg bg-white/95 border border-rose-200 text-rose-700 hover:bg-rose-50 shadow-sm cursor-pointer"
                              title="Delete photo (Super Admin only)"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </section>

                  {/* Testimonials */}
                  <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-5">
                    <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                      <MessageSquareQuote className="w-4 h-4 text-[#125008]" />
                      Customer Testimonials ({data.testimonials.length})
                    </h2>
                    <form
                      onSubmit={handleAddTestimonial}
                      className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-3"
                    >
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <input
                          type="text"
                          value={testimonialForm.author}
                          onChange={(e) =>
                            setTestimonialForm((t) => ({ ...t, author: e.target.value }))
                          }
                          placeholder="Customer Name *"
                          className="h-9 px-3 rounded-lg border border-slate-200 bg-white text-sm"
                          required
                        />
                        <input
                          type="text"
                          value={testimonialForm.role}
                          onChange={(e) =>
                            setTestimonialForm((t) => ({ ...t, role: e.target.value }))
                          }
                          placeholder="Role / Location"
                          className="h-9 px-3 rounded-lg border border-slate-200 bg-white text-sm"
                        />
                      </div>
                      <textarea
                        rows={2}
                        value={testimonialForm.quote}
                        onChange={(e) =>
                          setTestimonialForm((t) => ({ ...t, quote: e.target.value }))
                        }
                        placeholder="Customer review quote *"
                        className="w-full p-3 rounded-lg border border-slate-200 bg-white text-sm"
                        required
                      />
                      <div className="flex items-center justify-between">
                        <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={testimonialForm.featuredOnHome}
                            onChange={(e) =>
                              setTestimonialForm((t) => ({
                                ...t,
                                featuredOnHome: e.target.checked,
                              }))
                            }
                            className="accent-[#125008]"
                          />
                          Feature on Home Page
                        </label>
                        <button
                          type="submit"
                          disabled={savingTestimonial}
                          className="h-9 px-4 rounded-lg bg-[#125008] hover:bg-[#0e3f06] text-white text-xs font-semibold cursor-pointer"
                        >
                          {savingTestimonial ? 'Adding...' : 'Add Testimonial'}
                        </button>
                      </div>
                    </form>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {data.testimonials.map((t) => (
                        <div
                          key={t.id}
                          className="border border-slate-200 rounded-lg p-4 flex flex-col justify-between gap-3"
                        >
                          <p className="text-xs text-slate-700 italic leading-relaxed">
                            &ldquo;{t.quote}&rdquo;
                          </p>
                          <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
                            <div>
                              <p className="text-xs font-bold text-slate-900">{t.author}</p>
                              <p className="text-[11px] text-slate-500">{t.role}</p>
                            </div>
                            {canDelete && (
                              <button
                                type="button"
                                onClick={() => handleDeleteTestimonial(t.id)}
                                className="p-1.5 rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 cursor-pointer"
                                title="Delete testimonial (Super Admin only)"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>
                </div>
              )}

              {/* =========================================================
                  TAB 9: INBOX & SUBSCRIBERS
              ========================================================= */}
              {activeTab === 'inbox' && (
                <div className="space-y-6">
                  <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                    <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
                      <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                        <Mail className="w-4 h-4 text-[#125008]" />
                        Contact Messages ({data.contacts.length})
                      </h2>
                    </div>
                    {data.contacts.length === 0 ? (
                      <p className="p-8 text-center text-sm text-slate-500">
                        No contact messages yet.
                      </p>
                    ) : (
                      <div className="divide-y divide-slate-100">
                        {data.contacts.map((c) => (
                          <div
                            key={c.id}
                            className="p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-3"
                          >
                            <div className="space-y-1 min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-sm font-bold text-slate-900">
                                  {c.subject}
                                </span>
                                <span className="text-xs text-slate-500">
                                  from {c.name} ({c.email})
                                </span>
                              </div>
                              <p className="text-xs text-slate-700 leading-relaxed">{c.message}</p>
                              <p className="text-[11px] text-slate-400">
                                {c.id} • {formatDate(c.submittedAt)}
                              </p>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <select
                                value={c.status}
                                onChange={(e) =>
                                  handleUpdateContactStatus(
                                    c.id,
                                    e.target.value as ContactRecord['status']
                                  )
                                }
                                className="h-8 px-2.5 rounded-lg border border-slate-200 text-xs bg-white"
                              >
                                <option value="New">New</option>
                                <option value="Replied">Replied</option>
                                <option value="Archived">Archived</option>
                              </select>
                              {canDelete && (
                                <button
                                  type="button"
                                  onClick={() => handleDeleteContact(c.id)}
                                  className="p-1.5 rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 cursor-pointer"
                                  title="Delete message (Super Admin only)"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </section>

                  <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                    <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
                      <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                        <Users className="w-4 h-4 text-[#125008]" />
                        Newsletter Subscribers ({data.subscribers.length})
                      </h2>
                      <button
                        type="button"
                        onClick={handleExportSubscribersCsv}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 hover:text-[#125008] cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        Export CSV
                      </button>
                    </div>
                    <div className="divide-y divide-slate-100 max-h-96 overflow-y-auto">
                      {data.subscribers.map((s) => (
                        <div
                          key={s.id}
                          className="px-5 py-3 flex items-center justify-between gap-3 text-xs"
                        >
                          <div className="min-w-0">
                            <p className="font-semibold text-slate-900 truncate">{s.email}</p>
                            <p className="text-slate-500">
                              Source: {s.source} • {formatDate(s.subscribedAt)}
                            </p>
                          </div>
                          {canDelete && (
                            <button
                              type="button"
                              onClick={() => handleDeleteSubscriber(s.id)}
                              className="p-1.5 rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 cursor-pointer"
                              title="Delete subscriber (Super Admin only)"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </section>
                </div>
              )}

              {/* =========================================================
                  TAB 10: ADMIN USERS & TEAM MANAGEMENT (ROLE-BASED ACCESS)
              ========================================================= */}
              {activeTab === 'users' && (
                <AdminUsersTab
                  currentUser={data.currentUser}
                  users={data.adminUsers}
                  authHeaders={authHeaders}
                  onUsersUpdated={(adminUsers) =>
                    setData((prev) => (prev ? { ...prev, adminUsers } : prev))
                  }
                  onUnauthorized={() => setAdminToken(null)}
                  showToast={showToast}
                />
              )}

              {/* =========================================================
                  TAB 11: AUDIT TRAIL (SUPER ADMIN ONLY)
              ========================================================= */}
              {activeTab === 'audit' && isSuperAdmin && (
                <AuditLogTab
                  auditLogs={data.auditLogs}
                  adminSessions={data.adminSessions}
                  visitorSessions={data.visitorSessions}
                  authHeaders={authHeaders}
                  onAuditDataUpdated={(audit) =>
                    setData((prev) =>
                      prev
                        ? {
                            ...prev,
                            auditLogs: audit.auditLogs,
                            adminSessions: audit.adminSessions,
                            visitorSessions: audit.visitorSessions,
                          }
                        : prev
                    )
                  }
                  onUnauthorized={() => setAdminToken(null)}
                  showToast={showToast}
                />
              )}
            </>
          )}
        </main>
      </div>

      {/* Receipt Preview Modal */}
      {receiptPreviewOrder && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/70 flex items-center justify-center p-4"
          onClick={() => setReceiptPreviewOrder(null)}
        >
          <div
            className="bg-white rounded-xl max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden border border-slate-200 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
              <div>
                <p className="text-sm font-bold text-slate-900">
                  Bank Transfer Receipt — {receiptPreviewOrder.id}
                </p>
                <p className="text-xs text-slate-500">
                  {receiptPreviewOrder.firstName} {receiptPreviewOrder.lastName} •{' '}
                  {formatNgn(receiptPreviewOrder.totalAmountNgn)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReceiptPreviewOrder(null)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 overflow-y-auto flex-1 bg-slate-50 flex items-center justify-center">
              {receiptPreviewOrder.paymentReceiptImage ? (
                <img
                  src={receiptPreviewOrder.paymentReceiptImage}
                  alt={`Payment receipt for ${receiptPreviewOrder.id}`}
                  className="max-h-[68vh] w-auto rounded-lg border border-slate-200 shadow-sm"
                />
              ) : (
                <p className="text-sm text-slate-500">No receipt image attached.</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
