import React, { useState } from 'react';
import {
  Edit3,
  ExternalLink,
  FileText,
  Plus,
  Save,
  Trash2,
  Upload,
} from 'lucide-react';
import type { CmsCustomPage, CmsPageSection, PageRoute } from '../../types/cms';

interface CmsPagesTabProps {
  pages: CmsCustomPage[];
  canDelete: boolean;
  authHeaders: () => Record<string, string>;
  uploadingField: string | null;
  onImageUpload: (file: File, fieldKey: string, onUrlReady: (url: string) => void) => void;
  onPagesUpdated: (pages: CmsCustomPage[]) => void;
  onPreviewRoute: (route: PageRoute) => void;
  onUnauthorized: () => void;
  showToast: (type: 'success' | 'error', text: string) => void;
}

function makeEmptySection(idx: number): CmsPageSection {
  return {
    id: `sec-${Date.now()}-${idx}`,
    heading: '',
    body: '',
    image: '',
  };
}

export function CmsPagesTab({
  pages,
  canDelete,
  authHeaders,
  uploadingField,
  onImageUpload,
  onPagesUpdated,
  onPreviewRoute,
  onUnauthorized,
  showToast,
}: CmsPagesTabProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [metaDescription, setMetaDescription] = useState('');
  const [heroSubtitle, setHeroSubtitle] = useState('');
  const [heroImage, setHeroImage] = useState('/src/assets/vil/1002421827-1024x682.jpg');
  const [ctaLabel, setCtaLabel] = useState('Contact Our Team');
  const [ctaLink, setCtaLink] = useState('/contact-us');
  const [showInHeader, setShowInHeader] = useState(false);
  const [showInFooter, setShowInFooter] = useState(true);
  const [status, setStatus] = useState<'published' | 'draft'>('published');
  const [sections, setSections] = useState<CmsPageSection[]>([makeEmptySection(1)]);

  function resetForm() {
    setEditingId(null);
    setTitle('');
    setSlug('');
    setMetaDescription('');
    setHeroSubtitle('');
    setHeroImage('/src/assets/vil/1002421827-1024x682.jpg');
    setCtaLabel('Contact Our Team');
    setCtaLink('/contact-us');
    setShowInHeader(false);
    setShowInFooter(true);
    setStatus('published');
    setSections([makeEmptySection(1)]);
  }

  function startEdit(pg: CmsCustomPage) {
    setEditingId(pg.id);
    setTitle(pg.title);
    setSlug(pg.slug);
    setMetaDescription(pg.metaDescription);
    setHeroSubtitle(pg.heroSubtitle);
    setHeroImage(pg.heroImage);
    setCtaLabel(pg.ctaLabel || '');
    setCtaLink(pg.ctaLink || '');
    setShowInHeader(pg.showInHeader);
    setShowInFooter(pg.showInFooter);
    setStatus(pg.status);
    setSections(
      pg.sections.length > 0
        ? pg.sections.map((s) => ({ ...s, image: s.image || '' }))
        : [makeEmptySection(1)]
    );
  }

  function updateSection(idx: number, patch: Partial<CmsPageSection>) {
    setSections((prev) => prev.map((s, i) => (i === idx ? { ...s, ...patch } : s)));
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) {
      showToast('error', 'Page title is required.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        slug: slug.trim() || title.trim(),
        metaDescription: metaDescription.trim(),
        heroSubtitle: heroSubtitle.trim(),
        heroImage: heroImage.trim(),
        ctaLabel: ctaLabel.trim(),
        ctaLink: ctaLink.trim(),
        showInHeader,
        showInFooter,
        status,
        sections: sections.filter((s) => s.heading.trim() || s.body.trim()),
      };
      const url = editingId
        ? `/api/admin/pages/${encodeURIComponent(editingId)}`
        : '/api/admin/pages';
      const method = editingId ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: authHeaders(),
        body: JSON.stringify(payload),
      });
      if (res.status === 401) {
        onUnauthorized();
        return;
      }
      const json = await res.json();
      if (!res.ok || !json.ok) {
        showToast('error', json.error || 'Could not save page.');
        return;
      }
      onPagesUpdated(json.pages);
      showToast('success', editingId ? 'CMS page updated.' : 'New CMS page published.');
      resetForm();
    } catch {
      showToast('error', 'Network error saving page.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    try {
      const res = await fetch(`/api/admin/pages/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: authHeaders(),
      });
      if (res.status === 401) {
        onUnauthorized();
        return;
      }
      const json = await res.json();
      if (res.ok && json.ok) {
        onPagesUpdated(json.pages);
        if (editingId === id) resetForm();
        showToast('success', 'CMS page deleted.');
      }
    } catch {
      showToast('error', 'Failed to delete page.');
    }
  }

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      {/* Page Builder Form */}
      <form
        onSubmit={handleSave}
        className="xl:col-span-7 bg-white border border-slate-200 rounded-xl p-5 space-y-4"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <FileText className="w-4 h-4 text-[#125008]" />
            {editingId ? 'Edit Custom CMS Page' : 'Create New Website Page'}
          </h2>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="text-xs text-slate-500 hover:text-slate-900 cursor-pointer"
            >
              Cancel edit
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Page Title *
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Wholesale & Distributors"
              className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              URL Slug (e.g. /distributors)
            </label>
            <div className="flex items-center">
              <span className="h-9 px-2.5 flex items-center bg-slate-100 border border-r-0 border-slate-200 rounded-l-lg text-xs text-slate-500 font-mono">
                /
              </span>
              <input
                type="text"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="wholesale-distributors"
                className="flex-1 h-9 px-3 rounded-r-lg border border-slate-200 text-sm font-mono"
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              SEO Meta Description
            </label>
            <input
              type="text"
              value={metaDescription}
              onChange={(e) => setMetaDescription(e.target.value)}
              placeholder="Short summary for search engines"
              className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Publication Status
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as 'published' | 'draft')}
              className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm bg-white"
            >
              <option value="published">Published (Live on Website)</option>
              <option value="draft">Draft (Hidden from Public)</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">
            Hero Subtitle
          </label>
          <textarea
            rows={2}
            value={heroSubtitle}
            onChange={(e) => setHeroSubtitle(e.target.value)}
            placeholder="Introductory copy shown inside the page hero banner..."
            className="w-full p-3 rounded-lg border border-slate-200 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">
            Hero Banner Image (URL or Upload)
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={heroImage}
              onChange={(e) => setHeroImage(e.target.value)}
              className="flex-1 h-9 px-3 rounded-lg border border-slate-200 text-xs"
            />
            <label className="inline-flex items-center gap-1 h-9 px-3 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold cursor-pointer shrink-0">
              <Upload className="w-3.5 h-3.5" />
              {uploadingField === 'page-hero' ? '...' : 'Upload'}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) onImageUpload(file, 'page-hero', setHeroImage);
                }}
              />
            </label>
          </div>
        </div>

        {/* Dynamic Page Sections */}
        <div className="space-y-3 pt-2 border-t border-slate-100">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold uppercase tracking-wide text-slate-600">
              Page Content Sections ({sections.length})
            </p>
            <button
              type="button"
              onClick={() => setSections((prev) => [...prev, makeEmptySection(prev.length + 1)])}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#125008] hover:underline cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Section
            </button>
          </div>

          {sections.map((sec, idx) => (
            <div
              key={sec.id}
              className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 space-y-2.5"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-600">Section {idx + 1}</span>
                {sections.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setSections((prev) => prev.filter((_, i) => i !== idx))}
                    className="text-xs text-rose-600 hover:underline cursor-pointer"
                  >
                    Remove
                  </button>
                )}
              </div>
              <input
                type="text"
                value={sec.heading}
                onChange={(e) => updateSection(idx, { heading: e.target.value })}
                placeholder="Section Heading"
                className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-white text-sm"
              />
              <textarea
                rows={3}
                value={sec.body}
                onChange={(e) => updateSection(idx, { body: e.target.value })}
                placeholder="Section body text (use blank lines between paragraphs)"
                className="w-full p-2.5 rounded-lg border border-slate-200 bg-white text-sm"
              />
              <div className="flex gap-2">
                <input
                  type="text"
                  value={sec.image || ''}
                  onChange={(e) => updateSection(idx, { image: e.target.value })}
                  placeholder="Optional section image URL"
                  className="flex-1 h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-xs"
                />
                <label className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-xs font-semibold cursor-pointer shrink-0">
                  <Upload className="w-3 h-3" />
                  {uploadingField === `page-sec-${idx}` ? '...' : 'Upload'}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        onImageUpload(file, `page-sec-${idx}`, (url) =>
                          updateSection(idx, { image: url })
                        );
                      }
                    }}
                  />
                </label>
              </div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Call-to-Action Button Label
            </label>
            <input
              type="text"
              value={ctaLabel}
              onChange={(e) => setCtaLabel(e.target.value)}
              placeholder="e.g. Request Quote"
              className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Call-to-Action Link
            </label>
            <input
              type="text"
              value={ctaLink}
              onChange={(e) => setCtaLink(e.target.value)}
              placeholder="/our-products#request-form"
              className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm font-mono"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-5 text-xs font-medium text-slate-700">
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={showInHeader}
              onChange={(e) => setShowInHeader(e.target.checked)}
              className="accent-[#125008]"
            />
            Add link to Top Header Menu
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={showInFooter}
              onChange={(e) => setShowInFooter(e.target.checked)}
              className="accent-[#125008]"
            />
            Add link to Footer Quick Links
          </label>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="w-full h-10 rounded-lg bg-[#125008] hover:bg-[#0e3f06] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
        >
          {editingId ? <Save className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          {saving ? 'Saving Page...' : editingId ? 'Update Page' : 'Publish Website Page'}
        </button>
      </form>

      {/* Existing Custom Pages List */}
      <div className="xl:col-span-5 bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900">Custom CMS Pages ({pages.length})</h2>
          <span className="text-xs text-slate-500">Live URL routing</span>
        </div>

        {pages.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-500">
            No custom pages created yet. Build one on the left to add new pages to your site.
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {pages.map((pg) => (
              <div key={pg.id} className="p-4 space-y-2 hover:bg-slate-50/70">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className="text-sm font-bold text-slate-900 truncate">{pg.title}</p>
                      <span
                        className={`text-[10px] font-semibold px-1.5 py-0.5 rounded border ${
                          pg.status === 'published'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-slate-100 text-slate-600 border-slate-200'
                        }`}
                      >
                        {pg.status === 'published' ? 'Published' : 'Draft'}
                      </span>
                    </div>
                    <p className="text-xs font-mono text-[#125008] mt-0.5">/{pg.slug}</p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    {pg.status === 'published' && (
                      <button
                        type="button"
                        onClick={() => onPreviewRoute(`/${pg.slug}` as PageRoute)}
                        className="p-1.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 cursor-pointer"
                        title="Open live page"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => startEdit(pg)}
                      className="p-1.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 cursor-pointer"
                      title="Edit page"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    {canDelete && (
                      <button
                        type="button"
                        onClick={() => handleDelete(pg.id)}
                        className="p-1.5 rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 cursor-pointer"
                        title="Delete page (Super Admin only)"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
                <p className="text-[11px] text-slate-500">
                  {pg.sections.length} section{pg.sections.length === 1 ? '' : 's'}
                  {pg.showInHeader ? ' • In Header' : ''}
                  {pg.showInFooter ? ' • In Footer' : ''}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
