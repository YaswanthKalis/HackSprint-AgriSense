import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Globe,
  MapPin,
  MessageCircle,
  MessageSquare,
  Pin,
  Plus,
  Search,
  Send,
  ThumbsUp,
  Tractor,
  Users,
  X,
} from 'lucide-react';
import { useAgriSense } from '../context/AgriSenseContext';
import { FORUM_CATEGORIES_META } from '../data/agrisenseExtendedData';
import { ForumCategory, ForumPost, ForumScope } from '../types/agrisense';

function extractDistrict(location: string): string {
  const known = ['Namakkal', 'Erode', 'Madurai', 'Salem', 'Coimbatore', 'Karur'];
  const hit = known.find((d) => location.toLowerCase().includes(d.toLowerCase()));
  return hit ?? 'Namakkal';
}

function formatRelativeTime(iso: string): string {
  const diffMin = Math.max(1, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.round(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return `${Math.round(diffHr / 24)}d ago`;
}

export const CommunityForumPage: React.FC = () => {
  const {
    activeFarm,
    session,
    preferences,
    forumPosts,
    addForumPost,
    addForumReply,
    togglePostHelpful,
    toggleReplyHelpful,
    setActivePage,
    setPreselectedEquipmentCategory,
  } = useAgriSense();

  const lang = preferences.language;
  const farmDistrict = extractDistrict(activeFarm.location);

  const [scopeFilter, setScopeFilter] = useState<'all' | ForumScope>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | ForumCategory>('all');
  const [sortBy, setSortBy] = useState<'recent' | 'helpful' | 'unanswered'>('recent');
  const [searchQuery, setSearchQuery] = useState('');

  const [activePostId, setActivePostId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');

  const [composeOpen, setComposeOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newBody, setNewBody] = useState('');
  const [newCategory, setNewCategory] = useState<ForumCategory>('crops');
  const [newScope, setNewScope] = useState<ForumScope>('district');
  const [newCropTag, setNewCropTag] = useState(activeFarm.primary_crops[0] || 'Groundnut');

  const activePost: ForumPost | null = useMemo(
    () => forumPosts.find((p) => p.id === activePostId) ?? null,
    [forumPosts, activePostId]
  );

  const filteredPosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return forumPosts
      .filter((post) => {
        if (scopeFilter === 'district' && post.district !== farmDistrict) return false;
        if (scopeFilter === 'state' && post.state !== 'Tamil Nadu') return false;
        if (scopeFilter === 'global' && post.scope !== 'global') return false;
        if (categoryFilter !== 'all' && post.category !== categoryFilter) return false;
        if (sortBy === 'unanswered' && post.replies.length > 0) return false;
        if (
          q &&
          !post.title.toLowerCase().includes(q) &&
          !post.body.toLowerCase().includes(q) &&
          !post.crop_tag.toLowerCase().includes(q) &&
          !post.district.toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (a.pinned && !b.pinned) return -1;
        if (!a.pinned && b.pinned) return 1;
        if (sortBy === 'helpful') return b.helpful_count - a.helpful_count;
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      });
  }, [forumPosts, scopeFilter, categoryFilter, sortBy, searchQuery, farmDistrict]);

  const handleCreatePost = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newBody.trim()) return;
    addForumPost({
      title: newTitle.trim(),
      body: newBody.trim(),
      category: newCategory,
      scope: newScope,
      state: 'Tamil Nadu',
      district: farmDistrict,
      crop_tag: newCropTag.trim() || 'General',
      author: session?.displayName || activeFarm.farmer_name,
      role_tag: 'Farmer',
    });
    setComposeOpen(false);
    setNewTitle('');
    setNewBody('');
  };

  const handleSendReply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePost || !replyText.trim()) return;
    addForumReply(activePost.id, {
      author: session?.displayName || activeFarm.farmer_name,
      district: farmDistrict,
      role_tag: 'Farmer',
      body: replyText.trim(),
    });
    setReplyText('');
  };

  const openLinkedEquipment = (category: ForumPost['linked_equipment_category']) => {
    if (category) {
      setPreselectedEquipmentCategory(category);
    }
    setActivePage('equipment');
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <section className="bg-white dark:bg-[#161E19] border border-[#E2E6DC] dark:border-[#26332A] rounded-lg p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#245B36] dark:text-[#7BB466]">
              <Users className="w-4 h-4" />
              <span>CONNECT · SHARE · LEARN · GROW TOGETHER</span>
            </div>
            <h2 className="font-display text-2xl font-bold text-[#27332A] dark:text-[#F0F4F0] mt-1">
              {lang === 'ta' ? 'விவசாயிகள் சமூக மன்றம்' : 'Farmer Community Forum'}
            </h2>
            <p className="text-sm text-[#778477] dark:text-[#96A596] mt-1 max-w-2xl">
              Ask questions, share local weather observations, disease experiences, mandi rates, and equipment availability across{' '}
              <strong className="text-[#27332A] dark:text-[#EDF2ED]">{farmDistrict}</strong>, Tamil Nadu, or global farmer threads.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setComposeOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-md bg-[#245B36] text-white hover:bg-[#1D4A2C] transition-colors shrink-0 self-start lg:self-center"
          >
            <Plus className="w-4 h-4" />
            <span>Ask / Share Experience</span>
          </button>
        </div>

        {/* Slide 10 Mandatory Community Disclaimer */}
        <div className="mt-4 p-3 rounded-md bg-[#E9A23B]/12 border border-[#E9A23B]/35 text-xs text-[#7D4F09] dark:text-[#F4C46D] flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>
            <strong>Important:</strong> Community posts are user-generated peer experiences and should{' '}
            <strong>not</strong> automatically be treated as verified expert advice. Verify chemical or disease treatment decisions with your local agricultural extension office (KVK).
          </span>
        </div>
      </section>

      {/* Regional Reach Tabs + Topic Filters */}
      <section className="bg-white dark:bg-[#161E19] border border-[#E2E6DC] dark:border-[#26332A] rounded-lg p-4 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* Regional Scope Toggle */}
          <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E] rounded-md">
            {[
              { id: 'all', label: 'All Regions', icon: Globe },
              { id: 'district', label: `My District (${farmDistrict})`, icon: MapPin },
              { id: 'state', label: 'Tamil Nadu', icon: MapPin },
              { id: 'global', label: 'Global Reach', icon: Globe },
            ].map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setScopeFilter(id as 'all' | ForumScope)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded transition-colors ${
                  scopeFilter === id
                    ? 'bg-[#245B36] text-white'
                    : 'text-[#27332A] dark:text-[#D5DFD5] hover:text-[#245B36]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{label}</span>
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <div className="relative flex-1 sm:w-56">
              <Search className="w-4 h-4 text-[#778477] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search discussions..."
                className="w-full pl-9 pr-3 py-1.5 text-xs bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E] rounded-md text-[#27332A] dark:text-[#F0F4F0]"
              />
            </div>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'recent' | 'helpful' | 'unanswered')}
              className="px-2.5 py-1.5 text-xs bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E] rounded-md text-[#27332A] dark:text-[#F0F4F0]"
            >
              <option value="recent">Recent</option>
              <option value="helpful">Most Helpful</option>
              <option value="unanswered">Unanswered</option>
            </select>
          </div>
        </div>

        {/* Category Pills (Slide 10 Topics) */}
        <div className="pt-3 border-t border-[#E2E6DC] dark:border-[#26332A] flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setCategoryFilter('all')}
            className={`px-3 py-1 text-xs font-medium rounded-full border transition-colors ${
              categoryFilter === 'all'
                ? 'bg-[#245B36] text-white border-[#245B36]'
                : 'bg-[#F7F8F3] dark:bg-[#1B251E] border-[#E2E6DC] dark:border-[#2A382E] text-[#27332A] dark:text-[#D5DFD5]'
            }`}
          >
            All Topics
          </button>
          {(Object.keys(FORUM_CATEGORIES_META) as ForumCategory[]).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1 text-xs font-medium rounded-full border transition-colors ${
                categoryFilter === cat
                  ? 'bg-[#245B36] text-white border-[#245B36]'
                  : 'bg-[#F7F8F3] dark:bg-[#1B251E] border-[#E2E6DC] dark:border-[#2A382E] text-[#27332A] dark:text-[#D5DFD5] hover:border-[#245B36]'
              }`}
            >
              {lang === 'ta'
                ? FORUM_CATEGORIES_META[cat].label_ta
                : FORUM_CATEGORIES_META[cat].label}
            </button>
          ))}
        </div>
      </section>

      {/* Main Content: Feed + Regional Quick Sidebar */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-4">
          {filteredPosts.length === 0 ? (
            <div className="bg-white dark:bg-[#161E19] border border-[#E2E6DC] dark:border-[#26332A] rounded-lg p-12 text-center">
              <MessageCircle className="w-10 h-10 text-[#778477] mx-auto mb-3 opacity-60" />
              <div className="font-display font-semibold text-base text-[#27332A] dark:text-[#F0F4F0]">
                No discussions match your filter
              </div>
              <p className="text-xs text-[#778477] mt-1">
                Start a conversation with farmers in {farmDistrict} or switch to All Regions.
              </p>
            </div>
          ) : (
            filteredPosts.map((post) => (
              <article
                key={post.id}
                className="bg-white dark:bg-[#161E19] border border-[#E2E6DC] dark:border-[#26332A] rounded-lg p-5 hover:border-[#245B36] dark:hover:border-[#6B9B55] transition-colors space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-full bg-[#245B36]/15 dark:bg-[#6B9B55]/20 text-[#245B36] dark:text-[#89C474] font-display font-bold text-xs flex items-center justify-center shrink-0">
                      {post.author_initials}
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5 text-xs">
                        <span className="font-semibold text-[#27332A] dark:text-[#F0F4F0]">
                          {post.author}
                        </span>
                        <span className="px-1.5 py-0.5 text-[10px] font-medium rounded bg-[#F7F8F3] dark:bg-[#1E2A22] border border-[#E2E6DC] dark:border-[#2A382E] text-[#778477] dark:text-[#96A596]">
                          {post.role_tag}
                        </span>
                      </div>
                      <div className="text-[11px] text-[#778477] dark:text-[#96A596] flex items-center gap-1.5">
                        <MapPin className="w-3 h-3" />
                        <span>
                          {post.district}, {post.state}
                        </span>
                        <span>·</span>
                        <span>{formatRelativeTime(post.created_at)}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {post.pinned && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-semibold rounded-full bg-[#245B36]/10 text-[#245B36] dark:text-[#89C474]">
                        <Pin className="w-3 h-3" /> Local Highlight
                      </span>
                    )}
                    <span className="px-2 py-0.5 text-[10px] font-semibold rounded-full bg-[#F7F8F3] dark:bg-[#1E2A22] border border-[#E2E6DC] dark:border-[#2A382E] text-[#27332A] dark:text-[#DCE5DC]">
                      {FORUM_CATEGORIES_META[post.category].label}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setActivePostId(post.id)}
                  className="text-left block w-full group"
                >
                  <h3 className="font-display font-bold text-base text-[#27332A] dark:text-[#F0F4F0] group-hover:text-[#245B36] dark:group-hover:text-[#89C474] transition-colors">
                    {post.title}
                  </h3>
                  <p className="text-sm text-[#4F5D52] dark:text-[#BFC9C0] mt-1.5 leading-relaxed line-clamp-2">
                    {post.body}
                  </p>
                </button>

                <div className="pt-3 border-t border-[#E2E6DC] dark:border-[#26332A] flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 text-[11px] font-medium rounded bg-[#EEF3EA] dark:bg-[#1F2D23] text-[#245B36] dark:text-[#89C474]">
                      #{post.crop_tag}
                    </span>
                    <span className="text-[11px] text-[#778477] dark:text-[#96A596] capitalize">
                      {post.scope} scope
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    {post.linked_equipment_category && (
                      <button
                        type="button"
                        onClick={() => openLinkedEquipment(post.linked_equipment_category)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded border border-[#245B36]/30 text-[#245B36] dark:text-[#89C474] hover:bg-[#245B36]/10"
                      >
                        <Tractor className="w-3.5 h-3.5" />
                        <span>View Rental</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => togglePostHelpful(post.id)}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded border transition-colors ${
                        post.user_marked_helpful
                          ? 'bg-[#245B36] text-white border-[#245B36]'
                          : 'bg-[#F7F8F3] dark:bg-[#1B251E] border-[#E2E6DC] dark:border-[#2A382E] text-[#27332A] dark:text-[#DCE5DC] hover:border-[#245B36]'
                      }`}
                    >
                      <ThumbsUp className="w-3.5 h-3.5" />
                      <span className="tabular-nums">{post.helpful_count}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setActivePostId(post.id)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded border border-[#E2E6DC] dark:border-[#2A382E] bg-[#F7F8F3] dark:bg-[#1B251E] text-[#27332A] dark:text-[#DCE5DC] hover:border-[#245B36]"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span className="tabular-nums">{post.replies.length} replies</span>
                    </button>
                  </div>
                </div>
              </article>
            ))
          )}
        </div>

        {/* Right Community Insights Rail */}
        <aside className="lg:col-span-4 space-y-4">
          <div className="bg-white dark:bg-[#161E19] border border-[#E2E6DC] dark:border-[#26332A] rounded-lg p-5 space-y-3">
            <h3 className="font-display font-semibold text-sm text-[#27332A] dark:text-[#F0F4F0]">
              Community Flow (Peer Knowledge)
            </h3>
            <ol className="space-y-2 text-xs text-[#4F5D52] dark:text-[#C5CFC6]">
              {[
                'Ask a local question or share a field lesson',
                'Connect with farmers in your district or state',
                'Pool nearby machinery rentals or mandi tips',
                'Always cross-check disease advice with KVK',
              ].map((step, i) => (
                <li key={step} className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-[#245B36]/10 text-[#245B36] dark:text-[#89C474] font-mono text-[10px] font-bold flex items-center justify-center shrink-0">
                    {i + 1}
                  </span>
                  <span className="pt-0.5">{step}</span>
                </li>
              ))}
            </ol>
          </div>

          <div className="bg-white dark:bg-[#161E19] border border-[#E2E6DC] dark:border-[#26332A] rounded-lg p-5 space-y-3">
            <h3 className="font-display font-semibold text-sm text-[#27332A] dark:text-[#F0F4F0]">
              Forum Snapshot (Demo)
            </h3>
            <div className="grid grid-cols-2 gap-3 text-center">
              <div className="p-3 rounded-md bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E]">
                <div className="font-mono text-xl font-bold text-[#245B36] dark:text-[#89C474] tabular-nums">
                  {forumPosts.length}
                </div>
                <div className="text-[11px] text-[#778477] dark:text-[#96A596]">Active Threads</div>
              </div>
              <div className="p-3 rounded-md bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E]">
                <div className="font-mono text-xl font-bold text-[#245B36] dark:text-[#89C474] tabular-nums">
                  {forumPosts.reduce((s, p) => s + p.replies.length, 0)}
                </div>
                <div className="text-[11px] text-[#778477] dark:text-[#96A596]">Peer Replies</div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setActivePage('assistant')}
              className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold rounded-md border border-[#245B36]/35 text-[#245B36] dark:text-[#89C474] hover:bg-[#245B36]/10"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>Need AI Context? Open Assistant</span>
            </button>
          </div>
        </aside>
      </div>

      {/* Thread Detail Drawer / Modal */}
      {activePost && (
        <div className="fixed inset-0 z-50 bg-[#0F1511]/70 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#161E19] border border-[#E2E6DC] dark:border-[#2A382E] rounded-lg max-w-2xl w-full max-h-[88vh] flex flex-col shadow-2xl overflow-hidden">
            <div className="p-5 border-b border-[#E2E6DC] dark:border-[#26332A] flex items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#245B36] dark:text-[#7BB466] font-semibold">
                  <span>{FORUM_CATEGORIES_META[activePost.category].label}</span>
                  <span>·</span>
                  <span>{activePost.district}, {activePost.state}</span>
                  <span>·</span>
                  <span className="capitalize">{activePost.scope}</span>
                </div>
                <h3 className="font-display text-lg font-bold text-[#27332A] dark:text-[#F0F4F0] mt-1">
                  {activePost.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActivePostId(null)}
                className="p-1.5 text-[#778477] hover:text-[#27332A]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              <div className="space-y-3">
                <p className="text-sm text-[#27332A] dark:text-[#E5ECE6] leading-relaxed whitespace-pre-wrap">
                  {activePost.body}
                </p>
                <div className="flex items-center justify-between text-xs text-[#778477] dark:text-[#96A596]">
                  <span>
                    Posted by <strong>{activePost.author}</strong> ({activePost.role_tag}) · {formatRelativeTime(activePost.created_at)}
                  </span>
                  <button
                    type="button"
                    onClick={() => togglePostHelpful(activePost.id)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded border text-xs font-medium ${
                      activePost.user_marked_helpful
                        ? 'bg-[#245B36] text-white border-[#245B36]'
                        : 'border-[#E2E6DC] dark:border-[#2A382E]'
                    }`}
                  >
                    <ThumbsUp className="w-3 h-3" /> Helpful ({activePost.helpful_count})
                  </button>
                </div>
              </div>

              <div className="pt-4 border-t border-[#E2E6DC] dark:border-[#26332A] space-y-3">
                <div className="text-xs font-semibold text-[#778477] dark:text-[#96A596]">
                  Community Replies ({activePost.replies.length})
                </div>

                {activePost.replies.length === 0 ? (
                  <p className="text-xs text-[#778477] italic">
                    No replies yet — share your regional experience below.
                  </p>
                ) : (
                  activePost.replies.map((rep) => (
                    <div
                      key={rep.id}
                      className="p-3.5 rounded-md bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E] space-y-1.5"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-[#27332A] dark:text-[#F0F4F0]">
                            {rep.author}
                          </span>
                          <span className="px-1.5 py-0.5 text-[10px] rounded bg-white dark:bg-[#161E19] border border-[#E2E6DC] dark:border-[#26332A] text-[#245B36] dark:text-[#89C474]">
                            {rep.role_tag}
                          </span>
                          <span className="text-[#778477]">{rep.district}</span>
                        </div>
                        <span className="text-[11px] text-[#778477]">
                          {formatRelativeTime(rep.created_at)}
                        </span>
                      </div>
                      <p className="text-xs text-[#27332A] dark:text-[#DCE5DC] leading-relaxed">
                        {rep.body}
                      </p>
                      <button
                        type="button"
                        onClick={() => toggleReplyHelpful(activePost.id, rep.id)}
                        className={`inline-flex items-center gap-1 text-[11px] font-medium ${
                          rep.user_marked_helpful
                            ? 'text-[#245B36] dark:text-[#89C474]'
                            : 'text-[#778477] hover:text-[#245B36]'
                        }`}
                      >
                        <ThumbsUp className="w-3 h-3" /> Helpful ({rep.helpful_count})
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>

            <form
              onSubmit={handleSendReply}
              className="p-4 border-t border-[#E2E6DC] dark:border-[#26332A] flex items-center gap-2.5 bg-[#F7F8F3]/60 dark:bg-[#121915]"
            >
              <input
                type="text"
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder="Write a helpful reply from your field experience..."
                className="flex-1 px-3 py-2 text-sm bg-white dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E] rounded-md text-[#27332A] dark:text-[#F0F4F0]"
              />
              <button
                type="submit"
                disabled={!replyText.trim()}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-md bg-[#245B36] text-white hover:bg-[#1D4A2C] disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Reply</span>
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Ask / Share New Post Modal */}
      {composeOpen && (
        <div className="fixed inset-0 z-50 bg-[#0F1511]/70 flex items-center justify-center p-4">
          <form
            onSubmit={handleCreatePost}
            className="bg-white dark:bg-[#161E19] border border-[#E2E6DC] dark:border-[#2A382E] rounded-lg max-w-xl w-full shadow-2xl p-5 space-y-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#E2E6DC] dark:border-[#26332A]">
              <h3 className="font-display text-lg font-bold text-[#27332A] dark:text-[#F0F4F0]">
                Start a Farmer Discussion
              </h3>
              <button
                type="button"
                onClick={() => setComposeOpen(false)}
                className="p-1.5 text-[#778477]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <label className="block">
              <span className="text-xs font-medium text-[#778477]">Discussion Title</span>
              <input
                type="text"
                required
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="e.g., Looking for maize seed drill in Gobichettipalayam this weekend"
                className="mt-1 w-full px-3 py-2 text-sm bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E] rounded-md text-[#27332A] dark:text-[#F0F4F0]"
              />
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <label className="block">
                <span className="text-xs font-medium text-[#778477]">Category</span>
                <select
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value as ForumCategory)}
                  className="mt-1 w-full px-3 py-2 text-xs bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E] rounded-md text-[#27332A] dark:text-[#F0F4F0]"
                >
                  {(Object.keys(FORUM_CATEGORIES_META) as ForumCategory[]).map((cat) => (
                    <option key={cat} value={cat}>
                      {FORUM_CATEGORIES_META[cat].label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="text-xs font-medium text-[#778477]">Reach Scope</span>
                <select
                  value={newScope}
                  onChange={(e) => setNewScope(e.target.value as ForumScope)}
                  className="mt-1 w-full px-3 py-2 text-xs bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E] rounded-md text-[#27332A] dark:text-[#F0F4F0]"
                >
                  <option value="district">My District ({farmDistrict})</option>
                  <option value="state">Tamil Nadu</option>
                  <option value="global">Global Reach</option>
                </select>
              </label>

              <label className="block">
                <span className="text-xs font-medium text-[#778477]">Crop Tag</span>
                <input
                  type="text"
                  value={newCropTag}
                  onChange={(e) => setNewCropTag(e.target.value)}
                  className="mt-1 w-full px-3 py-2 text-xs bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E] rounded-md text-[#27332A] dark:text-[#F0F4F0]"
                />
              </label>
            </div>

            <label className="block">
              <span className="text-xs font-medium text-[#778477]">Details & Question</span>
              <textarea
                rows={4}
                required
                value={newBody}
                onChange={(e) => setNewBody(e.target.value)}
                placeholder="Share your soil condition, crop age, weather observation, or question..."
                className="mt-1 w-full px-3 py-2 text-sm bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E] rounded-md text-[#27332A] dark:text-[#F0F4F0]"
              />
            </label>

            <div className="flex justify-end gap-3 pt-1">
              <button
                type="button"
                onClick={() => setComposeOpen(false)}
                className="px-4 py-2 text-xs font-medium rounded-md border border-[#E2E6DC] dark:border-[#2A382E]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 text-sm font-semibold rounded-md bg-[#245B36] text-white hover:bg-[#1D4A2C]"
              >
                Publish Post
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
