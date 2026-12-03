import React, { useState } from 'react';
import {
  BookOpen,
  Edit3,
  ExternalLink,
  Plus,
  Save,
  Trash2,
  Upload,
} from 'lucide-react';
import type { CmsBlogPost, PageRoute } from '../../types/cms';

interface BlogPostsTabProps {
  posts: CmsBlogPost[];
  canDelete: boolean;
  defaultAuthor: string;
  authHeaders: () => Record<string, string>;
  uploadingField: string | null;
  onImageUpload: (file: File, fieldKey: string, onUrlReady: (url: string) => void) => void;
  onPostsUpdated: (posts: CmsBlogPost[]) => void;
  onPreviewRoute: (route: PageRoute) => void;
  onUnauthorized: () => void;
  showToast: (type: 'success' | 'error', text: string) => void;
}

export function BlogPostsTab({
  posts,
  canDelete,
  defaultAuthor,
  authHeaders,
  uploadingField,
  onImageUpload,
  onPostsUpdated,
  onPreviewRoute,
  onUnauthorized,
  showToast,
}: BlogPostsTabProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [category, setCategory] = useState<CmsBlogPost['category']>('News');
  const [author, setAuthor] = useState(defaultAuthor);
  const [excerpt, setExcerpt] = useState('');
  const [content, setContent] = useState('');
  const [coverImage, setCoverImage] = useState('/src/assets/vil/IMG-20250303-WA0021-1024x683.jpg');
  const [status, setStatus] = useState<'published' | 'draft'>('published');

  function resetForm() {
    setEditingId(null);
    setTitle('');
    setSlug('');
    setCategory('News');
    setAuthor(defaultAuthor);
    setExcerpt('');
    setContent('');
    setCoverImage('/src/assets/vil/IMG-20250303-WA0021-1024x683.jpg');
    setStatus('published');
  }

  function startEdit(p: CmsBlogPost) {
    setEditingId(p.id);
    setTitle(p.title);
    setSlug(p.slug);
    setCategory(p.category);
    setAuthor(p.author);
    setExcerpt(p.excerpt);
    setContent(p.content);
    setCoverImage(p.coverImage);
    setStatus(p.status);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !content.trim()) {
      showToast('error', 'Article title and body content are required.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        slug: slug.trim() || title.trim(),
        category,
        author: author.trim() || defaultAuthor,
        excerpt: excerpt.trim(),
        content: content.trim(),
        coverImage: coverImage.trim(),
        status,
      };
      const url = editingId
        ? `/api/admin/posts/${encodeURIComponent(editingId)}`
        : '/api/admin/posts';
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
        showToast('error', json.error || 'Could not save article.');
        return;
      }
      onPostsUpdated(json.posts);
      showToast('success', editingId ? 'Article updated.' : 'Article published to Blog.');
      resetForm();
    } catch {
      showToast('error', 'Network error saving article.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    try {
      const res = await fetch(`/api/admin/posts/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: authHeaders(),
      });
      if (res.status === 401) {
        onUnauthorized();
        return;
      }
      const json = await res.json();
      if (res.ok && json.ok) {
        onPostsUpdated(json.posts);
        if (editingId === id) resetForm();
        showToast('success', 'Article deleted.');
      }
    } catch {
      showToast('error', 'Failed to delete article.');
    }
  }

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      <form
        onSubmit={handleSave}
        className="xl:col-span-7 bg-white border border-slate-200 rounded-xl p-5 space-y-4"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-[#125008]" />
            {editingId ? 'Edit Blog Article' : 'Write New Blog / News Post'}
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
              Article Title *
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Healthy Poundo Yam Preparation Tips"
              className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              URL Slug (/blog/slug)
            </label>
            <input
              type="text"
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              placeholder="auto-generated-from-title"
              className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm font-mono"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as CmsBlogPost['category'])}
              className="w-full h-9 px-2.5 rounded-lg border border-slate-200 text-sm bg-white"
            >
              <option value="News">News</option>
              <option value="Recipes">Recipes</option>
              <option value="Agribusiness">Agribusiness</option>
              <option value="Company Updates">Company Updates</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Author</label>
            <input
              type="text"
              value={author}
              onChange={(e) => setAuthor(e.target.value)}
              className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as 'published' | 'draft')}
              className="w-full h-9 px-2.5 rounded-lg border border-slate-200 text-sm bg-white"
            >
              <option value="published">Published</option>
              <option value="draft">Draft</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">
            Cover Image (URL or Upload)
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={coverImage}
              onChange={(e) => setCoverImage(e.target.value)}
              className="flex-1 h-9 px-3 rounded-lg border border-slate-200 text-xs"
            />
            <label className="inline-flex items-center gap-1 h-9 px-3 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold cursor-pointer shrink-0">
              <Upload className="w-3.5 h-3.5" />
              {uploadingField === 'post-cover' ? '...' : 'Upload'}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) onImageUpload(file, 'post-cover', setCoverImage);
                }}
              />
            </label>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">
            Short Excerpt
          </label>
          <textarea
            rows={2}
            value={excerpt}
            onChange={(e) => setExcerpt(e.target.value)}
            placeholder="Brief preview summary shown on the blog listing card..."
            className="w-full p-3 rounded-lg border border-slate-200 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">
            Article Body * (leave blank line between paragraphs)
          </label>
          <textarea
            rows={7}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Write your full article here..."
            className="w-full p-3 rounded-lg border border-slate-200 text-sm"
            required
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="w-full h-10 rounded-lg bg-[#125008] hover:bg-[#0e3f06] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
        >
          {editingId ? <Save className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          {saving ? 'Saving...' : editingId ? 'Update Article' : 'Publish Article'}
        </button>
      </form>

      <div className="xl:col-span-5 bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900">Blog Articles ({posts.length})</h2>
          <button
            type="button"
            onClick={() => onPreviewRoute('/blog')}
            className="text-xs font-semibold text-[#125008] hover:underline cursor-pointer"
          >
            View /blog
          </button>
        </div>

        {posts.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-500">No blog posts yet.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {posts.map((p) => (
              <div key={p.id} className="p-4 flex gap-3 items-start hover:bg-slate-50/70">
                <img
                  src={p.coverImage}
                  alt={p.title}
                  className="w-16 h-14 rounded-lg object-cover border border-slate-200 shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-bold text-slate-900 line-clamp-2">{p.title}</p>
                    <div className="flex items-center gap-1 shrink-0">
                      {p.status === 'published' && (
                        <button
                          type="button"
                          onClick={() => onPreviewRoute(`/blog/${p.slug}` as PageRoute)}
                          className="p-1.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 cursor-pointer"
                          title="Read live"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => startEdit(p)}
                        className="p-1.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 cursor-pointer"
                        title="Edit article"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => handleDelete(p.id)}
                          className="p-1.5 rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 cursor-pointer"
                          title="Delete article (Super Admin only)"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1">
                    {p.category} • {p.status === 'published' ? 'Published' : 'Draft'} • {p.author}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
