/* iSmartUtilityKit v4.0 — HTML Page Builder & Generator Pro (44 components, 12 templates, Flow + Free X/Y Canvas, custom saved snippets, SEO/OG meta, optional dark-mode toggle export, sandboxed preview, HTML/CSS/ZIP export + shared window.PK_HTML_SHARED API for HTML File Editor) */
(() => {
  'use strict';
  const T = (window.PK_TOOLS = window.PK_TOOLS || {});
  const DRAFTS_KEY = 'isk_html_builder_drafts_v1';
  const SNIPPETS_KEY = 'isk_html_builder_snippets_v1';

  const FONTS = [
    ['System Sans', 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'],
    ['Geometric Sans', '"Segoe UI", "Helvetica Neue", Arial, sans-serif'],
    ['Editorial Serif', 'Georgia, "Times New Roman", Times, serif'],
    ['Humanist Serif', '"Palatino Linotype", "Book Antiqua", Palatino, serif'],
    ['Monospace Code', 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace'],
    ['Rounded Friendly', 'ui-rounded, "Trebuchet MS", Verdana, sans-serif']
  ];

  const THEMES = {
    light: { label: 'Clean Light', bg: '#f8fafc', text: '#0f172a', primary: '#3554f5' },
    dark: { label: 'Slate Dark', bg: '#0b1120', text: '#f1f5f9', primary: '#6366f1' },
    neon: { label: 'Midnight Neon', bg: '#090d16', text: '#e2e8f0', primary: '#06b6d4' },
    warm: { label: 'Warm Editorial', bg: '#faf6ef', text: '#1d1c1a', primary: '#d97706' },
    pastel: { label: 'Pastel Blossom', bg: '#fef7ff', text: '#1e1b4b', primary: '#ec4899' },
    mint: { label: 'Emerald FinTech', bg: '#f0fdf4', text: '#052e16', primary: '#059669' },
    brutal: { label: 'Brutalist Pop', bg: '#fffbeb', text: '#111827', primary: '#ef4444' },
    slate: { label: 'Slate Minimal', bg: '#f1f5f9', text: '#1e293b', primary: '#0f172a' }
  };

  const SHADOWS = {
    none: 'none',
    soft: '0 4px 14px rgba(15, 23, 42, 0.08)',
    md: '0 12px 28px rgba(15, 23, 42, 0.14)',
    lg: '0 22px 48px rgba(15, 23, 42, 0.22)',
    brutal: '5px 5px 0 #111827'
  };

  const PALETTE_GROUPS = [
    {
      name: 'Layout',
      items: [
        { type: 'container', icon: '▭', label: 'Section' },
        { type: 'columns-2', icon: '◫', label: '2 Columns' },
        { type: 'columns-3', icon: '▥', label: '3 Columns' },
        { type: 'columns-4', icon: '▦', label: '4 Columns' },
        { type: 'flex-bar', icon: '▤', label: 'Flex Row' },
        { type: 'split-hero', icon: '◧', label: 'Split Box' },
        { type: 'divider', icon: '―', label: 'Divider' },
        { type: 'spacer', icon: '↕', label: 'Spacer' }
      ]
    },
    {
      name: 'Sections',
      items: [
        { type: 'announcement', icon: '📣', label: 'Announce' },
        { type: 'navbar', icon: '☰', label: 'Navbar' },
        { type: 'hero', icon: '★', label: 'Hero' },
        { type: 'logo-cloud', icon: '◈', label: 'Logos' },
        { type: 'steps', icon: '①', label: '3 Steps' },
        { type: 'pricing', icon: '₹', label: 'Pricing' },
        { type: 'timeline', icon: '╽', label: 'Timeline' },
        { type: 'newsletter', icon: '✉', label: 'Newsletter' },
        { type: 'cta-banner', icon: '⚡', label: 'CTA Band' },
        { type: 'faq', icon: '?', label: 'FAQ' },
        { type: 'footer', icon: '▬', label: 'Footer' }
      ]
    },
    {
      name: 'Content',
      items: [
        { type: 'heading', icon: 'H', label: 'Heading' },
        { type: 'paragraph', icon: '¶', label: 'Paragraph' },
        { type: 'card', icon: '▣', label: 'Card' },
        { type: 'avatar-card', icon: '◉', label: 'Author' },
        { type: 'badge', icon: '●', label: 'Badge' },
        { type: 'alert', icon: '!', label: 'Alert' },
        { type: 'quote', icon: '“', label: 'Quote' },
        { type: 'rating', icon: '✭', label: 'Review' },
        { type: 'list', icon: '•', label: 'Checklist' },
        { type: 'stats', icon: '#', label: 'KPI Stats' },
        { type: 'table', icon: '⊞', label: 'Table' },
        { type: 'compare', icon: '⇄', label: 'Pros/Cons' },
        { type: 'tabs', icon: '⊟', label: 'CSS Tabs' },
        { type: 'code-block', icon: '{}', label: 'Code Box' },
        { type: 'breadcrumbs', icon: '›', label: 'Crumbs' }
      ]
    },
    {
      name: 'Media & Forms',
      items: [
        { type: 'image', icon: '▧', label: 'Image' },
        { type: 'gallery', icon: '⊞', label: 'Gallery' },
        { type: 'video-embed', icon: '▷', label: 'Video' },
        { type: 'button', icon: '▶', label: 'Button' },
        { type: 'social-bar', icon: '◎', label: 'Socials' },
        { type: 'marquee', icon: '⇆', label: 'Ticker' },
        { type: 'progress', icon: '▰', label: 'Progress' },
        { type: 'form', icon: '✉', label: 'Form' },
        { type: 'input', icon: '▭', label: 'Input' },
        { type: 'custom', icon: '</>', label: 'HTML' }
      ]
    }
  ];

  const TEMPLATE_LIST = [
    ['blank', 'Blank Canvas'],
    ['saas', 'SaaS Landing Page'],
    ['waitlist', 'Startup Launch & Waitlist'],
    ['pricing-page', 'Pricing & Compare Page'],
    ['portfolio', 'Portfolio / Bio'],
    ['blog', 'Editorial Blog Article'],
    ['restaurant', 'Cafe & Menu Page'],
    ['conference', 'Conference / Event'],
    ['linkbio', 'Creator Link-in-Bio'],
    ['dashboard', 'Admin Dashboard Mockup'],
    ['contact', 'Contact & Form'],
    ['poster', 'Freeform Poster (X/Y)']
  ];

  const ALL_META = PALETTE_GROUPS.flatMap((g) => g.items);
  const metaOf = (type) => ALL_META.find((m) => m.type === type) || { type, icon: '◇', label: type };

  const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  const safeUrl = (u) => {
    const raw = String(u || '').trim();
    if (!raw) return '#';
    if (/^(https?:\/\/|mailto:|tel:|#|\/|\.\.?\/|data:image\/(?:png|jpe?g|webp|gif|svg\+xml);base64,|data:video\/(?:mp4|webm);base64,)/i.test(raw)) return raw;
    return '#';
  };
  const safeCssVal = (v) => String(v ?? '').replace(/[;{}<>]/g, '').replace(/(?:expression|javascript:|vbscript:|url\s*\()/gi, '').trim();
  const safeCustomCss = (v) => String(v ?? '').replace(/[<>]/g, '').replace(/(?:expression\s*\(|javascript:|vbscript:|@import)/gi, '').trim();
  const sanitizePreviewHtml = (html) => {
    try {
      const doc = new DOMParser().parseFromString(String(html || ''), 'text/html');
      doc.querySelectorAll('script, iframe, object, embed, link, meta, base, style').forEach((el) => el.remove());
      doc.body.querySelectorAll('*').forEach((el) => {
        for (const attr of [...el.attributes]) {
          const n = attr.name.toLowerCase();
          if (n.startsWith('on')) el.removeAttribute(attr.name);
          if ((n === 'href' || n === 'src' || n === 'xlink:href' || n === 'action') && /^\s*(javascript|vbscript|data:text\/html)/i.test(attr.value || '')) {
            el.setAttribute(attr.name, '#');
          }
        }
      });
      return doc.body.innerHTML;
    } catch { return esc(html); }
  };

  let _seq = 1;
  const uid = () => `hb_${Date.now().toString(36)}_${(_seq++).toString(36)}`;
  const clone = (x) => JSON.parse(JSON.stringify(x));

  function makeStyle(over = {}) {
    return Object.assign({
      bg: '', bg2: '', color: '', fontFamily: '', fontSize: '', fontWeight: '',
      lineHeight: '', letterSpacing: '', textAlign: '',
      padT: '', padR: '', padB: '', padL: '',
      marT: '', marB: '',
      borderW: '', borderStyle: 'solid', borderColor: '',
      radius: '', shadow: 'none', opacity: 100,
      width: '', maxWidth: '', minHeight: '', gap: '',
      customCss: ''
    }, over);
  }

  const PLACEHOLDER_IMG = 'data:image/svg+xml;base64,' + btoa(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 450"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#3554f5"/><stop offset="100%" stop-color="#ec4899"/></linearGradient></defs><rect width="800" height="450" fill="url(#g)"/><circle cx="240" cy="170" r="56" fill="rgba(255,255,255,0.22)"/><path d="M90 380 L290 210 L440 330 L560 245 L710 380 Z" fill="rgba(255,255,255,0.26)"/><text x="400" y="422" text-anchor="middle" fill="#fff" font-family="system-ui,sans-serif" font-size="22" font-weight="700" opacity="0.9">Image Placeholder - Upload or Paste URL</text></svg>`);
  const AVATAR_SVG = (initials = 'AS', c1 = '#3554f5', c2 = '#ec4899') => 'data:image/svg+xml;base64,' + btoa(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><defs><linearGradient id="a" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${c1}"/><stop offset="100%" stop-color="${c2}"/></linearGradient></defs><rect width="120" height="120" rx="60" fill="url(#a)"/><text x="60" y="72" text-anchor="middle" fill="#fff" font-family="system-ui,sans-serif" font-size="42" font-weight="800">${String(initials).replace(/[^A-Za-z0-9]/g, '').slice(0, 2) || 'UI'}</text></svg>`);

  const SOCIAL_ICONS = {
    x: '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M18.2 2h3.4l-7.4 8.5L23 22h-6.8l-5.3-7-6.1 7H1.4l7.9-9L1 2h7l4.8 6.4L18.2 2zm-1.2 18h1.9L7.1 3.9H5.1L17 20z"/></svg>',
    github: '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M12 .5a12 12 0 0 0-3.8 23.4c.6.1.8-.3.8-.6v-2.1c-3.3.7-4-1.4-4-1.4-.5-1.4-1.3-1.8-1.3-1.8-1.1-.8.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1.1 1.8 2.8 1.3 3.5 1 .1-.8.4-1.3.8-1.6-2.7-.3-5.5-1.3-5.5-6 0-1.3.5-2.4 1.2-3.2-.1-.3-.5-1.5.1-3.2 0 0 1-.3 3.3 1.2a11.5 11.5 0 0 1 6 0c2.3-1.5 3.3-1.2 3.3-1.2.6 1.7.2 2.9.1 3.2.8.8 1.2 1.9 1.2 3.2 0 4.7-2.8 5.7-5.5 6 .4.4.8 1.1.8 2.2v3.3c0 .3.2.7.8.6A12 12 0 0 0 12 .5z"/></svg>',
    linkedin: '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M4.98 3.5A2.5 2.5 0 1 1 5 8.5a2.5 2.5 0 0 1-.02-5zM3 9h4v12H3V9zm7 0h3.8v1.7h.1a4.2 4.2 0 0 1 3.8-2c4 0 4.8 2.6 4.8 6.1V21h-4v-5.5c0-1.3 0-3-1.8-3s-2.1 1.4-2.1 2.9V21h-4V9z"/></svg>',
    youtube: '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M23 7s-.2-1.7-1-2.4c-.9-1-1.9-1-2.4-1C16.2 3.3 12 3.3 12 3.3s-4.2 0-7.6.3c-.5 0-1.5.1-2.4 1C1.2 5.3 1 7 1 7S.8 9 .8 11v2c0 2 .2 4 .2 4s.2 1.7 1 2.4c.9 1 2.1.9 2.6 1 1.9.2 7.4.3 7.4.3s4.2 0 7.6-.3c.5 0 1.5-.1 2.4-1 .8-.7 1-2.4 1-2.4s.2-2 .2-4v-2c0-2-.2-4-.2-4zM9.8 15V8.6l6.2 3.2-6.2 3.2z"/></svg>',
    mail: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/></svg>',
    globe: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/></svg>'
  };

  function createNode(type, overrides = {}) {
    const base = { id: uid(), type, label: metaOf(type).label, hidden: false, props: {}, style: makeStyle(), x: 48, y: 48, w: 340, h: 120, z: 1, slots: null };
    switch (type) {
      case 'container':
        base.slots = [[]];
        base.props = { tag: 'section', centerContent: true };
        base.style = makeStyle({ padT: 28, padR: 24, padB: 28, padL: 24, radius: 14, bg: '#ffffff', borderW: 1, borderColor: '#e2e8f0', gap: 16 });
        base.w = 640; base.h = 220; break;
      case 'columns-2':
        base.slots = [[], []];
        base.props = { ratio: '1fr 1fr' };
        base.style = makeStyle({ gap: 20, padT: 8, padB: 8 });
        base.w = 720; base.h = 220; break;
      case 'columns-3':
        base.slots = [[], [], []];
        base.props = { ratio: '1fr 1fr 1fr' };
        base.style = makeStyle({ gap: 18, padT: 8, padB: 8 });
        base.w = 780; base.h = 220; break;
      case 'columns-4':
        base.slots = [[], [], [], []];
        base.props = { ratio: 'repeat(4, minmax(0, 1fr))' };
        base.style = makeStyle({ gap: 16, padT: 8, padB: 8 });
        base.w = 820; base.h = 180; break;
      case 'flex-bar':
        base.slots = [[]];
        base.props = { justify: 'flex-start', align: 'center', wrap: true };
        base.style = makeStyle({ gap: 12, padT: 8, padB: 8 });
        base.w = 520; base.h = 74; break;
      case 'split-hero':
        base.props = {
          eyebrow: 'ALL-IN-ONE STUDIO',
          title: 'Design visually. Ship clean HTML.',
          text: 'Combine copy, CTAs, and crisp media side-by-side in a balanced responsive block that collapses gracefully on phones.',
          btnText: 'Try It Now →', btnHref: '#',
          imgSrc: PLACEHOLDER_IMG, imgAlt: 'Showcase image',
          reverse: false
        };
        base.style = makeStyle({ bg: '#ffffff', color: '#0f172a', borderW: 1, borderColor: '#e2e8f0', radius: 18, padT: 28, padR: 28, padB: 28, padL: 28, shadow: 'soft' });
        base.w = 820; base.h = 300; break;
      case 'announcement':
        base.props = { text: 'New v4.0 release — 44 components & offline HTML File Editor included!', ctaText: 'Learn more →', ctaHref: '#' };
        base.style = makeStyle({ bg: '#1e293b', color: '#f8fafc', padT: 9, padR: 16, padB: 9, padL: 16, radius: 10, fontSize: 13 });
        base.w = 820; base.h = 40; break;
      case 'navbar':
        base.props = { brand: 'BrandKit', brandHref: '#', links: 'Features|#features\nPricing|#pricing\nFAQ|#faq', ctaText: 'Get Started', ctaHref: '#contact', sticky: false };
        base.style = makeStyle({ bg: '#ffffff', color: '#0f172a', padT: 14, padR: 24, padB: 14, padL: 24, radius: 12, borderW: 1, borderColor: '#e2e8f0' });
        base.w = 820; base.h = 68; break;
      case 'hero':
        base.props = {
          badge: '✨ Launch Edition',
          title: 'Build crisp websites directly in your browser.',
          subtitle: 'Assemble responsive sections visually, tune every color and spacing token, and export a clean standalone HTML file with zero dependencies.',
          btn1Text: 'Start Free', btn1Href: '#pricing',
          btn2Text: 'Learn More', btn2Href: '#features',
          align: 'center'
        };
        base.style = makeStyle({ bg: '#eef2ff', bg2: '#fdf2f8', color: '#0f172a', padT: 60, padR: 28, padB: 60, padL: 28, radius: 20, borderW: 1, borderColor: '#e0e7ff' });
        base.w = 820; base.h = 320; break;
      case 'logo-cloud':
        base.props = { title: 'TRUSTED BY TEAMS AT', items: 'Acme Labs\nFinEdge\nCloudNova\nPixelForge\nByteStack\nKoraPay' };
        base.style = makeStyle({ padT: 18, padR: 16, padB: 18, padL: 16 });
        base.w = 800; base.h = 90; break;
      case 'steps':
        base.props = { heading: 'How it works', items: '01|Pick a Template|Start blank or choose one of 12 complete responsive layouts.\n02|Customize Visually|Edit copy, colors, images, spacing, and reorder blocks live.\n03|Export Clean Code|Download standalone .html or a linked .zip site bundle.' };
        base.style = makeStyle({ padT: 18, padB: 18 });
        base.w = 820; base.h = 220; break;
      case 'timeline':
        base.props = { heading: 'Roadmap & Schedule', items: 'Q1 2026|Discovery & Tokens|Audited brand palette, WCAG contrast & modular type scale.\nQ2 2026|Component Library|Shipped 44 accessible HTML5 + pure-CSS components.\nQ3 2026|Visual File Editor|Upload, inspect DOM, swap images & edit CSS completely offline.' };
        base.style = makeStyle({ bg: '#ffffff', borderW: 1, borderColor: '#e2e8f0', radius: 16, padT: 24, padR: 24, padB: 24, padL: 24 });
        base.w = 680; base.h = 280; break;
      case 'newsletter':
        base.props = { title: 'Join 12,000+ builders', desc: 'One practical web-design tip every Tuesday. Zero spam.', placeholder: 'Enter your email…', btnText: 'Subscribe', action: '#' };
        base.style = makeStyle({ bg: '#0f172a', color: '#f8fafc', radius: 18, padT: 32, padR: 28, padB: 32, padL: 28 });
        base.w = 780; base.h = 160; break;
      case 'cta-banner':
        base.props = { title: 'Ready to publish your next page?', desc: 'Export production-ready HTML & CSS in under 10 seconds.', btnText: 'Export Free →', btnHref: '#export' };
        base.style = makeStyle({ bg: '#3554f5', bg2: '#7c3aed', color: '#ffffff', radius: 18, padT: 36, padR: 32, padB: 36, padL: 32 });
        base.w = 820; base.h = 155; break;
      case 'heading':
        base.props = { tag: 'h2', text: 'Section Heading' };
        base.style = makeStyle({ fontSize: 32, fontWeight: '800', lineHeight: '1.2', color: '#0f172a' });
        base.w = 420; base.h = 56; break;
      case 'paragraph':
        base.props = { text: 'Write clear, helpful copy explaining your product, service, or announcement. Edit directly from the inspector or double-click right on the canvas.' };
        base.style = makeStyle({ fontSize: 16, lineHeight: '1.65', color: '#334155' });
        base.w = 460; base.h = 92; break;
      case 'button':
        base.props = { text: 'Click Here →', href: '#', variant: 'primary', size: 'md', newTab: false };
        base.style = makeStyle({ bg: '#3554f5', color: '#ffffff', radius: 10, fontWeight: '700' });
        base.w = 180; base.h = 52; break;
      case 'badge':
        base.props = { text: 'NEW FEATURE', tone: 'primary' };
        base.style = makeStyle({ radius: 999, bg: '#e0e7ff', color: '#1e3a8a', fontSize: 12, fontWeight: '800' });
        base.w = 150; base.h = 36; break;
      case 'alert':
        base.props = { title: 'Heads up!', text: 'Your changes stay completely private and export as a clean self-contained HTML5 document.', tone: 'info' };
        base.style = makeStyle({ radius: 12, padT: 14, padR: 18, padB: 14, padL: 18 });
        base.w = 520; base.h = 88; break;
      case 'card':
        base.props = { showImage: true, imgSrc: PLACEHOLDER_IMG, imgAlt: 'Card preview image', eyebrow: 'FEATURE', title: 'Fast & Offline-Ready', text: 'Every layout exports as clean HTML and CSS with zero external scripts or CDNs required.', btnText: 'Explore →', btnHref: '#' };
        base.style = makeStyle({ bg: '#ffffff', color: '#0f172a', borderW: 1, borderColor: '#e2e8f0', radius: 16, shadow: 'soft' });
        base.w = 320; base.h = 350; break;
      case 'avatar-card':
        base.props = { avatar: AVATAR_SVG('AK', '#3554f5', '#06b6d4'), name: 'Aarav Kulkarni', role: 'Lead Designer · Bengaluru', bio: 'Building resilient, zero-dependency interfaces and offline creative tools.' };
        base.style = makeStyle({ bg: '#ffffff', color: '#0f172a', borderW: 1, borderColor: '#e2e8f0', radius: 16, padT: 20, padR: 20, padB: 20, padL: 20, shadow: 'soft' });
        base.w = 320; base.h = 150; break;
      case 'rating':
        base.props = { stars: 5, title: 'Cleanest export I have seen', text: 'Uploaded my old landing page, swapped the colors globally, and shipped the update in minutes.', author: 'Neha Verma', role: 'Founder, CraftGrid' };
        base.style = makeStyle({ bg: '#ffffff', borderW: 1, borderColor: '#e2e8f0', radius: 16, padT: 20, padR: 22, padB: 20, padL: 22, shadow: 'soft' });
        base.w = 360; base.h = 175; break;
      case 'image':
        base.props = { src: PLACEHOLDER_IMG, alt: 'Uploaded graphic', caption: '', fit: 'cover', ratio: '16/9' };
        base.style = makeStyle({ radius: 14 });
        base.w = 400; base.h = 240; break;
      case 'gallery':
        base.props = {
          cols: 3,
          items: `${PLACEHOLDER_IMG}|Minimal Workspace\n${PLACEHOLDER_IMG}|Design Tokens\n${PLACEHOLDER_IMG}|Mobile Preview`
        };
        base.style = makeStyle({ padT: 8, padB: 8 });
        base.w = 800; base.h = 230; break;
      case 'video-embed':
        base.props = { title: 'Product Walkthrough (2:15)', posterSrc: PLACEHOLDER_IMG, caption: 'Drop an .mp4/.webm URL or attach a link to launch your demo video.', playHref: '#' };
        base.style = makeStyle({ radius: 16 });
        base.w = 600; base.h = 330; break;
      case 'quote':
        base.props = { text: '“This builder turned a blank wireframe into a shipped landing page in under five minutes.”', author: 'Ananya Sharma', role: 'Product Designer, Bengaluru' };
        base.style = makeStyle({ bg: '#ffffff', color: '#0f172a', borderW: 1, borderColor: '#e2e8f0', padT: 22, padR: 24, padB: 22, padL: 24, radius: 14, shadow: 'soft' });
        base.w = 480; base.h = 150; break;
      case 'list':
        base.props = { style: 'check', items: 'Zero runtime external CDNs\nResponsive desktop, tablet & mobile CSS\nClean semantic HTML5 structure\nInstant single-file or ZIP export' };
        base.style = makeStyle({ fontSize: 15, lineHeight: '1.7', color: '#1e293b' });
        base.w = 400; base.h = 150; break;
      case 'stats':
        base.props = { items: '100%|Offline Privacy\n44|UI Components\n12|Starter Templates\n0 ms|Server Latency' };
        base.style = makeStyle({ bg: '#ffffff', borderW: 1, borderColor: '#e2e8f0', radius: 16, padT: 22, padR: 20, padB: 22, padL: 20 });
        base.w = 760; base.h = 112; break;
      case 'table':
        base.props = { headers: 'Plan, Users, Storage, Price', rows: 'Starter, 1, 5 GB, ₹0\nPro, 10, 100 GB, ₹999/mo\nTeam, Unlimited, 1 TB, ₹2,999/mo', striped: true };
        base.style = makeStyle({ bg: '#ffffff', borderW: 1, borderColor: '#e2e8f0', radius: 12 });
        base.w = 640; base.h = 190; break;
      case 'compare':
        base.props = { leftTitle: 'Included', leftItems: 'Zero external CDN calls\nStandalone HTML & ZIP export\nBuilt-in visual CSS editor\nWorks fully offline', rightTitle: 'Skipped (by design)', rightItems: 'No forced cloud lock-in\nNo tracking pixels\nNo bloated JS frameworks\nNo monthly subscription' };
        base.style = makeStyle({ padT: 10, padB: 10 });
        base.w = 720; base.h = 210; break;
      case 'tabs':
        base.props = { items: 'Overview|Switch tabs with pure CSS radio selectors — zero JavaScript needed in exported HTML.\nSpecs|100% responsive grid layout, semantic tags, WCAG-friendly contrast defaults.\nExport|Download single-file index.html or extract styles.css inside a ZIP archive.' };
        base.style = makeStyle({ bg: '#ffffff', borderW: 1, borderColor: '#e2e8f0', radius: 14, padT: 18, padR: 20, padB: 18, padL: 20 });
        base.w = 680; base.h = 170; break;
      case 'code-block':
        base.props = { filename: 'index.html', lang: 'HTML', code: '<!DOCTYPE html>\n<html lang="en">\n  <body>\n    <h1>Hello, offline web!</h1>\n  </body>\n</html>' };
        base.style = makeStyle({ bg: '#0f172a', color: '#e2e8f0', radius: 12, shadow: 'soft' });
        base.w = 560; base.h = 180; break;
      case 'breadcrumbs':
        base.props = { items: 'Home|#\nResources|#\nDesign Systems|#\nTokens' };
        base.style = makeStyle({ fontSize: 13 });
        base.w = 480; base.h = 34; break;
      case 'social-bar':
        base.props = { align: 'center', items: 'github|GitHub|#\nx|X|#\nlinkedin|LinkedIn|#\nyoutube|YouTube|#\nmail|Email|mailto:hello@example.com' };
        base.style = makeStyle({ padT: 8, padB: 8 });
        base.w = 420; base.h = 54; break;
      case 'marquee':
        base.props = { text: '✦ Zero Backend  ·  ✦ 100% Offline  ·  ✦ 44 Components  ·  ✦ Clean HTML5 Export  ·  ✦ Visual File Editor', speed: 24 };
        base.style = makeStyle({ bg: '#0f172a', color: '#facc15', padT: 11, padR: 0, padB: 11, padL: 0, radius: 10, fontWeight: '800', fontSize: 13 });
        base.w = 820; base.h = 44; break;
      case 'pricing':
        base.props = {
          heading: 'Simple, transparent pricing',
          plans: [
            { name: 'Starter', price: '₹0', period: '/month', desc: 'For personal projects', features: '1 website\nAll core blocks\nHTML export', btn: 'Start Free', href: '#', highlight: false },
            { name: 'Pro', price: '₹799', period: '/month', desc: 'For freelancers & makers', features: 'Unlimited pages\nZIP + CSS export\nCustom branding', btn: 'Choose Pro', href: '#', highlight: true },
            { name: 'Studio', price: '₹2,499', period: '/month', desc: 'For small agencies', features: 'Team templates\nPriority support\nWhite-label output', btn: 'Contact Sales', href: '#', highlight: false }
          ]
        };
        base.style = makeStyle({ padT: 24, padB: 24 });
        base.w = 820; base.h = 370; break;
      case 'faq':
        base.props = {
          heading: 'Frequently Asked Questions',
          items: 'Does the exported HTML need JavaScript?|No. Accordions use native HTML <details> and tabs use pure CSS selectors.\nCan I edit an existing HTML file?|Yes. Open HTML File Editor Studio to upload any .html file, edit text/CSS/images, and export.\nAre uploaded images included?|Yes. Local images are embedded as inline Data URIs so the file stays self-contained.'
        };
        base.style = makeStyle({ padT: 12, padB: 12 });
        base.w = 720; base.h = 260; break;
      case 'progress':
        base.props = { label: 'Launch Readiness', value: 78, showPct: true, barColor: '#3554f5' };
        base.style = makeStyle({ padT: 8, padB: 8 });
        base.w = 380; base.h = 62; break;
      case 'form':
        base.props = { title: 'Get in touch', desc: 'Drop us a message and we will respond within one business day.', action: '#', method: 'POST', showName: true, showEmail: true, showPhone: false, showMessage: true, submitText: 'Send Message' };
        base.style = makeStyle({ bg: '#ffffff', color: '#0f172a', borderW: 1, borderColor: '#e2e8f0', radius: 16, shadow: 'soft', padT: 24, padR: 24, padB: 24, padL: 24 });
        base.w = 480; base.h = 350; break;
      case 'input':
        base.props = { label: 'Email Address', placeholder: 'you@company.com', inputType: 'email', required: true };
        base.style = makeStyle({ padT: 4, padB: 4 });
        base.w = 320; base.h = 74; break;
      case 'divider':
        base.props = { lineStyle: 'solid', color: '#cbd5e1', thickness: 1 };
        base.style = makeStyle({ marT: 12, marB: 12 });
        base.w = 600; base.h = 24; break;
      case 'spacer':
        base.props = { height: 40 };
        base.w = 240; base.h = 40; break;
      case 'footer':
        base.props = { brand: 'BrandKit', copy: '© 2026 BrandKit. Built offline with HTML Page Builder.', links: 'Privacy|#privacy\nTerms|#terms\nSupport|#contact' };
        base.style = makeStyle({ bg: '#0f172a', color: '#e2e8f0', padT: 28, padR: 24, padB: 28, padL: 24, radius: 14 });
        base.w = 820; base.h = 100; break;
      case 'custom':
        base.props = { html: '<div style="padding:18px;border:2px dashed #6366f1;border-radius:12px;text-align:center">\n  <strong>Custom HTML / SVG Block</strong>\n  <p style="margin:6px 0 0;opacity:.75">Edit this markup in the Props panel.</p>\n</div>' };
        base.w = 420; base.h = 110; break;
    }
    if (overrides.props) Object.assign(base.props, overrides.props);
    if (overrides.style) Object.assign(base.style, overrides.style);
    if (overrides.slots) base.slots = overrides.slots;
    if (overrides.label) base.label = overrides.label;
    ['x', 'y', 'w', 'h', 'z'].forEach((k) => { if (typeof overrides[k] === 'number') base[k] = overrides[k]; });
    return base;
  }

  function makeTemplate(key) {
    if (key === 'blank') return { layout: 'flow', freeHeight: 680, page: { title: 'Untitled Page', bg: '#f8fafc', text: '#0f172a', primary: '#3554f5' }, nodes: [] };
    if (key === 'waitlist') {
      return {
        layout: 'flow', freeHeight: 720,
        page: { title: 'LaunchPad — Join the Waitlist', bg: '#090d16', text: '#e2e8f0', primary: '#06b6d4' },
        nodes: [
          createNode('announcement', { style: makeStyle({ bg: '#0e7490', color: '#fff', padT: 9, padR: 16, padB: 9, padL: 16, radius: 10, fontSize: 13 }) }),
          createNode('navbar', { props: { brand: 'LaunchPad', links: 'Preview|#preview\nHow it works|#steps\nFAQ|#faq', ctaText: 'Join Early', ctaHref: '#waitlist' }, style: makeStyle({ bg: '#111827', color: '#f8fafc', padT: 14, padR: 24, padB: 14, padL: 24, radius: 12, borderW: 1, borderColor: '#1f2937' }) }),
          createNode('split-hero', { style: makeStyle({ bg: '#111827', color: '#f8fafc', borderW: 1, borderColor: '#1f2937', radius: 18, padT: 30, padR: 28, padB: 30, padL: 28 }) }),
          createNode('logo-cloud'),
          createNode('steps'),
          createNode('marquee', { style: makeStyle({ bg: '#0f172a', color: '#22d3ee', padT: 11, padR: 0, padB: 11, padL: 0, radius: 10, fontWeight: '800', fontSize: 13, borderW: 1, borderColor: '#1e293b' }) }),
          createNode('newsletter', { props: { title: 'Get Day-1 Early Access', desc: 'Reserve your handle before public launch.' }, style: makeStyle({ bg: '#0e7490', bg2: '#312e81', color: '#fff', radius: 18, padT: 32, padR: 28, padB: 32, padL: 28 }) }),
          createNode('faq'),
          createNode('footer', { props: { brand: 'LaunchPad', copy: '© 2026 LaunchPad Inc.', links: 'Privacy|#\nX/Twitter|#' } })
        ]
      };
    }
    if (key === 'pricing-page') {
      const revs = createNode('columns-2', { style: makeStyle({ gap: 18 }) });
      revs.slots = [
        [createNode('rating')],
        [createNode('rating', { props: { stars: 5, title: 'Zero vendor lock-in', text: 'We exported standalone HTML and deployed directly on our internal server.', author: 'Rohan Deshmukh', role: 'VP Eng, DataPulse' } })]
      ];
      return {
        layout: 'flow', freeHeight: 720,
        page: { title: 'Pricing — Simple Plans', bg: '#f8fafc', text: '#0f172a', primary: '#3554f5' },
        nodes: [
          createNode('navbar', { props: { brand: 'PulseUI', links: 'Plans|#pricing\nCompare|#compare\nFAQ|#faq', ctaText: 'Start Free', ctaHref: '#pricing' } }),
          createNode('heading', { props: { tag: 'h1', text: 'Fair pricing for solo makers and teams' }, style: makeStyle({ textAlign: 'center', fontSize: 38, fontWeight: '800', marT: 14 }) }),
          createNode('paragraph', { props: { text: 'Start free forever. Upgrade only when your team needs collaboration and white-label bundles.' }, style: makeStyle({ textAlign: 'center', color: '#475569' }) }),
          createNode('pricing', { props: { heading: '' } }),
          createNode('compare'),
          revs,
          createNode('cta-banner'),
          createNode('footer', { props: { brand: 'PulseUI', copy: '© 2026 PulseUI', links: 'Terms|#\nPrivacy|#\nSupport|#' } })
        ]
      };
    }
    if (key === 'blog') {
      return {
        layout: 'flow', freeHeight: 720,
        page: { title: 'Building Zero-CDN Web Apps — Editorial', bg: '#faf6ef', text: '#1d1c1a', primary: '#d97706', maxWidth: 960 },
        nodes: [
          createNode('navbar', { props: { brand: 'The Craft Journal', links: 'Essays|#\nGuides|#\nSubscribe|#' }, style: makeStyle({ bg: '#fff', color: '#1d1c1a', padT: 14, padR: 22, padB: 14, padL: 22, radius: 12, borderW: 1, borderColor: '#e7e0d4' }) }),
          createNode('breadcrumbs', { props: { items: 'Home|#\nEssays|#\nOffline-First Web' } }),
          createNode('badge', { props: { text: 'ENGINEERING ESSAY', tone: 'warning' }, style: makeStyle({ bg: '#fef3c7', color: '#78350f', radius: 999, fontSize: 11, fontWeight: '800' }) }),
          createNode('heading', { props: { tag: 'h1', text: 'Why Self-Contained HTML Still Wins in 2026' }, style: makeStyle({ fontSize: 40, fontWeight: '800', lineHeight: '1.15' }) }),
          createNode('avatar-card', { props: { avatar: AVATAR_SVG('PM', '#d97706', '#dc2626'), name: 'Priya Menon', role: 'Staff Engineer · 6 min read', bio: 'Writes about browser architecture, performance & calm software.' } }),
          createNode('image', { props: { caption: 'A single portable HTML file works offline for decades.', ratio: '16/9' } }),
          createNode('paragraph', { props: { text: 'Modern web pages routinely pull megabytes of third-party scripts before displaying a single heading. Packaging clean semantic HTML with scoped CSS gives readers instant load times and complete privacy.' } }),
          createNode('code-block', { props: { filename: 'minimal.html', lang: 'HTML', code: '<!DOCTYPE html>\n<html lang="en">\n  <head><meta charset="utf-8"><title>Fast Page</title></head>\n  <body><main><h1>Instant Load</h1></main></body>\n</html>' } }),
          createNode('quote'),
          createNode('alert', { props: { title: 'Key Takeaway', text: 'Every exported file from this builder includes embedded CSS & inline image URIs — no external CDN requests.', tone: 'warning' } }),
          createNode('social-bar'),
          createNode('footer', { props: { brand: 'The Craft Journal', copy: '© 2026 The Craft Journal · Published offline', links: 'RSS|#\nArchive|#' }, style: makeStyle({ bg: '#1d1c1a', color: '#faf6ef', padT: 24, padR: 24, padB: 24, padL: 24, radius: 14 }) })
        ]
      };
    }
    if (key === 'restaurant') {
      return {
        layout: 'flow', freeHeight: 720,
        page: { title: 'Masala & Roast — Artisan Café', bg: '#fffbeb', text: '#292524', primary: '#b45309' },
        nodes: [
          createNode('navbar', { props: { brand: '☕ Masala & Roast', links: 'Menu|#menu\nGallery|#gallery\nReserve|#book', ctaText: 'Book Table', ctaHref: '#book' }, style: makeStyle({ bg: '#ffffff', color: '#292524', padT: 14, padR: 24, padB: 14, padL: 24, radius: 12, borderW: 1, borderColor: '#fde68a' }) }),
          createNode('hero', { props: { badge: 'OPEN DAILY · 8 AM – 11 PM', title: 'Fresh South Indian Filter Coffee & Wood-Fired Bites', subtitle: 'Crafted from single-estate Chikmagalur beans and seasonal local produce in Indiranagar, Bengaluru.', btn1Text: 'View Menu', btn1Href: '#menu', btn2Text: 'Reserve Table', btn2Href: '#book' }, style: makeStyle({ bg: '#fef3c7', bg2: '#ffedd5', color: '#292524', padT: 52, padR: 28, padB: 52, padL: 28, radius: 20, borderW: 1, borderColor: '#fde68a' }) }),
          createNode('alert', { props: { title: 'Weekend Special', text: 'Complimentary Cardamom Bun with every Filter Kaapi Tasting Flight before 11 AM!', tone: 'warning' } }),
          createNode('heading', { props: { tag: 'h2', text: 'House Favorites' }, style: makeStyle({ fontSize: 30, fontWeight: '800', textAlign: 'center' }) }),
          createNode('gallery', { props: { cols: 3, items: `${PLACEHOLDER_IMG}|Estate Filter Kaapi\n${PLACEHOLDER_IMG}|Ghee Roast Tartine\n${PLACEHOLDER_IMG}|Saffron Tiramisu` } }),
          createNode('table', { props: { headers: 'Item, Category, Notes, Price', rows: 'Classic Filter Kaapi, Coffee, Double decoction, ₹160\nMasala Cold Brew, Coffee, Orange peel & jaggery, ₹220\nAvocado Podi Toast, Bites, Sourdough + curry leaf, ₹340\nPaneer Tikka Flatbread, Mains, Wood-fired crust, ₹420', striped: true } }),
          createNode('form', { props: { title: 'Reserve a Table', desc: '100 Feet Road, Indiranagar · +91 98000 12345', showPhone: true, submitText: 'Request Reservation' } }),
          createNode('footer', { props: { brand: 'Masala & Roast', copy: '© 2026 Masala & Roast Café · Bengaluru', links: 'Instagram|#\nDirections|#' }, style: makeStyle({ bg: '#292524', color: '#fef3c7', padT: 24, padR: 24, padB: 24, padL: 24, radius: 14 }) })
        ]
      };
    }
    if (key === 'conference') {
      const speakers = createNode('columns-3', { style: makeStyle({ gap: 18 }) });
      speakers.slots = [
        [createNode('avatar-card', { props: { avatar: AVATAR_SVG('AK', '#3554f5', '#6366f1'), name: 'Aarav Kulkarni', role: 'Keynote · Design Systems', bio: 'Building accessible multi-brand token architectures.' } })],
        [createNode('avatar-card', { props: { avatar: AVATAR_SVG('SD', '#059669', '#06b6d4'), name: 'Sneha Das', role: 'Talk · Local-First Apps', bio: 'Shipping zero-server offline tools in pure JS.' } })],
        [createNode('avatar-card', { props: { avatar: AVATAR_SVG('VR', '#ec4899', '#f59e0b'), name: 'Vikram Rao', role: 'Workshop · CSS Craft', bio: 'Modern grids, fluid type & motion without bloat.' } })]
      ];
      return {
        layout: 'flow', freeHeight: 720,
        page: { title: 'WebCraft Conf 2027 — Bengaluru', bg: '#f8fafc', text: '#0f172a', primary: '#7c3aed' },
        nodes: [
          createNode('announcement', { props: { text: 'Early-bird tickets close Feb 10 — Save 30% today!', ctaText: 'Get Pass →', ctaHref: '#tickets' } }),
          createNode('navbar', { props: { brand: 'WebCraft 2027', links: 'Schedule|#schedule\nSpeakers|#speakers\nTickets|#tickets', ctaText: 'Register', ctaHref: '#tickets' } }),
          createNode('hero', { props: { badge: 'MAR 18–19, 2027 · BENGALURU', title: 'The Offline & Craft Web Conference', subtitle: 'Two inspiring days of hands-on labs, CSS architecture, local-first software & indie makers.', btn1Text: 'Grab Early Pass', btn1Href: '#tickets', btn2Text: 'View Schedule', btn2Href: '#schedule' }, style: makeStyle({ bg: '#ede9fe', bg2: '#fce7f3', color: '#1e1b4b', padT: 58, padR: 28, padB: 58, padL: 28, radius: 20 }) }),
          createNode('stats', { props: { items: '2 Days|Workshops\n24|Speakers\n800+|Attendees\n100%|No-Fluff Talks' } }),
          createNode('heading', { props: { tag: 'h2', text: 'Featured Speakers' }, style: makeStyle({ fontSize: 30, fontWeight: '800', textAlign: 'center' }) }),
          speakers,
          createNode('timeline', { props: { heading: 'Day 1 Schedule', items: '09:30 AM|Opening Keynote|The return of fast, independent, local-first HTML.\n11:30 AM|CSS Grid Lab|Hands-on layouts with zero frameworks.\n02:30 PM|Security & Privacy|Sandboxed previews & safe client-side processing.' } }),
          createNode('pricing', { props: { heading: 'Passes & Tickets' } }),
          createNode('footer', { props: { brand: 'WebCraft Conf', copy: '© 2027 WebCraft · Bengaluru', links: 'Code of Conduct|#\nVenue|#' } })
        ]
      };
    }
    if (key === 'linkbio') {
      return {
        layout: 'flow', freeHeight: 680,
        page: { title: '@devananya — Links', bg: '#fef7ff', text: '#1e1b4b', primary: '#ec4899', maxWidth: 960 },
        nodes: [
          createNode('container', {
            style: makeStyle({ bg: '#ffffff', borderW: 1, borderColor: '#f5d0fe', radius: 24, padT: 32, padR: 24, padB: 32, padL: 24, shadow: 'md', maxWidth: '460px', gap: 12 }),
            slots: [[
              createNode('avatar-card', { props: { avatar: AVATAR_SVG('DA', '#ec4899', '#8b5cf6'), name: 'Ananya Dev', role: 'UI Engineer & Creator', bio: 'Weekly templates, CSS tricks & offline web tools ✨' }, style: makeStyle({ borderW: 0, padT: 4, padR: 4, padB: 4, padL: 4 }) }),
              createNode('social-bar'),
              createNode('button', { props: { text: '🌐 Portfolio Website', href: '#', variant: 'primary' }, style: makeStyle({ bg: '#ec4899', color: '#fff', radius: 12, width: '100%' }) }),
              createNode('button', { props: { text: '📦 Download Free UI Kit', href: '#', variant: 'dark' }, style: makeStyle({ bg: '#1e1b4b', color: '#fff', radius: 12, width: '100%' }) }),
              createNode('button', { props: { text: '🎥 Latest YouTube Tutorial', href: '#', variant: 'outline' }, style: makeStyle({ bg: '#fdf2f8', color: '#9d174d', radius: 12, borderW: 1, borderColor: '#fbcfe8', width: '100%' }) }),
              createNode('button', { props: { text: '☕ Book a 1:1 Review', href: '#', variant: 'outline' }, style: makeStyle({ bg: '#ffffff', color: '#1e1b4b', radius: 12, borderW: 1, borderColor: '#e2e8f0', width: '100%' }) }),
              createNode('newsletter', { props: { title: 'Join the newsletter', desc: '1 design link every Sunday.', placeholder: 'you@mail.com', btnText: 'Join' }, style: makeStyle({ bg: '#fdf4ff', color: '#1e1b4b', borderW: 1, borderColor: '#f5d0fe', radius: 14, padT: 18, padR: 16, padB: 18, padL: 16 }) })
            ]]
          })
        ]
      };
    }
    if (key === 'dashboard') {
      const cols = createNode('columns-2', { style: makeStyle({ gap: 18 }) });
      cols.slots = [
        [createNode('container', { style: makeStyle({ bg: '#fff', borderW: 1, borderColor: '#e2e8f0', radius: 16, padT: 18, padR: 18, padB: 18, padL: 18, gap: 10 }), slots: [[createNode('heading', { props: { tag: 'h3', text: 'Sprint Progress' }, style: makeStyle({ fontSize: 18, fontWeight: '800' }) }), createNode('progress', { props: { label: 'UI Components', value: 92, barColor: '#059669' } }), createNode('progress', { props: { label: 'HTML Editor QA', value: 78, barColor: '#3554f5' } }), createNode('progress', { props: { label: 'Docs & Templates', value: 64, barColor: '#d97706' } })]] })],
        [createNode('tabs')]
      ];
      return {
        layout: 'flow', freeHeight: 720,
        page: { title: 'Acme Admin — Overview', bg: '#f1f5f9', text: '#0f172a', primary: '#3554f5', maxWidth: 1280 },
        nodes: [
          createNode('navbar', { props: { brand: '▣ Acme Analytics', links: 'Overview|#\nReports|#\nSettings|#', ctaText: 'Export CSV', ctaHref: '#' } }),
          createNode('stats', { props: { items: '₹4.8L|Monthly Revenue\n1,420|Active Users\n98.4%|Uptime SLA\n42|Open Tasks' } }),
          cols,
          createNode('table', { props: { headers: 'Project, Owner, Status, Progress', rows: 'HTML Builder Pro, Ananya, Active, 100%\nHTML File Editor, Rohan, Review, 88%\nInvoice GST Pack, Neha, Shipped, 100%\nAudio DAW Studio, Vikram, Shipped, 100%', striped: true } }),
          createNode('timeline', { props: { heading: 'Recent Activity', items: '10:15 AM|Ananya deployed v4.0|Added 44 components and 12 templates.\n09:40 AM|Rohan updated CSS tokens|Verified AA/AAA contrast across 8 themes.' } })
        ]
      };
    }
    if (key === 'saas') {
      const col3 = createNode('columns-3', { style: makeStyle({ gap: 20 }) });
      col3.slots = [
        [createNode('card', { props: { showImage: false, eyebrow: '01 · VISUAL', title: 'Drag & Drop Canvas', text: 'Arrange 44 components in responsive flow or drag freely on an X/Y canvas.', btnText: '', btnHref: '' } })],
        [createNode('card', { props: { showImage: false, eyebrow: '02 · PRIVATE', title: '100% Offline Build', text: 'Zero uploads, zero external fonts or trackers. Everything runs inside this browser tab.', btnText: '', btnHref: '' } })],
        [createNode('card', { props: { showImage: false, eyebrow: '03 · CLEAN CODE', title: 'Edit & Export HTML', text: 'Upload existing .html files to tweak text/CSS or export standalone .html / .zip bundles.', btnText: '', btnHref: '' } })]
      ];
      return {
        layout: 'flow', freeHeight: 720,
        page: { title: 'NovaFlow — Ship Faster', bg: '#f8fafc', text: '#0f172a', primary: '#3554f5' },
        nodes: [
          createNode('navbar', { props: { brand: 'NovaFlow', links: 'Features|#features\nPricing|#pricing\nFAQ|#faq', ctaText: 'Try Free', ctaHref: '#pricing' } }),
          createNode('hero'),
          createNode('stats'),
          createNode('heading', { props: { tag: 'h2', text: 'Everything you need to launch' }, style: makeStyle({ textAlign: 'center', fontSize: 30, fontWeight: '800', marT: 12 }) }),
          col3,
          createNode('pricing'),
          createNode('faq'),
          createNode('footer', { props: { brand: 'NovaFlow', copy: '© 2026 NovaFlow. All rights reserved.', links: 'Privacy|#\nTerms|#\nContact|#' } })
        ]
      };
    }
    if (key === 'portfolio') {
      const about = createNode('columns-2', { style: makeStyle({ gap: 22 }) });
      about.slots = [
        [createNode('image', { props: { caption: 'Studio workspace', ratio: '4/3' } })],
        [createNode('badge', { props: { text: 'AVAILABLE FOR FREELANCE' } }), createNode('heading', { props: { tag: 'h1', text: 'Hi, I am Aarav Mehta.' }, style: makeStyle({ fontSize: 38, fontWeight: '800', marT: 8 }) }), createNode('paragraph', { props: { text: 'Frontend engineer and product designer crafting fast, accessible web experiences from Hyderabad.' } }), createNode('list', { props: { style: 'check', items: 'Design Systems & UI Architecture\nHTML5, CSS3 & Vanilla JavaScript\nPerformance Audits & Offline Web Apps' } }), createNode('button', { props: { text: 'Hire Me →', href: '#contact' } })]
      ];
      return {
        layout: 'flow', freeHeight: 700,
        page: { title: 'Aarav Mehta — Portfolio', bg: '#faf6ef', text: '#1d1c1a', primary: '#d97706' },
        nodes: [
          createNode('navbar', { props: { brand: 'Aarav.dev', links: 'About|#about\nWork|#work\nContact|#contact', ctaText: 'Email Me', ctaHref: '#contact' }, style: makeStyle({ bg: '#ffffff', color: '#1d1c1a', padT: 14, padR: 24, padB: 14, padL: 24, radius: 12, borderW: 1, borderColor: '#e7e0d4' }) }),
          about,
          createNode('rating'),
          createNode('form', { props: { title: 'Start a conversation', desc: 'Tell me about your project timeline and goals.' } }),
          createNode('footer', { props: { brand: 'Aarav Mehta', copy: '© 2026 Aarav Mehta — Hyderabad, India', links: 'GitHub|#\nLinkedIn|#' }, style: makeStyle({ bg: '#1d1c1a', color: '#faf6ef', padT: 26, padR: 24, padB: 26, padL: 24, radius: 14 }) })
        ]
      };
    }
    if (key === 'contact') {
      const cols = createNode('columns-2', { style: makeStyle({ gap: 24 }) });
      cols.slots = [
        [createNode('badge', { props: { text: 'CONTACT US' } }), createNode('heading', { props: { tag: 'h1', text: 'Let’s talk about your project' }, style: makeStyle({ fontSize: 34, fontWeight: '800', marT: 8 }) }), createNode('paragraph', { props: { text: 'Reach our support team Monday through Saturday, 9:30 AM – 6:30 PM IST.' } }), createNode('alert', { props: { title: 'Direct Email', text: 'hello@example.com · +91 90000 00000', tone: 'success' } }), createNode('table', { props: { headers: 'Office, Hours, City', rows: 'HQ, 9:30–18:30, Bengaluru\nStudio, 10:00–19:00, Mumbai', striped: true } })],
        [createNode('form', { props: { showPhone: true } })]
      ];
      return {
        layout: 'flow', freeHeight: 680,
        page: { title: 'Contact Us', bg: '#f8fafc', text: '#0f172a', primary: '#059669' },
        nodes: [
          createNode('navbar', { props: { brand: 'Acme Co', links: 'Home|#\nAbout|#\nContact|#', ctaText: 'Call Us', ctaHref: 'tel:+919000000000' } }),
          cols,
          createNode('footer', { props: { brand: 'Acme Co', copy: '© 2026 Acme Co. All rights reserved.', links: 'Privacy|#\nSupport|#' } })
        ]
      };
    }
    return {
      layout: 'free', freeHeight: 560,
      page: { title: 'Event Poster — Free Canvas', bg: '#0b1120', text: '#f1f5f9', primary: '#6366f1' },
      nodes: [
        createNode('badge', { props: { text: 'LIVE WEBINAR · JAN 15' }, style: makeStyle({ bg: '#4f46e5', color: '#ffffff', radius: 999, fontSize: 12, fontWeight: '800' }), x: 56, y: 48, w: 205, h: 36, z: 2 }),
        createNode('heading', { props: { tag: 'h1', text: 'Design Systems\nWorkshop 2027' }, style: makeStyle({ fontSize: 40, fontWeight: '800', lineHeight: '1.12', color: '#f8fafc' }), x: 56, y: 100, w: 410, h: 104, z: 2 }),
        createNode('paragraph', { props: { text: 'Learn how to build accessible tokens, responsive grids, and offline-first web tools in one practical session.' }, style: makeStyle({ fontSize: 16, lineHeight: '1.6', color: '#cbd5e1' }), x: 56, y: 224, w: 396, h: 96, z: 2 }),
        createNode('button', { props: { text: 'Reserve Seat →', href: '#register', size: 'lg' }, style: makeStyle({ bg: '#facc15', color: '#111827', radius: 12, fontWeight: '800' }), x: 56, y: 356, w: 196, h: 56, z: 3 }),
        createNode('image', { props: { caption: '', ratio: '4/3' }, style: makeStyle({ radius: 20, shadow: 'lg', borderW: 2, borderColor: '#334155' }), x: 486, y: 78, w: 350, h: 280, z: 1 }),
        createNode('stats', { props: { items: '2 hrs|Hands-on Lab\n500+|Designers\nFree|Certificate' }, style: makeStyle({ bg: '#1e293b', color: '#f8fafc', borderW: 1, borderColor: '#334155', radius: 16, padT: 16, padR: 16, padB: 16, padL: 16 }), x: 56, y: 440, w: 780, h: 92, z: 2 })
      ]
    };
  }

  function findNode(list, id, parent = null, slotIdx = -1) {
    for (let i = 0; i < list.length; i++) {
      const n = list[i];
      if (n.id === id) return { node: n, list, idx: i, parent, slotIdx };
      if (n.slots) {
        for (let s = 0; s < n.slots.length; s++) {
          const hit = findNode(n.slots[s], id, n, s);
          if (hit) return hit;
        }
      }
    }
    return null;
  }
  const containsId = (node, id) => node.id === id || (!!node.slots && node.slots.some((arr) => arr.some((c) => containsId(c, id))));
  const flattenNodes = (list, depth = 0, out = []) => { list.forEach((n) => { out.push({ node: n, depth }); if (n.slots) n.slots.forEach((a) => flattenNodes(a, depth + 1, out)); }); return out; };
  const reIdTree = (node) => { const c = clone(node); const fix = (x) => { x.id = uid(); if (x.slots) x.slots.forEach((a) => a.forEach(fix)); }; fix(c); return c; };

  function buildStyleDecls(node, isFreeTop = false) {
    const st = node.style || {}, d = [];
    if (st.bg && st.bg2) d.push(`background: linear-gradient(135deg, ${safeCssVal(st.bg)}, ${safeCssVal(st.bg2)})`);
    else if (st.bg) d.push(`background-color: ${safeCssVal(st.bg)}`);
    if (st.color) d.push(`color: ${safeCssVal(st.color)}`);
    if (st.fontFamily) d.push(`font-family: ${safeCssVal(st.fontFamily)}`);
    if (st.fontSize !== '' && st.fontSize != null) d.push(`font-size: ${Number(st.fontSize)}px`);
    if (st.fontWeight) d.push(`font-weight: ${safeCssVal(st.fontWeight)}`);
    if (st.lineHeight) d.push(`line-height: ${safeCssVal(st.lineHeight)}`);
    if (st.letterSpacing !== '' && st.letterSpacing != null && Number(st.letterSpacing) !== 0) d.push(`letter-spacing: ${Number(st.letterSpacing)}px`);
    if (st.textAlign) d.push(`text-align: ${safeCssVal(st.textAlign)}`);
    if (st.padT !== '' || st.padR !== '' || st.padB !== '' || st.padL !== '') d.push(`padding: ${Number(st.padT || 0)}px ${Number(st.padR || 0)}px ${Number(st.padB || 0)}px ${Number(st.padL || 0)}px`);
    if (!isFreeTop && (st.marT !== '' || st.marB !== '')) d.push(`margin: ${Number(st.marT || 0)}px 0 ${Number(st.marB || 0)}px 0`);
    if (st.borderW !== '' && Number(st.borderW) > 0) d.push(`border: ${Number(st.borderW)}px ${safeCssVal(st.borderStyle || 'solid')} ${safeCssVal(st.borderColor || '#cbd5e1')}`);
    if (st.radius !== '' && st.radius != null) d.push(`border-radius: ${Number(st.radius)}px`);
    if (st.shadow && st.shadow !== 'none' && SHADOWS[st.shadow]) d.push(`box-shadow: ${SHADOWS[st.shadow]}`);
    if (st.opacity != null && Number(st.opacity) < 100) d.push(`opacity: ${(Math.max(0, Math.min(100, Number(st.opacity))) / 100).toFixed(2)}`);
    if (!isFreeTop && st.width) d.push(`width: ${safeCssVal(st.width)}`);
    if (!isFreeTop && st.maxWidth) d.push(`max-width: ${safeCssVal(st.maxWidth)}`);
    if (!isFreeTop && st.minHeight !== '' && st.minHeight != null) d.push(`min-height: ${Number(st.minHeight)}px`);
    if (st.gap !== '' && st.gap != null && /^container|columns-|flex-bar$/.test(node.type)) d.push(`gap: ${Number(st.gap)}px`);
    if (node.type === 'button' || node.type === 'badge') {
      d.push('display: inline-flex', 'align-items: center', 'justify-content: center');
      if (!isFreeTop && !st.width) d.push('align-self: flex-start');
    }
    if (isFreeTop) d.push('position: absolute', `left: ${Math.round(node.x)}px`, `top: ${Math.round(node.y)}px`, `width: ${Math.round(node.w)}px`, `min-height: ${Math.round(node.h)}px`, `z-index: ${Number(node.z || 1)}`);
    if (st.customCss) safeCustomCss(st.customCss).split(';').map((x) => x.trim()).filter((x) => x.includes(':')).forEach((pair) => d.push(pair));
    return d;
  }

  function renderNodeInnerHtml(n, ctxOpts = {}) {
    const p = n.props || {}, forCanvas = !!ctxOpts.forCanvas, renderChildList = ctxOpts.renderChildList || (() => '');
    const splitLines = (v) => String(v || '').split('\n').map((x) => x.trim()).filter(Boolean);
    switch (n.type) {
      case 'container': {
        const tag = ['section', 'div', 'article', 'main', 'aside'].includes(p.tag) ? p.tag : 'section';
        return `<${tag} class="hb-container${p.centerContent ? ' hb-center' : ''}">${renderChildList(n, 0)}</${tag}>`;
      }
      case 'columns-2': case 'columns-3': case 'columns-4': {
        const cols = n.type === 'columns-4' ? 4 : n.type === 'columns-3' ? 3 : 2;
        return `<div class="hb-cols hb-cols-${cols}"${p.ratio ? ` style="grid-template-columns:${safeCssVal(p.ratio)}"` : ''}>${n.slots.map((_, s) => `<div class="hb-col">${renderChildList(n, s)}</div>`).join('')}</div>`;
      }
      case 'flex-bar':
        return `<div class="hb-flex" style="justify-content:${safeCssVal(p.justify || 'flex-start')};align-items:${safeCssVal(p.align || 'center')};flex-wrap:${p.wrap === false ? 'nowrap' : 'wrap'}">${renderChildList(n, 0)}</div>`;
      case 'split-hero': {
        const copy = `<div class="hb-split-copy">${p.eyebrow ? `<div class="hb-eyebrow">${esc(p.eyebrow)}</div>` : ''}<h2>${esc(p.title)}</h2><p>${esc(p.text)}</p>${p.btnText ? `<a class="hb-btn hb-btn-primary" href="${esc(safeUrl(p.btnHref))}">${esc(p.btnText)}</a>` : ''}</div>`;
        const img = `<div class="hb-split-media"><img src="${esc(safeUrl(p.imgSrc || PLACEHOLDER_IMG))}" alt="${esc(p.imgAlt || '')}"></div>`;
        return `<div class="hb-split${p.reverse ? ' hb-split-rev' : ''}">${p.reverse ? img + copy : copy + img}</div>`;
      }
      case 'announcement':
        return `<div class="hb-announce"><span>${esc(p.text)}</span>${p.ctaText ? `<a href="${esc(safeUrl(p.ctaHref))}">${esc(p.ctaText)}</a>` : ''}</div>`;
      case 'navbar': {
        const links = splitLines(p.links).map((l) => { const [t, h] = l.split('|'); return `<a href="${esc(safeUrl(h))}">${esc((t || 'Link').trim())}</a>`; }).join('');
        const cta = p.ctaText ? `<a class="hb-btn hb-btn-sm hb-btn-primary" href="${esc(safeUrl(p.ctaHref))}">${esc(p.ctaText)}</a>` : '';
        return `<nav class="hb-nav${p.sticky ? ' hb-nav-sticky' : ''}"><a class="hb-brand" href="${esc(safeUrl(p.brandHref))}">${esc(p.brand || 'Brand')}</a><div class="hb-nav-links">${links}${cta}</div></nav>`;
      }
      case 'hero': {
        const al = ['left', 'center', 'right'].includes(p.align) ? p.align : 'center';
        const b1 = p.btn1Text ? `<a class="hb-btn hb-btn-primary hb-btn-lg" href="${esc(safeUrl(p.btn1Href))}">${esc(p.btn1Text)}</a>` : '';
        const b2 = p.btn2Text ? `<a class="hb-btn hb-btn-outline hb-btn-lg" href="${esc(safeUrl(p.btn2Href))}">${esc(p.btn2Text)}</a>` : '';
        return `<div class="hb-hero" style="text-align:${al}">${p.badge ? `<span class="hb-badge">${esc(p.badge)}</span>` : ''}<h1>${esc(p.title)}</h1><p>${esc(p.subtitle)}</p>${(b1 || b2) ? `<div class="hb-hero-actions" style="justify-content:${al === 'center' ? 'center' : al === 'right' ? 'flex-end' : 'flex-start'}">${b1}${b2}</div>` : ''}</div>`;
      }
      case 'logo-cloud':
        return `<div class="hb-logos">${p.title ? `<div class="hb-logos-title">${esc(p.title)}</div>` : ''}<div class="hb-logos-row">${splitLines(p.items).map((x) => `<span>${esc(x)}</span>`).join('')}</div></div>`;
      case 'steps':
        return `<section class="hb-steps">${p.heading ? `<h2>${esc(p.heading)}</h2>` : ''}<div class="hb-steps-grid">${splitLines(p.items).map((l) => { const [num, t, d] = l.split('|'); return `<div class="hb-step"><div class="hb-step-num">${esc((num || '•').trim())}</div><h3>${esc((t || '').trim())}</h3><p>${esc((d || '').trim())}</p></div>`; }).join('')}</div></section>`;
      case 'timeline':
        return `<section class="hb-timeline">${p.heading ? `<h3>${esc(p.heading)}</h3>` : ''}<div class="hb-tl-list">${splitLines(p.items).map((l) => { const [when, t, d] = l.split('|'); return `<div class="hb-tl-item"><span class="hb-tl-dot"></span><div><div class="hb-tl-when">${esc((when || '').trim())}</div><strong>${esc((t || '').trim())}</strong><p>${esc((d || '').trim())}</p></div></div>`; }).join('')}</div></section>`;
      case 'newsletter':
        return `<form class="hb-news" action="${esc(safeUrl(p.action || '#'))}" method="POST"><div><h3>${esc(p.title)}</h3><p>${esc(p.desc)}</p></div><div class="hb-news-row"><input type="email" name="email" placeholder="${esc(p.placeholder || 'you@example.com')}" required><button type="submit" class="hb-btn hb-btn-primary">${esc(p.btnText || 'Subscribe')}</button></div></form>`;
      case 'cta-banner':
        return `<div class="hb-cta-band"><div><h2>${esc(p.title)}</h2><p>${esc(p.desc)}</p></div>${p.btnText ? `<a class="hb-btn hb-btn-lg" style="background:#fff;color:#0f172a" href="${esc(safeUrl(p.btnHref))}">${esc(p.btnText)}</a>` : ''}</div>`;
      case 'heading': {
        const tag = ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'].includes(p.tag) ? p.tag : 'h2';
        return `<${tag} class="hb-heading"${forCanvas ? ' data-inline="text"' : ''}>${esc(p.text).replace(/\n/g, '<br>')}</${tag}>`;
      }
      case 'paragraph':
        return `<p class="hb-para"${forCanvas ? ' data-inline="text"' : ''}>${esc(p.text).replace(/\n/g, '<br>')}</p>`;
      case 'button': {
        const v = ['primary', 'outline', 'dark', 'ghost'].includes(p.variant) ? p.variant : 'primary';
        const sz = ['sm', 'md', 'lg'].includes(p.size) ? p.size : 'md';
        const inh = (n.style?.bg || n.style?.color) ? ' style="background:transparent;color:inherit;border-color:transparent;border-radius:inherit;width:100%;justify-content:center"' : '';
        return `<a class="hb-btn hb-btn-${v} hb-btn-${sz}" href="${esc(safeUrl(p.href))}"${p.newTab ? ' target="_blank" rel="noopener noreferrer"' : ''}${inh}${forCanvas ? ' data-inline="text"' : ''}>${esc(p.text)}</a>`;
      }
      case 'badge': {
        const inh = (n.style?.bg || n.style?.color) ? ' style="background:transparent;color:inherit;border-radius:inherit;width:100%;justify-content:center;white-space:nowrap"' : '';
        return `<span class="hb-badge hb-badge-${esc(p.tone || 'primary')}"${inh}${forCanvas ? ' data-inline="text"' : ''}>${esc(p.text)}</span>`;
      }
      case 'alert': {
        const tone = ['info', 'success', 'warning', 'danger'].includes(p.tone) ? p.tone : 'info';
        return `<div class="hb-alert hb-alert-${tone}" role="alert">${p.title ? `<strong>${esc(p.title)}</strong>` : ''}<p${forCanvas ? ' data-inline="text"' : ''}>${esc(p.text)}</p></div>`;
      }
      case 'card':
        return `<article class="hb-card">${p.showImage ? `<img class="hb-card-img" src="${esc(safeUrl(p.imgSrc || PLACEHOLDER_IMG))}" alt="${esc(p.imgAlt || '')}">` : ''}<div class="hb-card-body">${p.eyebrow ? `<div class="hb-eyebrow">${esc(p.eyebrow)}</div>` : ''}<h3>${esc(p.title)}</h3><p>${esc(p.text)}</p>${p.btnText ? `<a class="hb-btn hb-btn-sm hb-btn-outline" href="${esc(safeUrl(p.btnHref))}">${esc(p.btnText)}</a>` : ''}</div></article>`;
      case 'avatar-card':
        return `<div class="hb-avatar-card"><img src="${esc(safeUrl(p.avatar || AVATAR_SVG('UI')))}" alt="${esc(p.name || 'Avatar')}"><div><strong>${esc(p.name)}</strong><div class="hb-av-role">${esc(p.role)}</div>${p.bio ? `<p>${esc(p.bio)}</p>` : ''}</div></div>`;
      case 'rating': {
        const nStars = Math.max(1, Math.min(5, Number(p.stars) || 5));
        return `<div class="hb-rating"><div class="hb-stars" aria-label="${nStars} out of 5 stars">${'★'.repeat(nStars)}${'☆'.repeat(5 - nStars)}</div>${p.title ? `<strong>${esc(p.title)}</strong>` : ''}<p>${esc(p.text)}</p><div class="hb-av-role">${esc(p.author)}${p.role ? ` · ${esc(p.role)}` : ''}</div></div>`;
      }
      case 'image':
        return `<figure class="hb-figure"><img src="${esc(safeUrl(p.src || PLACEHOLDER_IMG))}" alt="${esc(p.alt || '')}" style="object-fit:${safeCssVal(p.fit || 'cover')};aspect-ratio:${safeCssVal(p.ratio || 'auto')}">${p.caption ? `<figcaption>${esc(p.caption)}</figcaption>` : ''}</figure>`;
      case 'gallery': {
        const cols = Math.max(2, Math.min(4, Number(p.cols) || 3));
        return `<div class="hb-gallery" style="grid-template-columns:repeat(${cols},minmax(0,1fr))">${splitLines(p.items).map((l) => { const [src, cap] = l.split('|'); return `<figure><img src="${esc(safeUrl(src || PLACEHOLDER_IMG))}" alt="${esc(cap || '')}">${cap ? `<figcaption>${esc(cap.trim())}</figcaption>` : ''}</figure>`; }).join('')}</div>`;
      }
      case 'video-embed':
        return `<div class="hb-video-card"><div class="hb-video-poster"><img src="${esc(safeUrl(p.posterSrc || PLACEHOLDER_IMG))}" alt="${esc(p.title || 'Video')}"><a class="hb-play-btn" href="${esc(safeUrl(p.playHref || '#'))}" aria-label="Play video">▶</a></div><div class="hb-video-meta"><strong>${esc(p.title)}</strong>${p.caption ? `<span>${esc(p.caption)}</span>` : ''}</div></div>`;
      case 'quote':
        return `<blockquote class="hb-quote"><p${forCanvas ? ' data-inline="text"' : ''}>${esc(p.text)}</p><footer><strong>${esc(p.author)}</strong>${p.role ? ` · <span>${esc(p.role)}</span>` : ''}</footer></blockquote>`;
      case 'list': {
        const tag = p.style === 'number' ? 'ol' : 'ul', cls = p.style === 'check' ? 'hb-list hb-list-check' : 'hb-list';
        return `<${tag} class="${cls}">${splitLines(p.items).map((it) => `<li>${esc(it)}</li>`).join('')}</${tag}>`;
      }
      case 'stats':
        return `<div class="hb-stats">${splitLines(p.items).map((l) => { const [val, lbl] = l.split('|'); return `<div class="hb-stat"><div class="hb-stat-val">${esc((val || '0').trim())}</div><div class="hb-stat-lbl">${esc((lbl || '').trim())}</div></div>`; }).join('')}</div>`;
      case 'table': {
        const hs = String(p.headers || '').split(',').map((s) => s.trim());
        const rs = splitLines(p.rows).map((r) => r.split(',').map((c) => c.trim()));
        return `<div class="hb-table-wrap"><table class="hb-table${p.striped ? ' hb-striped' : ''}"><thead><tr>${hs.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rs.map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
      }
      case 'compare':
        return `<div class="hb-compare"><div class="hb-cmp-col hb-cmp-yes"><h3>✓ ${esc(p.leftTitle || 'Pros')}</h3><ul>${splitLines(p.leftItems).map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div><div class="hb-cmp-col hb-cmp-no"><h3>− ${esc(p.rightTitle || 'Cons')}</h3><ul>${splitLines(p.rightItems).map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div></div>`;
      case 'tabs': {
        const items = splitLines(p.items).map((l) => { const [t, b] = l.split('|'); return [t?.trim() || 'Tab', b?.trim() || '']; });
        const gid = n.id.replace(/[^a-z0-9_]/gi, '');
        return `<div class="hb-tabs">${items.map(([t], i) => `<input type="radio" name="t_${gid}" id="t_${gid}_${i}"${i === 0 ? ' checked' : ''}><label for="t_${gid}_${i}">${esc(t)}</label>`).join('')}${items.map(([, b], i) => `<div class="hb-tab-panel hb-tp-${i}"><p>${esc(b)}</p></div>`).join('')}</div>`;
      }
      case 'code-block':
        return `<div class="hb-code-card"><div class="hb-code-head"><span>${esc(p.filename || 'snippet.html')}</span><span class="hb-code-lang">${esc(p.lang || 'CODE')}</span></div><pre><code>${esc(p.code || '')}</code></pre></div>`;
      case 'breadcrumbs': {
        const items = splitLines(p.items).map((l, i, arr) => {
          const [t, h] = l.split('|');
          return i === arr.length - 1 ? `<span>${esc((t || '').trim())}</span>` : `<a href="${esc(safeUrl(h))}">${esc((t || '').trim())}</a>`;
        });
        return `<nav class="hb-crumbs" aria-label="Breadcrumb">${items.join('<em>/</em>')}</nav>`;
      }
      case 'social-bar': {
        const al = ['left', 'center', 'right'].includes(p.align) ? p.align : 'center';
        const links = splitLines(p.items).map((l) => {
          const [ico, lbl, href] = l.split('|');
          return `<a class="hb-social-btn" href="${esc(safeUrl(href))}" aria-label="${esc(lbl || ico)}" title="${esc(lbl || ico)}">${SOCIAL_ICONS[(ico || 'globe').trim().toLowerCase()] || SOCIAL_ICONS.globe}<span>${esc((lbl || '').trim())}</span></a>`;
        }).join('');
        return `<div class="hb-socials" style="justify-content:${al === 'center' ? 'center' : al === 'right' ? 'flex-end' : 'flex-start'}">${links}</div>`;
      }
      case 'marquee': {
        const dur = Math.max(8, Math.min(60, Number(p.speed) || 24));
        return `<div class="hb-marquee"><div class="hb-marquee-track" style="animation-duration:${dur}s"><span>${esc(p.text)}</span><span>${esc(p.text)}</span></div></div>`;
      }
      case 'pricing': {
        const plans = Array.isArray(p.plans) ? p.plans : [];
        return `<section class="hb-pricing">${p.heading ? `<h2>${esc(p.heading)}</h2>` : ''}<div class="hb-pricing-grid">${plans.map((pl) => `<div class="hb-plan${pl.highlight ? ' hb-plan-hi' : ''}"><div class="hb-plan-name">${esc(pl.name)}</div><div class="hb-plan-price"><strong>${esc(pl.price)}</strong><span>${esc(pl.period || '')}</span></div><p>${esc(pl.desc || '')}</p><ul>${splitLines(pl.features).map((f) => `<li>${esc(f)}</li>`).join('')}</ul><a class="hb-btn ${pl.highlight ? 'hb-btn-primary' : 'hb-btn-outline'} hb-btn-full" href="${esc(safeUrl(pl.href))}">${esc(pl.btn || 'Select')}</a></div>`).join('')}</div></section>`;
      }
      case 'faq':
        return `<section class="hb-faq">${p.heading ? `<h2>${esc(p.heading)}</h2>` : ''}${splitLines(p.items).map((l) => { const [q, a] = l.split('|'); return `<details class="hb-faq-item"><summary>${esc((q || '').trim())}</summary><p>${esc((a || '').trim())}</p></details>`; }).join('')}</section>`;
      case 'progress': {
        const val = Math.max(0, Math.min(100, Number(p.value) || 0));
        return `<div class="hb-progress"><div class="hb-progress-top"><span>${esc(p.label || '')}</span>${p.showPct ? `<strong>${val}%</strong>` : ''}</div><div class="hb-progress-track"><div class="hb-progress-fill" style="width:${val}%;background:${safeCssVal(p.barColor || '#3554f5')}"></div></div></div>`;
      }
      case 'form':
        return `<form class="hb-form" action="${esc(safeUrl(p.action || '#'))}" method="${esc(p.method === 'GET' ? 'GET' : 'POST')}">${p.title ? `<h3>${esc(p.title)}</h3>` : ''}${p.desc ? `<p>${esc(p.desc)}</p>` : ''}${p.showName ? '<label><span>Full Name</span><input type="text" name="name" placeholder="Your name" required></label>' : ''}${p.showEmail ? '<label><span>Email Address</span><input type="email" name="email" placeholder="you@example.com" required></label>' : ''}${p.showPhone ? '<label><span>Phone</span><input type="tel" name="phone" placeholder="+91 90000 00000"></label>' : ''}${p.showMessage ? '<label><span>Message</span><textarea name="message" rows="4" placeholder="How can we help?" required></textarea></label>' : ''}<button type="submit" class="hb-btn hb-btn-primary hb-btn-full">${esc(p.submitText || 'Submit')}</button></form>`;
      case 'input':
        return `<label class="hb-field"><span>${esc(p.label || 'Field')}</span><input type="${esc(['text', 'email', 'password', 'number', 'tel', 'url', 'date'].includes(p.inputType) ? p.inputType : 'text')}" placeholder="${esc(p.placeholder || '')}"${p.required ? ' required' : ''}></label>`;
      case 'divider':
        return `<hr class="hb-divider" style="border-top:${Math.max(1, Number(p.thickness) || 1)}px ${['solid', 'dashed', 'dotted'].includes(p.lineStyle) ? p.lineStyle : 'solid'} ${safeCssVal(p.color || '#cbd5e1')}">`;
      case 'spacer':
        return `<div class="hb-spacer" style="height:${Math.max(4, Number(p.height) || 32)}px" aria-hidden="true"></div>`;
      case 'footer': {
        const links = splitLines(p.links).map((l) => { const [t, h] = l.split('|'); return `<a href="${esc(safeUrl(h))}">${esc((t || 'Link').trim())}</a>`; }).join('');
        return `<footer class="hb-footer"><div><strong>${esc(p.brand || '')}</strong><p>${esc(p.copy || '')}</p></div><div class="hb-footer-links">${links}</div></footer>`;
      }
      case 'custom':
        return forCanvas ? `<div class="hb-custom">${sanitizePreviewHtml(p.html || '')}</div>` : String(p.html || '');
      default:
        return `<div>${esc(n.label)}</div>`;
    }
  }

  function buildBaseCss(state) {
    const pg = state.page || {};
    const hex = (pg.bg || '#ffffff').replace('#', '');
    const isDark = hex.length === 6 && ((0.2126 * parseInt(hex.slice(0, 2), 16) + 0.7152 * parseInt(hex.slice(2, 4), 16) + 0.0722 * parseInt(hex.slice(4, 6), 16)) < 120);
    const lines = [
      `:root { --hb-bg: ${safeCssVal(pg.bg || '#f8fafc')}; --hb-text: ${safeCssVal(pg.text || '#0f172a')}; --hb-primary: ${safeCssVal(pg.primary || '#3554f5')}; --hb-border: ${isDark ? '#334155' : '#e2e8f0'}; --hb-surface: ${isDark ? '#1e293b' : '#ffffff'}; --hb-muted: ${isDark ? '#94a3b8' : '#475569'}; }`,
      pg.includeReset !== false ? `*, *::before, *::after { box-sizing: border-box; } html, body { margin: 0; padding: 0; } img { max-width: 100%; display: block; }` : '',
      `body { background: var(--hb-bg); color: var(--hb-text); font-family: ${safeCssVal(pg.font || FONTS[0][1])}; line-height: 1.55; -webkit-font-smoothing: antialiased; }`,
      `.hb-page { width: 100%; max-width: ${pg.maxWidth === '100%' ? '100%' : `${Number(pg.maxWidth) || 1120}px`}; margin: 0 auto; padding: 24px 20px 48px; display: flex; flex-direction: column; gap: 20px; }`,
      `.hb-free-stage { position: relative; width: 100%; max-width: ${pg.maxWidth === '100%' ? '100%' : `${Number(pg.maxWidth) || 1120}px`}; min-height: ${Math.max(400, Number(state.freeHeight) || 680)}px; margin: 24px auto; overflow: hidden; }`,
      `.hb-container { display: flex; flex-direction: column; width: 100%; } .hb-center { margin-left: auto; margin-right: auto; }`,
      `.hb-cols { display: grid; width: 100%; gap: 20px; } .hb-cols-2 { grid-template-columns: repeat(2, minmax(0, 1fr)); } .hb-cols-3 { grid-template-columns: repeat(3, minmax(0, 1fr)); } .hb-cols-4 { grid-template-columns: repeat(4, minmax(0, 1fr)); }`,
      `.hb-col { display: flex; flex-direction: column; gap: 12px; min-width: 0; } .hb-flex { display: flex; gap: 12px; width: 100%; }`,
      `.hb-split { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 28px; align-items: center; } .hb-split-copy { display: flex; flex-direction: column; gap: 12px; align-items: flex-start; } .hb-split-copy h2 { margin: 0; font-size: clamp(1.7rem, 3vw, 2.4rem); line-height: 1.15; letter-spacing: -0.02em; } .hb-split-copy p { margin: 0; opacity: 0.82; } .hb-split-media img { width: 100%; border-radius: 14px; aspect-ratio: 16/10; object-fit: cover; }`,
      `.hb-announce { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 10px; font-weight: 600; text-align: center; } .hb-announce a { color: inherit; text-decoration: underline; font-weight: 800; }`,
      `.hb-nav { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 14px; } .hb-nav-sticky { position: sticky; top: 0; z-index: 40; } .hb-brand { font-size: 1.15rem; font-weight: 800; color: inherit; text-decoration: none; letter-spacing: -0.02em; } .hb-nav-links { display: flex; flex-wrap: wrap; align-items: center; gap: 16px; } .hb-nav-links a:not(.hb-btn) { color: inherit; text-decoration: none; font-size: 0.94rem; font-weight: 600; opacity: 0.85; } .hb-nav-links a:not(.hb-btn):hover { opacity: 1; }`,
      `.hb-hero { display: flex; flex-direction: column; gap: 16px; } .hb-hero h1 { margin: 0; font-size: clamp(2rem, 4vw, 3.2rem); line-height: 1.12; letter-spacing: -0.03em; } .hb-hero p { margin: 0 auto; max-width: 640px; font-size: 1.08rem; opacity: 0.82; } .hb-hero-actions { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 6px; }`,
      `.hb-logos { text-align: center; } .hb-logos-title { font-size: 0.72rem; font-weight: 800; letter-spacing: 0.12em; opacity: 0.6; margin-bottom: 12px; } .hb-logos-row { display: flex; flex-wrap: wrap; justify-content: center; gap: 22px 34px; font-size: 1.05rem; font-weight: 800; opacity: 0.62; letter-spacing: -0.02em; }`,
      `.hb-steps h2, .hb-pricing h2, .hb-faq h2 { text-align: center; margin: 0 0 22px; font-size: 1.9rem; letter-spacing: -0.02em; } .hb-steps-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 18px; } .hb-step { background: var(--hb-surface); border: 1px solid var(--hb-border); border-radius: 14px; padding: 20px; } .hb-step-num { display: inline-flex; padding: 3px 10px; border-radius: 999px; background: var(--hb-primary); color: #fff; font-weight: 800; font-size: 0.8rem; margin-bottom: 10px; } .hb-step h3, .hb-step p { margin: 0 0 6px; } .hb-step p { opacity: 0.78; font-size: 0.92rem; }`,
      `.hb-timeline h3 { margin: 0 0 16px; } .hb-tl-list { border-left: 2px solid var(--hb-border); padding-left: 20px; display: flex; flex-direction: column; gap: 18px; } .hb-tl-item { position: relative; } .hb-tl-dot { position: absolute; left: -26px; top: 5px; width: 10px; height: 10px; border-radius: 50%; background: var(--hb-primary); } .hb-tl-when { font-size: 0.75rem; font-weight: 800; color: var(--hb-primary); text-transform: uppercase; letter-spacing: 0.05em; } .hb-tl-item p { margin: 3px 0 0; opacity: 0.78; font-size: 0.92rem; }`,
      `.hb-news { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 16px; } .hb-news h3, .hb-news p { margin: 0; } .hb-news p { opacity: 0.8; font-size: 0.92rem; margin-top: 4px; } .hb-news-row { display: flex; flex-wrap: wrap; gap: 8px; flex: 1; max-width: 420px; } .hb-news-row input { flex: 1; min-width: 180px; padding: 10px 12px; border: 1px solid rgba(148,163,184,0.4); border-radius: 9px; font: inherit; background: rgba(255,255,255,0.94); color: #0f172a; }`,
      `.hb-cta-band { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 18px; } .hb-cta-band h2 { margin: 0; font-size: 1.75rem; letter-spacing: -0.02em; } .hb-cta-band p { margin: 6px 0 0; opacity: 0.88; }`,
      `.hb-heading { margin: 0; letter-spacing: -0.02em; font-size: inherit; font-weight: inherit; line-height: inherit; } .hb-para { margin: 0; font-size: inherit; line-height: inherit; }`,
      `.hb-btn { display: inline-flex; align-items: center; justify-content: center; gap: 6px; padding: 10px 20px; border-radius: 10px; font-weight: 700; font-size: 0.94rem; text-decoration: none; border: 1.5px solid transparent; cursor: pointer; transition: transform .12s, opacity .12s; } .hb-btn:hover { opacity: 0.92; transform: translateY(-1px); } .hb-btn-sm { padding: 7px 14px; font-size: 0.85rem; } .hb-btn-lg { padding: 13px 26px; font-size: 1rem; } .hb-btn-full { width: 100%; } .hb-btn-primary { background: var(--hb-primary); color: #fff; } .hb-btn-dark { background: #0f172a; color: #fff; } .hb-btn-outline { background: transparent; color: inherit; border-color: currentColor; } .hb-btn-ghost { background: transparent; color: var(--hb-primary); }`,
      `.hb-badge { display: inline-flex; align-self: flex-start; padding: 4px 12px; border-radius: 999px; font-size: 0.76rem; font-weight: 800; letter-spacing: 0.04em; background: #e0e7ff; color: #1e3a8a; } .hb-hero .hb-badge { align-self: inherit; margin: 0 auto; } .hb-badge-success { background: #dcfce7; color: #14532d; } .hb-badge-warning { background: #fef3c7; color: #78350f; } .hb-badge-danger { background: #fee2e2; color: #7f1d1d; }`,
      `.hb-alert { border-radius: 12px; padding: 14px 18px; border-left: 4px solid var(--hb-primary); background: #eef2ff; color: #1e293b; } .hb-alert strong { display: block; margin-bottom: 4px; } .hb-alert p { margin: 0; font-size: 0.94rem; } .hb-alert-success { border-left-color: #059669; background: #ecfdf5; color: #064e3b; } .hb-alert-warning { border-left-color: #d97706; background: #fffbeb; color: #78350f; } .hb-alert-danger { border-left-color: #dc2626; background: #fef2f2; color: #7f1d1d; }`,
      `.hb-card { overflow: hidden; display: flex; flex-direction: column; border-radius: inherit; } .hb-card-img { width: 100%; aspect-ratio: 16/9; object-fit: cover; } .hb-card-body { padding: 20px; display: flex; flex-direction: column; gap: 10px; align-items: flex-start; } .hb-card-body h3, .hb-card-body p { margin: 0; } .hb-card-body p { opacity: 0.78; font-size: 0.94rem; } .hb-eyebrow { font-size: 0.74rem; font-weight: 800; letter-spacing: 0.08em; color: var(--hb-primary); }`,
      `.hb-avatar-card { display: flex; align-items: center; gap: 14px; } .hb-avatar-card img { width: 56px; height: 56px; border-radius: 50%; object-fit: cover; flex-shrink: 0; } .hb-avatar-card p { margin: 5px 0 0; font-size: 0.88rem; opacity: 0.78; } .hb-av-role { font-size: 0.82rem; opacity: 0.68; }`,
      `.hb-rating { display: flex; flex-direction: column; gap: 6px; } .hb-stars { color: #f59e0b; letter-spacing: 2px; font-size: 1.05rem; } .hb-rating p { margin: 0; opacity: 0.82; font-size: 0.94rem; }`,
      `.hb-figure { margin: 0; } .hb-figure img { width: 100%; border-radius: inherit; } .hb-figure figcaption { font-size: 0.85rem; opacity: 0.7; margin-top: 6px; text-align: center; }`,
      `.hb-gallery { display: grid; gap: 14px; } .hb-gallery figure { margin: 0; } .hb-gallery img { width: 100%; aspect-ratio: 4/3; object-fit: cover; border-radius: 12px; } .hb-gallery figcaption { font-size: 0.84rem; opacity: 0.75; margin-top: 5px; text-align: center; }`,
      `.hb-video-card { background: var(--hb-surface); border: 1px solid var(--hb-border); border-radius: inherit; overflow: hidden; } .hb-video-poster { position: relative; } .hb-video-poster img { width: 100%; aspect-ratio: 16/9; object-fit: cover; } .hb-play-btn { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); width: 64px; height: 64px; border-radius: 50%; background: rgba(15,23,42,0.82); color: #fff; display: flex; align-items: center; justify-content: center; text-decoration: none; font-size: 1.5rem; border: 2px solid #fff; } .hb-video-meta { padding: 14px 16px; display: flex; flex-direction: column; gap: 3px; } .hb-video-meta span { font-size: 0.88rem; opacity: 0.74; }`,
      `.hb-quote { margin: 0; border-left: 4px solid var(--hb-primary); } .hb-quote p { margin: 0 0 10px; font-size: 1.08rem; font-style: italic; } .hb-quote footer { font-size: 0.88rem; opacity: 0.8; }`,
      `.hb-list { margin: 0; padding-left: 20px; display: flex; flex-direction: column; gap: 6px; } .hb-list-check { list-style: none; padding-left: 0; } .hb-list-check li::before { content: "✓ "; color: var(--hb-primary); font-weight: 900; margin-right: 4px; }`,
      `.hb-stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 18px; text-align: center; } .hb-stat-val { font-size: 1.85rem; font-weight: 800; color: var(--hb-primary); letter-spacing: -0.02em; } .hb-stat-lbl { font-size: 0.86rem; opacity: 0.75; margin-top: 2px; }`,
      `.hb-table-wrap { overflow-x: auto; border-radius: inherit; } .hb-table { width: 100%; border-collapse: collapse; font-size: 0.92rem; } .hb-table th, .hb-table td { padding: 11px 14px; text-align: left; border-bottom: 1px solid var(--hb-border); } .hb-table th { font-weight: 800; background: rgba(148,163,184,0.12); } .hb-striped tbody tr:nth-child(even) { background: rgba(148,163,184,0.06); }`,
      `.hb-compare { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; } .hb-cmp-col { padding: 20px; border-radius: 14px; border: 1px solid var(--hb-border); background: var(--hb-surface); } .hb-cmp-yes { border-top: 4px solid #059669; } .hb-cmp-no { border-top: 4px solid #64748b; } .hb-cmp-col h3 { margin: 0 0 10px; font-size: 1.05rem; } .hb-cmp-col ul { margin: 0; padding-left: 18px; display: flex; flex-direction: column; gap: 6px; font-size: 0.92rem; }`,
      `.hb-tabs { display: flex; flex-wrap: wrap; gap: 6px; } .hb-tabs input[type="radio"] { display: none; } .hb-tabs label { padding: 7px 14px; border-radius: 8px; border: 1px solid var(--hb-border); font-size: 0.88rem; font-weight: 700; cursor: pointer; opacity: 0.75; } .hb-tabs input:checked + label { background: var(--hb-primary); color: #fff; border-color: var(--hb-primary); opacity: 1; } .hb-tab-panel { order: 2; width: 100%; display: none; padding-top: 12px; border-top: 1px solid var(--hb-border); margin-top: 6px; font-size: 0.94rem; } .hb-tab-panel p { margin: 0; }`,
      `.hb-tabs input:nth-of-type(1):checked ~ .hb-tp-0, .hb-tabs input:nth-of-type(2):checked ~ .hb-tp-1, .hb-tabs input:nth-of-type(3):checked ~ .hb-tp-2, .hb-tabs input:nth-of-type(4):checked ~ .hb-tp-3 { display: block; }`,
      `.hb-code-card { border-radius: inherit; overflow: hidden; } .hb-code-head { display: flex; justify-content: space-between; align-items: center; padding: 8px 14px; background: rgba(255,255,255,0.08); font-size: 0.78rem; font-family: ui-monospace, monospace; } .hb-code-lang { font-weight: 800; color: #38bdf8; } .hb-code-card pre { margin: 0; padding: 14px 16px; overflow-x: auto; font-size: 0.84rem; line-height: 1.55; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }`,
      `.hb-crumbs { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; opacity: 0.8; } .hb-crumbs a { color: var(--hb-primary); text-decoration: none; font-weight: 600; } .hb-crumbs em { font-style: normal; opacity: 0.45; }`,
      `.hb-socials { display: flex; flex-wrap: wrap; gap: 10px; } .hb-social-btn { display: inline-flex; align-items: center; gap: 6px; padding: 7px 12px; border-radius: 999px; border: 1px solid var(--hb-border); background: var(--hb-surface); color: inherit; text-decoration: none; font-size: 0.84rem; font-weight: 700; } .hb-social-btn:hover { border-color: var(--hb-primary); color: var(--hb-primary); }`,
      `.hb-marquee { overflow: hidden; border-radius: inherit; white-space: nowrap; } .hb-marquee-track { display: inline-flex; gap: 48px; animation: hb-mq 24s linear infinite; } @keyframes hb-mq { from { transform: translateX(0); } to { transform: translateX(-50%); } }`,
      `.hb-pricing-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 18px; } .hb-plan { background: var(--hb-surface); border: 1px solid var(--hb-border); border-radius: 16px; padding: 24px; display: flex; flex-direction: column; gap: 12px; } .hb-plan-hi { border: 2px solid var(--hb-primary); box-shadow: 0 14px 32px rgba(53,84,245,0.14); } .hb-plan-name { font-weight: 800; font-size: 1.05rem; } .hb-plan-price strong { font-size: 2rem; letter-spacing: -0.03em; } .hb-plan-price span { opacity: 0.7; font-size: 0.9rem; margin-left: 4px; } .hb-plan p { margin: 0; opacity: 0.75; font-size: 0.9rem; } .hb-plan ul { margin: 0 0 8px; padding-left: 0; list-style: none; display: flex; flex-direction: column; gap: 6px; font-size: 0.92rem; } .hb-plan li::before { content: "✓ "; color: var(--hb-primary); font-weight: 800; }`,
      `.hb-faq-item { background: var(--hb-surface); border: 1px solid var(--hb-border); border-radius: 12px; padding: 14px 18px; margin-bottom: 10px; } .hb-faq-item summary { font-weight: 700; cursor: pointer; list-style-position: inside; } .hb-faq-item p { margin: 10px 0 0; opacity: 0.82; font-size: 0.95rem; }`,
      `.hb-progress-top { display: flex; justify-content: space-between; font-size: 0.88rem; margin-bottom: 6px; } .hb-progress-track { height: 10px; background: rgba(148,163,184,0.22); border-radius: 999px; overflow: hidden; } .hb-progress-fill { height: 100%; border-radius: 999px; }`,
      `.hb-form { display: flex; flex-direction: column; gap: 12px; } .hb-form h3, .hb-form p { margin: 0; } .hb-form p { opacity: 0.75; font-size: 0.92rem; } .hb-form label, .hb-field { display: flex; flex-direction: column; gap: 5px; font-size: 0.88rem; font-weight: 600; } .hb-form input, .hb-form textarea, .hb-field input { width: 100%; padding: 10px 12px; border: 1px solid var(--hb-border); border-radius: 9px; font: inherit; background: var(--hb-surface); color: inherit; }`,
      `.hb-divider { width: 100%; border: 0; margin: 0; }`,
      `.hb-footer { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 16px; } .hb-footer p { margin: 4px 0 0; opacity: 0.75; font-size: 0.88rem; } .hb-footer-links { display: flex; flex-wrap: wrap; gap: 16px; } .hb-footer-links a { color: inherit; text-decoration: none; font-size: 0.9rem; opacity: 0.85; }`
    ];
    if (pg.autoDark) {
      lines.push(`@media (prefers-color-scheme: dark) { :root { --hb-bg: #0b1120; --hb-text: #f1f5f9; --hb-surface: #1e293b; --hb-border: #334155; --hb-muted: #94a3b8; } }`);
    }
    if (pg.responsive !== false) {
      lines.push(`@media (max-width: 768px) { .hb-cols-2, .hb-cols-3, .hb-cols-4, .hb-split, .hb-compare, .hb-gallery { grid-template-columns: 1fr !important; } .hb-nav, .hb-cta-band, .hb-footer { justify-content: center; text-align: center; } .hb-page { padding: 16px 14px 36px; } }`);
    }
    return lines.filter(Boolean);
  }

  function compileExport(state, mode = 'single') {
    const cssRules = buildBaseCss(state), nodeCss = [];
    let clsSeq = 1;
    const isFree = state.layout === 'free', useClasses = state.page.cssMode !== 'inline';
    const renderList = (nodes, topLevel = false, indent = '    ') => nodes.filter((n) => !n.hidden).map((n) => {
      const decls = buildStyleDecls(n, isFree && topLevel);
      let attr = '';
      if (decls.length) {
        if (useClasses) { const c = `hb-e${clsSeq++}`; nodeCss.push(`.${c} { ${decls.join('; ')}; }`); attr = ` class="${c}"`; }
        else attr = ` style="${esc(decls.join('; '))}"`;
      }
      const inner = renderNodeInnerHtml(n, { forCanvas: false, renderChildList: (parent, s) => renderList(parent.slots[s] || [], false, indent + '  ') });
      return attr ? `${indent}<div${attr}>${inner}</div>` : `${indent}${inner}`;
    }).join('\n');

    const bodyInner = `  <main class="${isFree ? 'hb-free-stage' : 'hb-page'}">\n${renderList(state.nodes, true, '    ')}\n  </main>`;
    const rawCss = [...cssRules, ...nodeCss].join('\n');
    const css = state.page.minifyCss ? rawCss.replace(/\s*{\s*/g, '{').replace(/\s*}\s*/g, '}').replace(/\s*:\s*/g, ':').replace(/\s*;\s*/g, ';').replace(/\n+/g, '') : rawCss;
    const pg = state.page;
    const meta = [
      `  <meta charset="UTF-8" />`,
      `  <meta name="viewport" content="width=device-width, initial-scale=1.0" />`,
      `  <title>${esc(pg.title || 'My Web Page')}</title>`,
      `  <meta name="description" content="${esc(pg.desc || '')}" />`,
      pg.themeColor ? `  <meta name="theme-color" content="${esc(pg.themeColor)}" />` : '',
      pg.ogTitle ? `  <meta property="og:title" content="${esc(pg.ogTitle)}" />` : '',
      pg.ogDesc ? `  <meta property="og:description" content="${esc(pg.ogDesc)}" />` : '',
      pg.ogImage ? `  <meta property="og:image" content="${esc(safeUrl(pg.ogImage))}" />` : '',
      pg.canonical ? `  <link rel="canonical" href="${esc(safeUrl(pg.canonical))}" />` : '',
      pg.faviconEmoji ? `  <link rel="icon" href="data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'><text y='50' x='8' font-size='48'>${pg.faviconEmoji}</text></svg>`)}" />` : ''
    ].filter(Boolean).join('\n');
    const headBase = `<!DOCTYPE html>\n<html lang="${esc(pg.lang || 'en')}">\n<head>\n${meta}\n`;
    const singleHtml = `${headBase}  <style>\n${css.split('\n').map((l) => '    ' + l).join('\n')}\n  </style>\n</head>\n<body>\n${bodyInner}\n</body>\n</html>\n`;
    const linkedHtml = `${headBase}  <link rel="stylesheet" href="styles.css" />\n</head>\n<body>\n${bodyInner}\n</body>\n</html>\n`;
    return { singleHtml, linkedHtml, bodyOnly: bodyInner, css, html: mode === 'linked' ? linkedHtml : singleHtml };
  }

  // Export shared helpers for HTML File Editor Studio (zero duplication!)
  window.PK_HTML_SHARED = {
    FONTS, THEMES, SHADOWS, PALETTE_GROUPS, TEMPLATE_LIST, ALL_META, PLACEHOLDER_IMG,
    esc, safeUrl, safeCssVal, safeCustomCss, sanitizePreviewHtml,
    createNode, makeTemplate, renderNodeInnerHtml, buildStyleDecls, buildBaseCss, compileExport, metaOf
  };

  // ==================== Tool Mount ====================
  T['html-builder'] = (box, ctx) => {
    const initTpl = makeTemplate('saas');
    const state = {
      layout: initTpl.layout,
      viewport: 'desktop',
      snapGrid: 16,
      showGrid: true,
      freeHeight: initTpl.freeHeight,
      page: Object.assign({
        title: initTpl.page.title, desc: 'Built offline with iSmartUtilityKit HTML Page Builder', lang: 'en',
        faviconEmoji: '⚡', bg: initTpl.page.bg, text: initTpl.page.text, primary: initTpl.page.primary,
        font: FONTS[0][1], maxWidth: initTpl.page.maxWidth || 1120, includeReset: true, responsive: true,
        cssMode: 'classes', minifyCss: false, autoDark: false,
        themeColor: '', ogTitle: '', ogDesc: '', ogImage: '', canonical: ''
      }),
      nodes: initTpl.nodes,
      selectedId: initTpl.nodes[1]?.id || null,
      activeTab: 'props',
      paletteQuery: '',
      draftName: 'NovaFlow SaaS Page',
      history: [], future: []
    };

    const snapState = () => JSON.stringify({ layout: state.layout, freeHeight: state.freeHeight, page: state.page, nodes: state.nodes, selectedId: state.selectedId });
    const pushHistory = () => { state.history.push(snapState()); if (state.history.length > 40) state.history.shift(); state.future = []; updateUndoBtns(); };
    const restoreSnapshot = (raw) => {
      try {
        const s = JSON.parse(raw);
        state.layout = s.layout; state.freeHeight = s.freeHeight; state.page = s.page; state.nodes = s.nodes;
        state.selectedId = s.selectedId && findNode(state.nodes, s.selectedId) ? s.selectedId : null;
        renderAll();
      } catch {}
    };
    const loadList = (k) => { try { return JSON.parse(localStorage.getItem(k) || '[]'); } catch { return []; } };
    const saveList = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

    box.innerHTML = `<div class="pro-shell hb-shell">
      <div class="pro-topbar">
        <div class="toolbar" style="gap:6px">
          <strong style="font-size:13px">HTML Page Builder</strong>
          <span class="pro-card-badge">44 BLOCKS</span>
          <div class="hb-seg" role="group" aria-label="Canvas mode">
            <button type="button" id="hbModeFlow" class="active">Flow</button>
            <button type="button" id="hbModeFree">Free Canvas</button>
          </div>
          <div class="hb-seg" role="group" aria-label="Viewport width">
            <button type="button" data-vp="desktop" class="active" title="Desktop">🖥</button>
            <button type="button" data-vp="tablet" title="Tablet 768px">▭</button>
            <button type="button" data-vp="mobile" title="Mobile 375px">▯</button>
          </div>
        </div>
        <div class="toolbar" style="gap:5px">
          <select class="select" id="hbTplSel" style="width:auto;padding:5px 8px;font-size:12px" title="Load starter template">
            <option value="">Templates (12)…</option>
            ${TEMPLATE_LIST.map(([k, l]) => `<option value="${k}">${esc(l)}</option>`).join('')}
          </select>
          <button type="button" class="wb-btn" id="hbUndo" title="Undo (Ctrl+Z)" disabled>↶</button>
          <button type="button" class="wb-btn" id="hbRedo" title="Redo (Ctrl+Y)" disabled>↷</button>
          <button type="button" class="btn btn-sm" id="hbToEditor" title="Open generated HTML in HTML File Editor Studio">✎ Edit HTML</button>
          <button type="button" class="btn btn-sm" id="hbExpandBtn" title="Expand studio (Esc exits)">⛶ Expand</button>
          <button type="button" class="btn btn-sm" id="hbDraftsBtn">Drafts</button>
          <button type="button" class="btn btn-sm" id="hbPreviewBtn">Preview</button>
          <button type="button" class="btn btn-sm" id="hbCodeBtn">&lt;/&gt; Code</button>
          <button type="button" class="btn btn-sm btn-yellow" id="hbExportBtn">Export .html</button>
        </div>
      </div>
      <div class="hb-work">
        <aside class="hb-palette" aria-label="Component palette">
          <input class="input" id="hbPalSearch" placeholder="Search 44 blocks…" style="padding:6px 8px;font-size:11.5px" />
          <div class="hb-pal-scroll" id="hbPalList"></div>
          <div class="hb-pal-foot small muted">Click or drag onto canvas</div>
        </aside>
        <div class="hb-viewport" id="hbViewport">
          <style id="hbPreviewCss"></style>
          <div class="hb-frame vp-desktop" id="hbFrame"></div>
        </div>
        <aside class="pro-panel" aria-label="Inspector panel">
          <div class="pro-panel-tabs">
            <button type="button" class="pro-ptab active" data-htab="props">Props</button>
            <button type="button" class="pro-ptab" data-htab="style">Style</button>
            <button type="button" class="pro-ptab" data-htab="layers">Layers</button>
            <button type="button" class="pro-ptab" data-htab="page">Page</button>
          </div>
          <div id="hbPanelBody" style="flex:1;overflow-y:auto"></div>
        </aside>
      </div>
      <div class="pro-status">
        <span id="hbStatusLeft">0 components</span>
        <span id="hbStatusRight" class="mono">0 KB HTML</span>
      </div>
    </div>`;

    const q = (s) => box.querySelector(s);
    const updateUndoBtns = () => { if (q('#hbUndo')) q('#hbUndo').disabled = !state.history.length; if (q('#hbRedo')) q('#hbRedo').disabled = !state.future.length; };

    function renderPalette() {
      const term = state.paletteQuery.toLowerCase().trim();
      const snips = loadList(SNIPPETS_KEY);
      const snipHtml = snips.length && (!term || snips.some((s) => s.name.toLowerCase().includes(term)))
        ? `<div class="hb-pal-group"><div class="hb-pal-head">Saved Snippets</div><div class="hb-pal-grid">${snips.map((s, i) => !term || s.name.toLowerCase().includes(term) ? `<button type="button" class="hb-pal-item" data-add-snip="${i}" title="Insert saved snippet"><span class="hb-pal-ico">★</span><span style="overflow:hidden;text-overflow:ellipsis;max-width:100%;white-space:nowrap">${esc(s.name)}</span></button>` : '').join('')}</div></div>`
        : '';
      q('#hbPalList').innerHTML = snipHtml + (PALETTE_GROUPS.map((g) => {
        const items = g.items.filter((it) => !term || it.label.toLowerCase().includes(term) || it.type.includes(term));
        if (!items.length) return '';
        return `<div class="hb-pal-group"><div class="hb-pal-head">${esc(g.name)} (${items.length})</div><div class="hb-pal-grid">${items.map((it) => `<button type="button" class="hb-pal-item" draggable="true" data-add-type="${it.type}" title="Click or drag ${esc(it.label)}"><span class="hb-pal-ico">${esc(it.icon)}</span><span>${esc(it.label)}</span></button>`).join('')}</div></div>`;
      }).join('') || '<div class="small muted" style="padding:8px">No matching blocks</div>');
      q('#hbPalList').querySelectorAll('[data-add-type]').forEach((btn) => {
        btn.onclick = () => addComponent(btn.dataset.addType);
        btn.ondragstart = (e) => { e.dataTransfer.effectAllowed = 'copy'; e.dataTransfer.setData('text/plain', `new:${btn.dataset.addType}`); state.dragPayload = { kind: 'new', type: btn.dataset.addType }; };
        btn.ondragend = () => { state.dragPayload = null; clearDropMarks(); };
      });
      q('#hbPalList').querySelectorAll('[data-add-snip]').forEach((btn) => {
        btn.onclick = () => {
          const sn = loadList(SNIPPETS_KEY)[Number(btn.dataset.addSnip)];
          if (!sn?.node) return;
          pushHistory();
          const n = reIdTree(sn.node);
          if (state.layout === 'free') { n.x = 48; n.y = 48; state.nodes.push(n); }
          else state.nodes.push(n);
          state.selectedId = n.id; renderAll(); ctx.toast(`Inserted "${sn.name}"`);
        };
      });
    }

    const clearDropMarks = () => box.querySelectorAll('.hb-drop-before,.hb-drop-after,.hb-drop-over').forEach((el) => el.classList.remove('hb-drop-before', 'hb-drop-after', 'hb-drop-over'));

    function addComponent(type, targetList = null, insertIdx = -1) {
      pushHistory();
      const node = createNode(type);
      if (state.layout === 'free') {
        const maxY = state.nodes.reduce((m, x) => Math.max(m, x.y + x.h), 24);
        node.x = 48; node.y = state.nodes.length ? Math.min(state.freeHeight - 60, Math.round(maxY + 20)) : 40;
        node.z = state.nodes.reduce((m, x) => Math.max(m, x.z || 1), 0) + 1;
        state.freeHeight = Math.max(state.freeHeight, node.y + node.h + 48);
        state.nodes.push(node);
      } else if (targetList) {
        if (insertIdx >= 0) targetList.splice(insertIdx, 0, node); else targetList.push(node);
      } else {
        const sel = state.selectedId ? findNode(state.nodes, state.selectedId) : null;
        if (sel && sel.node.slots) sel.node.slots[0].push(node);
        else if (sel) sel.list.splice(sel.idx + 1, 0, node);
        else state.nodes.push(node);
      }
      state.selectedId = node.id;
      if (state.activeTab === 'page') state.activeTab = 'props';
      renderAll(); ctx.toast(`Added ${node.label}`);
    }

    const moveNodeByDelta = (id, dir) => { const h = findNode(state.nodes, id); if (!h) return; const ni = h.idx + dir; if (ni < 0 || ni >= h.list.length) return; pushHistory(); const [it] = h.list.splice(h.idx, 1); h.list.splice(ni, 0, it); renderAll(); };
    const duplicateNode = (id) => { const h = findNode(state.nodes, id); if (!h) return; pushHistory(); const c = reIdTree(h.node); if (state.layout === 'free') { c.x += 24; c.y += 24; c.z = (c.z || 1) + 1; } h.list.splice(h.idx + 1, 0, c); state.selectedId = c.id; renderAll(); ctx.toast(`Duplicated ${c.label}`); };
    const deleteNode = (id) => { const h = findNode(state.nodes, id); if (!h) return; pushHistory(); h.list.splice(h.idx, 1); if (state.selectedId === id) state.selectedId = null; renderAll(); ctx.toast(`Removed ${h.node.label}`); };
    const moveNodeToTarget = (dragId, targetList, insertIdx) => {
      const src = findNode(state.nodes, dragId); if (!src) return;
      pushHistory();
      const [moved] = src.list.splice(src.idx, 1);
      let idx = insertIdx; if (src.list === targetList && src.idx < insertIdx) idx -= 1;
      if (idx < 0) targetList.push(moved); else targetList.splice(Math.max(0, Math.min(targetList.length, idx)), 0, moved);
      state.selectedId = moved.id; renderAll();
    };

    const buildCanvasCss = () => buildBaseCss(state).join('\n')
      .replace(/(^|\n):root\s*\{/g, '$1.hb-frame {')
      .replace(/(^|\n)body\s*\{/g, '$1.hb-frame {')
      .replace(/(^|\n)html,\s*body\s*\{/g, '$1.hb-frame {')
      .replace(/(^|\n)img\s*\{/g, '$1.hb-frame img {')
      .replace(/\*,\s*\*::before,\s*\*::after\s*\{[^}]*\}/g, '.hb-frame, .hb-frame * { box-sizing: border-box; }');

    const renderFlowNodesHtml = (list, pid = '', sidx = 0) => list.length
      ? list.map((n) => `<div class="hb-node${state.selectedId === n.id ? ' is-selected' : ''}${n.hidden ? ' is-hidden' : ''}" draggable="true" data-node-id="${n.id}" style="${esc(buildStyleDecls(n, false).join('; '))}"><div class="hb-node-bar"><span class="hb-node-tag">${esc(metaOf(n.type).icon)} ${esc(n.label)}</span><button type="button" data-act="up" data-id="${n.id}">↑</button><button type="button" data-act="down" data-id="${n.id}">↓</button><button type="button" data-act="dup" data-id="${n.id}">⧉</button><button type="button" data-act="del" data-id="${n.id}">✕</button></div>${renderNodeInnerHtml(n, { forCanvas: true, renderChildList: (pr, s) => renderFlowNodesHtml(pr.slots[s] || [], pr.id, s) })}</div>`).join('')
      : `<div class="hb-slot-empty" data-slot-parent="${pid}" data-slot-idx="${sidx}">Drop block here or click +</div>`;

    const renderFreeNodesHtml = () => state.nodes.map((n) => `<div class="hb-node hb-free-node${state.selectedId === n.id ? ' is-selected' : ''}${n.hidden ? ' is-hidden' : ''}" data-free-id="${n.id}" style="${esc(buildStyleDecls(n, true).join('; '))}"><div class="hb-node-bar"><span class="hb-node-tag">${esc(n.label)} · ${Math.round(n.x)},${Math.round(n.y)}</span><button type="button" data-act="front" data-id="${n.id}">▲</button><button type="button" data-act="back" data-id="${n.id}">▼</button><button type="button" data-act="dup" data-id="${n.id}">⧉</button><button type="button" data-act="del" data-id="${n.id}">✕</button></div>${renderNodeInnerHtml(n, { forCanvas: true, renderChildList: (pr, s) => renderFlowNodesHtml(pr.slots[s] || [], pr.id, s) })}${state.selectedId === n.id ? `<div class="hb-resize-se" data-resize-id="${n.id}"></div>` : ''}</div>`).join('');

    const updateStatus = () => {
      const total = flattenNodes(state.nodes).length;
      const kb = (new Blob([compileExport(state, 'single').singleHtml]).size / 1024).toFixed(1);
      q('#hbStatusLeft').textContent = `${total} component${total === 1 ? '' : 's'} · ${state.layout === 'free' ? `Free Canvas (${state.snapGrid}px snap)` : 'Responsive Flow'} · ${state.viewport}`;
      q('#hbStatusRight').textContent = `${kb} KB single HTML`;
    };

    function renderCanvas() {
      q('#hbPreviewCss').textContent = buildCanvasCss();
      const frame = q('#hbFrame');
      frame.className = `hb-frame vp-${state.viewport}${state.layout === 'free' ? ' is-free' : ''}${state.layout === 'free' && state.showGrid ? ' show-grid' : ''}`;
      frame.style.background = state.page.bg; frame.style.color = state.page.text; frame.style.fontFamily = state.page.font;
      frame.innerHTML = state.layout === 'free'
        ? `<div class="hb-free-stage" id="hbFreeStage" style="min-height:${Math.max(400, state.freeHeight)}px;margin:0;max-width:none">${renderFreeNodesHtml() || '<div class="hb-empty">Click or drag any of 44 components onto this freeform canvas.</div>'}</div>`
        : `<div class="hb-page" id="hbFlowRoot" style="max-width:${state.page.maxWidth === '100%' ? '100%' : `${Number(state.page.maxWidth) || 1120}px`};min-height:460px">${renderFlowNodesHtml(state.nodes) || '<div class="hb-empty">Click or drag components — or load one of 12 templates above.</div>'}</div>`;
      frame.querySelectorAll('a').forEach((a) => a.addEventListener('click', (e) => e.preventDefault()));
      frame.querySelectorAll('form').forEach((f) => f.addEventListener('submit', (e) => e.preventDefault()));
      frame.querySelectorAll('[data-act]').forEach((b) => {
        b.onclick = (e) => {
          e.stopPropagation();
          const a = b.dataset.act, id = b.dataset.id;
          if (a === 'up') moveNodeByDelta(id, -1); else if (a === 'down') moveNodeByDelta(id, 1);
          else if (a === 'dup') duplicateNode(id); else if (a === 'del') deleteNode(id);
          else { const h = findNode(state.nodes, id); if (h) { pushHistory(); h.node.z = Math.max(1, (h.node.z || 1) + (a === 'front' ? 1 : -1)); renderAll(); } }
        };
      });
      frame.querySelectorAll('[data-inline="text"]').forEach((el) => {
        el.ondblclick = (e) => {
          e.stopPropagation();
          const id = el.closest('[data-node-id],[data-free-id]')?.dataset.nodeId || el.closest('[data-free-id]')?.dataset.freeId;
          const hit = id ? findNode(state.nodes, id) : null; if (!hit) return;
          el.setAttribute('contenteditable', 'true'); el.focus();
          el.onblur = () => { el.removeAttribute('contenteditable'); const v = el.innerText.replace(/\r/g, '').trim(); if (v !== hit.node.props.text) { pushHistory(); hit.node.props.text = v; renderInspector(); updateStatus(); } };
          el.onkeydown = (ke) => { if (ke.key === 'Enter' && !ke.shiftKey && hit.node.type !== 'paragraph') { ke.preventDefault(); el.blur(); } if (ke.key === 'Escape') { el.textContent = hit.node.props.text; el.blur(); } };
        };
      });
      if (state.layout === 'free') wireFreeCanvas(frame); else wireFlowCanvas(frame);
      q('#hbModeFlow').classList.toggle('active', state.layout === 'flow');
      q('#hbModeFree').classList.toggle('active', state.layout === 'free');
      updateStatus();
    }

    function wireFlowCanvas(frame) {
      const root = frame.querySelector('#hbFlowRoot');
      if (root) {
        root.ondragover = (e) => { if (state.dragPayload) e.preventDefault(); };
        root.ondrop = (e) => { if (e.target.closest('[data-node-id],[data-slot-parent]')) return; e.preventDefault(); clearDropMarks(); const r = state.dragPayload; state.dragPayload = null; if (r?.kind === 'new') addComponent(r.type, state.nodes, -1); else if (r?.kind === 'move') moveNodeToTarget(r.id, state.nodes, state.nodes.length); };
      }
      frame.querySelectorAll('[data-slot-parent]').forEach((sl) => {
        sl.onclick = (e) => { e.stopPropagation(); const pid = sl.dataset.slotParent, si = Number(sl.dataset.slotIdx || 0); const h = pid ? findNode(state.nodes, pid) : null; if (h?.node.slots?.[si]) addComponent('card', h.node.slots[si], -1); else addComponent('paragraph', state.nodes, -1); };
        sl.ondragover = (e) => { if (state.dragPayload) { e.preventDefault(); e.stopPropagation(); clearDropMarks(); sl.classList.add('hb-drop-over'); } };
        sl.ondragleave = () => sl.classList.remove('hb-drop-over');
        sl.ondrop = (e) => { e.preventDefault(); e.stopPropagation(); clearDropMarks(); const r = state.dragPayload; state.dragPayload = null; const pid = sl.dataset.slotParent, si = Number(sl.dataset.slotIdx || 0), h = pid ? findNode(state.nodes, pid) : null, tgt = h?.node.slots?.[si] || state.nodes; if (r?.kind === 'new') addComponent(r.type, tgt, -1); else if (r?.kind === 'move') { const s = findNode(state.nodes, r.id); if (s && h && containsId(s.node, pid)) return; moveNodeToTarget(r.id, tgt, tgt.length); } };
      });
      frame.querySelectorAll('[data-node-id]').forEach((el) => {
        const id = el.dataset.nodeId;
        el.onclick = (e) => { e.stopPropagation(); if (state.selectedId !== id) { state.selectedId = id; renderCanvas(); renderInspector(); } };
        el.ondragstart = (e) => { e.stopPropagation(); e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', `move:${id}`); state.dragPayload = { kind: 'move', id }; };
        el.ondragend = () => { state.dragPayload = null; clearDropMarks(); };
        el.ondragover = (e) => { if (!state.dragPayload) return; e.preventDefault(); e.stopPropagation(); clearDropMarks(); el.classList.add((e.clientY - el.getBoundingClientRect().top) > el.getBoundingClientRect().height / 2 ? 'hb-drop-after' : 'hb-drop-before'); };
        el.ondrop = (e) => { if (!state.dragPayload) return; e.preventDefault(); e.stopPropagation(); const after = (e.clientY - el.getBoundingClientRect().top) > el.getBoundingClientRect().height / 2; clearDropMarks(); const r = state.dragPayload; state.dragPayload = null; const t = findNode(state.nodes, id); if (!t) return; const idx = t.idx + (after ? 1 : 0); if (r.kind === 'new') addComponent(r.type, t.list, idx); else if (r.kind === 'move' && r.id !== id) { const s = findNode(state.nodes, r.id); if (s && t.parent && containsId(s.node, t.parent.id)) return; moveNodeToTarget(r.id, t.list, idx); } };
      });
    }

    function wireFreeCanvas(frame) {
      const stage = frame.querySelector('#hbFreeStage'); if (!stage) return;
      stage.onclick = (e) => { if (e.target === stage) { state.selectedId = null; renderCanvas(); renderInspector(); } };
      stage.ondragover = (e) => { if (state.dragPayload?.kind === 'new') e.preventDefault(); };
      stage.ondrop = (e) => {
        if (state.dragPayload?.kind !== 'new') return; e.preventDefault();
        const type = state.dragPayload.type; state.dragPayload = null;
        const rect = stage.getBoundingClientRect(), snap = state.snapGrid || 1;
        const x = Math.max(0, Math.round((e.clientX - rect.left - 80) / snap) * snap), y = Math.max(0, Math.round((e.clientY - rect.top - 24) / snap) * snap);
        pushHistory(); const n = createNode(type, { x, y, z: state.nodes.reduce((m, c) => Math.max(m, c.z || 1), 0) + 1 });
        n.w = Math.min(n.w, Math.max(160, Math.floor(rect.width - x))); state.freeHeight = Math.max(state.freeHeight, y + n.h + 48);
        state.nodes.push(n); state.selectedId = n.id; renderAll();
      };
      stage.querySelectorAll('[data-free-id]').forEach((el) => {
        const id = el.dataset.freeId;
        el.onpointerdown = (e) => {
          if (e.target.closest('[data-act],[data-resize-id],[contenteditable="true"]')) return;
          e.stopPropagation(); const hit = findNode(state.nodes, id); if (!hit) return;
          const node = hit.node;
          if (state.selectedId !== id) { state.selectedId = id; renderInspector(); stage.querySelectorAll('.hb-free-node').forEach((x) => x.classList.toggle('is-selected', x.dataset.freeId === id)); }
          const stageRect = stage.getBoundingClientRect(), sx = e.clientX, sy = e.clientY, ox = node.x, oy = node.y;
          let moved = false; el.setPointerCapture?.(e.pointerId);
          const onM = (me) => {
            const dx = me.clientX - sx, dy = me.clientY - sy;
            if (!moved && Math.hypot(dx, dy) < 3) return;
            if (!moved) { pushHistory(); moved = true; }
            const snap = state.snapGrid || 1;
            node.x = Math.max(0, Math.min(Math.max(0, stageRect.width - 40), Math.round((ox + dx) / snap) * snap));
            node.y = Math.max(0, Math.round((oy + dy) / snap) * snap);
            el.style.left = `${node.x}px`; el.style.top = `${node.y}px`;
            const tag = el.querySelector('.hb-node-tag'); if (tag) tag.textContent = `${node.label} · ${node.x},${node.y}`;
          };
          const onU = () => { window.removeEventListener('pointermove', onM); window.removeEventListener('pointerup', onU); if (moved) { state.freeHeight = Math.max(state.freeHeight, node.y + node.h + 48); stage.style.minHeight = `${state.freeHeight}px`; renderInspector(); updateStatus(); } else renderCanvas(); };
          window.addEventListener('pointermove', onM); window.addEventListener('pointerup', onU);
        };
      });
      stage.querySelectorAll('[data-resize-id]').forEach((hd) => {
        hd.onpointerdown = (e) => {
          e.stopPropagation(); e.preventDefault();
          const hit = findNode(state.nodes, hd.dataset.resizeId); if (!hit) return;
          const node = hit.node, el = hd.closest('[data-free-id]'), sx = e.clientX, sy = e.clientY, ow = node.w, oh = node.h;
          pushHistory();
          const onM = (me) => { const snap = state.snapGrid || 1; node.w = Math.max(60, Math.round((ow + me.clientX - sx) / snap) * snap); node.h = Math.max(30, Math.round((oh + me.clientY - sy) / snap) * snap); el.style.width = `${node.w}px`; el.style.minHeight = `${node.h}px`; };
          const onU = () => { window.removeEventListener('pointermove', onM); window.removeEventListener('pointerup', onU); state.freeHeight = Math.max(state.freeHeight, node.y + node.h + 48); stage.style.minHeight = `${state.freeHeight}px`; renderInspector(); updateStatus(); };
          window.addEventListener('pointermove', onM); window.addEventListener('pointerup', onU);
        };
      });
    }

    function renderInspector() {
      box.querySelectorAll('[data-htab]').forEach((b) => b.classList.toggle('active', b.dataset.htab === state.activeTab));
      const body = q('#hbPanelBody');

      if (state.activeTab === 'layers') {
        const rows = flattenNodes(state.nodes);
        body.innerHTML = `<div class="pro-sec"><div class="pro-sec-head"><span>Outline (${rows.length})</span><button type="button" class="wb-btn" id="hbLayClear" style="font-size:10px">Clear</button></div><div class="hb-layers">${rows.map(({ node, depth }) => `<div class="pro-layer${state.selectedId === node.id ? ' active' : ''}" data-lid="${node.id}" style="padding-left:${7 + depth * 12}px"><span style="width:15px;text-align:center;font-size:12px">${esc(metaOf(node.type).icon)}</span><span class="pro-layer-name">${esc(node.label)}${node.hidden ? ' (off)' : ''}</span><button type="button" class="wb-btn" data-lvis="${node.id}" style="padding:2px 5px;font-size:10px">${node.hidden ? '○' : '●'}</button><button type="button" class="wb-btn" data-ldel="${node.id}" style="padding:2px 5px;font-size:10px">✕</button></div>`).join('') || '<div class="small muted">Canvas is empty.</div>'}</div></div>`;
        body.querySelectorAll('[data-lid]').forEach((r) => { r.onclick = (e) => { if (!e.target.closest('button')) { state.selectedId = r.dataset.lid; renderCanvas(); renderInspector(); } }; });
        body.querySelectorAll('[data-lvis]').forEach((b) => { b.onclick = () => { const h = findNode(state.nodes, b.dataset.lvis); if (h) { pushHistory(); h.node.hidden = !h.node.hidden; renderAll(); } }; });
        body.querySelectorAll('[data-ldel]').forEach((b) => { b.onclick = () => deleteNode(b.dataset.ldel); });
        q('#hbLayClear').onclick = () => { if (!state.nodes.length) return; pushHistory(); state.nodes = []; state.selectedId = null; renderAll(); };
        return;
      }

      if (state.activeTab === 'page') {
        const pg = state.page;
        body.innerHTML = `<div class="pro-sec"><div class="pro-sec-head"><span>Document &amp; SEO Meta</span></div>
            <label class="small">Title<input class="input" data-pg="title" value="${esc(pg.title)}"></label>
            <label class="small">Meta Description<textarea class="textarea" data-pg="desc" rows="2">${esc(pg.desc)}</textarea></label>
            <div class="pro-grid-2"><label class="small">Lang<input class="input" data-pg="lang" value="${esc(pg.lang)}"></label><label class="small">Favicon Emoji<input class="input" data-pg="faviconEmoji" value="${esc(pg.faviconEmoji)}"></label></div>
            <label class="small">OG Title<input class="input" data-pg="ogTitle" placeholder="Share headline" value="${esc(pg.ogTitle)}"></label>
            <label class="small">OG Description<input class="input" data-pg="ogDesc" placeholder="Share summary" value="${esc(pg.ogDesc)}"></label>
            <div class="pro-grid-2"><label class="small">OG Image URL<input class="input" data-pg="ogImage" placeholder="https://…" value="${esc(pg.ogImage)}"></label><label class="small">Theme Color<input class="input" data-pg="themeColor" placeholder="#3554f5" value="${esc(pg.themeColor)}"></label></div>
          </div>
          <div class="pro-sec"><div class="pro-sec-head"><span>Themes (8)</span></div>
            <div class="pro-grid-2">${Object.entries(THEMES).map(([k, t]) => `<button type="button" class="pro-chip" data-theme-pre="${k}">${esc(t.label)}</button>`).join('')}</div>
            <div class="pro-grid-3"><label class="small">Bg<input type="color" data-pg="bg" value="${esc(pg.bg)}" style="width:100%;height:28px"></label><label class="small">Text<input type="color" data-pg="text" value="${esc(pg.text)}" style="width:100%;height:28px"></label><label class="small">Primary<input type="color" data-pg="primary" value="${esc(pg.primary)}" style="width:100%;height:28px"></label></div>
            <label class="small">Default Font<select class="select" data-pg="font">${FONTS.map(([l, v]) => `<option value="${esc(v)}"${pg.font === v ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select></label>
            <div class="pro-grid-2"><label class="small">Max Width<select class="select" data-pg="maxWidth">${[['960', '960 px'], ['1120', '1120 px'], ['1280', '1280 px'], ['100%', 'Full 100%']].map(([v, l]) => `<option value="${v}"${String(pg.maxWidth) === v ? ' selected' : ''}>${l}</option>`).join('')}</select></label><label class="small">Snap Grid<select class="select" id="hbSnapSel">${[1, 8, 16, 24].map((v) => `<option value="${v}"${state.snapGrid === v ? ' selected' : ''}>${v === 1 ? 'Off' : `${v}px`}</option>`).join('')}</select></label></div>
            <label class="check-row"><input type="checkbox" id="hbShowGrid"${state.showGrid ? ' checked' : ''}>Show canvas grid (Free mode)</label>
          </div>
          <div class="pro-sec"><div class="pro-sec-head"><span>Export</span></div>
            <label class="small">CSS Mode<select class="select" data-pg="cssMode"><option value="classes"${pg.cssMode === 'classes' ? ' selected' : ''}>Clean &lt;style&gt; Classes</option><option value="inline"${pg.cssMode === 'inline' ? ' selected' : ''}>Inline style=""</option></select></label>
            <label class="check-row"><input type="checkbox" data-pgb="includeReset"${pg.includeReset ? ' checked' : ''}>Include CSS reset</label>
            <label class="check-row"><input type="checkbox" data-pgb="responsive"${pg.responsive ? ' checked' : ''}>Include mobile @media rules</label>
            <label class="check-row"><input type="checkbox" data-pgb="autoDark"${pg.autoDark ? ' checked' : ''}>Auto prefers-color-scheme dark</label>
            <label class="check-row"><input type="checkbox" data-pgb="minifyCss"${pg.minifyCss ? ' checked' : ''}>Minify exported CSS</label>
            <div class="pro-grid-2"><button type="button" class="btn btn-sm" id="hbExpZip">Export .ZIP</button><button type="button" class="btn btn-sm" id="hbExpJson">Save .JSON</button></div>
            <label class="btn btn-sm" style="justify-content:center">Import .JSON<input type="file" accept=".json,application/json" id="hbImpJson" class="sr-only"></label>
          </div>`;
        body.querySelectorAll('[data-pg]').forEach((i) => i.addEventListener(i.tagName === 'SELECT' ? 'change' : 'input', () => { state.page[i.dataset.pg] = i.value; renderCanvas(); }));
        body.querySelectorAll('[data-pgb]').forEach((i) => { i.onchange = () => { state.page[i.dataset.pgb] = i.checked; renderCanvas(); }; });
        body.querySelectorAll('[data-theme-pre]').forEach((b) => { b.onclick = () => { const th = THEMES[b.dataset.themePre]; if (th) { pushHistory(); Object.assign(state.page, { bg: th.bg, text: th.text, primary: th.primary }); renderAll(); ctx.toast(`Applied ${th.label}`); } }; });
        q('#hbSnapSel').onchange = (e) => { state.snapGrid = Number(e.target.value) || 1; updateStatus(); };
        q('#hbShowGrid').onchange = (e) => { state.showGrid = e.target.checked; renderCanvas(); };
        q('#hbExpZip').onclick = exportZip; q('#hbExpJson').onclick = exportProjectJson;
        q('#hbImpJson').onchange = (e) => { const f = e.target.files?.[0]; if (f) importProjectJson(f); e.target.value = ''; };
        return;
      }

      const hit = state.selectedId ? findNode(state.nodes, state.selectedId) : null;
      if (!hit) { body.innerHTML = `<div class="pro-sec"><div class="small muted">Click any block on the canvas or in Layers to edit.</div><div class="pro-grid-2" style="margin-top:6px"><button type="button" class="btn btn-sm" id="hbQuickAddHero">+ Hero</button><button type="button" class="btn btn-sm" id="hbQuickAddCard">+ Card</button></div></div>`; q('#hbQuickAddHero').onclick = () => addComponent('hero'); q('#hbQuickAddCard').onclick = () => addComponent('card'); return; }
      const n = hit.node;

      if (state.activeTab === 'style') {
        const st = n.style;
        body.innerHTML = `<div class="pro-sec"><div class="pro-sec-head"><span>${esc(n.label)} · Surface</span><button type="button" class="wb-btn" id="hbStReset" style="font-size:10px">Reset</button></div>
            <div class="pro-grid-3"><label class="small">Bg<input type="color" data-st="bg" value="${st.bg || '#ffffff'}" style="width:100%;height:26px"></label><label class="small">Grad 2<input type="color" data-st="bg2" value="${st.bg2 || '#f1f5f9'}" style="width:100%;height:26px"></label><label class="small">Text<input type="color" data-st="color" value="${st.color || state.page.text}" style="width:100%;height:26px"></label></div>
            <div class="pro-grid-2"><button type="button" class="btn btn-sm" id="hbClrBg">Clear Bg</button><button type="button" class="btn btn-sm" id="hbClrGrad">Clear Grad</button></div>
            <div class="pro-sl-row"><span>Opacity</span><input type="range" data-st="opacity" min="10" max="100" value="${st.opacity ?? 100}"><span class="mono">${st.opacity ?? 100}%</span></div>
          </div>
          <div class="pro-sec"><div class="pro-sec-head"><span>Typography</span></div>
            <label class="small">Font<select class="select" data-st="fontFamily"><option value="">Inherit page</option>${FONTS.map(([l, v]) => `<option value="${esc(v)}"${st.fontFamily === v ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select></label>
            <div class="pro-grid-3"><label class="small">Size<input class="input" type="number" data-st="fontSize" value="${esc(st.fontSize)}"></label><label class="small">Weight<select class="select" data-st="fontWeight">${[['', 'Auto'], ['400', '400'], ['500', '500'], ['600', '600'], ['700', '700'], ['800', '800']].map(([v, l]) => `<option value="${v}"${String(st.fontWeight) === v ? ' selected' : ''}>${l}</option>`).join('')}</select></label><label class="small">Line Ht<input class="input" data-st="lineHeight" value="${esc(st.lineHeight)}"></label></div>
            <div class="pro-grid-4">${[['', 'Auto'], ['left', 'L'], ['center', 'C'], ['right', 'R']].map(([v, l]) => `<button type="button" class="pro-chip${st.textAlign === v ? ' active' : ''}" data-align="${v}">${l}</button>`).join('')}</div>
          </div>
          <div class="pro-sec"><div class="pro-sec-head"><span>Box &amp; Effects</span></div>
            <div class="pro-grid-4"><label class="small">PT<input class="input" type="number" data-st="padT" value="${esc(st.padT)}"></label><label class="small">PR<input class="input" type="number" data-st="padR" value="${esc(st.padR)}"></label><label class="small">PB<input class="input" type="number" data-st="padB" value="${esc(st.padB)}"></label><label class="small">PL<input class="input" type="number" data-st="padL" value="${esc(st.padL)}"></label></div>
            <div class="pro-grid-4"><label class="small">MT<input class="input" type="number" data-st="marT" value="${esc(st.marT)}"></label><label class="small">MB<input class="input" type="number" data-st="marB" value="${esc(st.marB)}"></label><label class="small">BW<input class="input" type="number" data-st="borderW" value="${esc(st.borderW)}"></label><label class="small">Rad<input class="input" type="number" data-st="radius" value="${esc(st.radius)}"></label></div>
            <div class="pro-grid-2"><label class="small">Border Col<input type="color" data-st="borderColor" value="${st.borderColor || '#cbd5e1'}" style="width:100%;height:28px"></label><label class="small">Shadow<select class="select" data-st="shadow">${Object.keys(SHADOWS).map((k) => `<option value="${k}"${(st.shadow || 'none') === k ? ' selected' : ''}>${k}</option>`).join('')}</select></label></div>
            <div class="pro-grid-2"><label class="small">Width<input class="input" data-st="width" placeholder="100%/400px" value="${esc(st.width)}"></label><label class="small">Gap px<input class="input" type="number" data-st="gap" value="${esc(st.gap)}"></label></div>
            <label class="small">Custom CSS<textarea class="textarea mono" data-st="customCss" rows="2" placeholder="transform: rotate(-1deg);" style="font-size:11px">${esc(st.customCss)}</textarea></label>
          </div>`;
        body.querySelectorAll('[data-st]').forEach((i) => i.addEventListener(i.tagName === 'SELECT' ? 'change' : 'input', () => { const k = i.dataset.st; st[k] = i.type === 'number' || i.type === 'range' ? (i.value === '' ? '' : Number(i.value)) : i.value; if (k === 'opacity' && i.nextElementSibling) i.nextElementSibling.textContent = `${st[k]}%`; renderCanvas(); }));
        body.querySelectorAll('[data-align]').forEach((b) => { b.onclick = () => { st.textAlign = b.dataset.align; renderAll(); }; });
        q('#hbClrBg').onclick = () => { st.bg = ''; st.bg2 = ''; renderAll(); }; q('#hbClrGrad').onclick = () => { st.bg2 = ''; renderAll(); };
        q('#hbStReset').onclick = () => { pushHistory(); n.style = makeStyle(); renderAll(); };
        return;
      }

      // PROPS TAB
      const p = n.props, fields = [];
      const inp = (k, l, type = 'text', ex = '') => fields.push(`<label class="small">${esc(l)}<input class="input" type="${type}" data-pr="${k}" value="${esc(p[k])}" ${ex}></label>`);
      const ta = (k, l, r = 3, mono = false) => fields.push(`<label class="small">${esc(l)}<textarea class="textarea${mono ? ' mono' : ''}" data-pr="${k}" rows="${r}"${mono ? ' style="font-size:11px"' : ''}>${esc(p[k])}</textarea></label>`);
      const sel = (k, l, opts) => fields.push(`<label class="small">${esc(l)}<select class="select" data-pr="${k}">${opts.map(([v, lb]) => `<option value="${esc(v)}"${String(p[k]) === String(v) ? ' selected' : ''}>${esc(lb)}</option>`).join('')}</select></label>`);
      const chk = (k, l) => fields.push(`<label class="check-row"><input type="checkbox" data-prb="${k}"${p[k] ? ' checked' : ''}>${esc(l)}</label>`);
      const imgPick = (k) => fields.push(`<label class="btn btn-sm" style="justify-content:center">Upload Image (Inline)<input type="file" accept="image/*" class="sr-only" data-img-key="${k}"></label>`);

      if (n.type === 'container') { sel('tag', 'Tag', [['section', '<section>'], ['div', '<div>'], ['article', '<article>'], ['main', '<main>'], ['aside', '<aside>']]); chk('centerContent', 'Center'); fields.push(`<button type="button" class="btn btn-sm btn-yellow" data-add-slot="0">+ Add Child Inside</button>`); }
      else if (n.type === 'columns-2') { sel('ratio', 'Split', [['1fr 1fr', '50/50'], ['2fr 1fr', '67/33'], ['1fr 2fr', '33/67']]); fields.push(`<div class="pro-grid-2"><button type="button" class="btn btn-sm" data-add-slot="0">+ C1</button><button type="button" class="btn btn-sm" data-add-slot="1">+ C2</button></div>`); }
      else if (n.type === 'columns-3') { sel('ratio', 'Split', [['1fr 1fr 1fr', 'Equal'], ['2fr 1fr 1fr', 'Wide L'], ['1fr 2fr 1fr', 'Wide C']]); fields.push(`<div class="pro-grid-3"><button type="button" class="btn btn-sm" data-add-slot="0">+ C1</button><button type="button" class="btn btn-sm" data-add-slot="1">+ C2</button><button type="button" class="btn btn-sm" data-add-slot="2">+ C3</button></div>`); }
      else if (n.type === 'columns-4') { fields.push(`<div class="pro-grid-4">${[0, 1, 2, 3].map((i) => `<button type="button" class="btn btn-sm" data-add-slot="${i}">+C${i + 1}</button>`).join('')}</div>`); }
      else if (n.type === 'flex-bar') { sel('justify', 'Justify', [['flex-start', 'Start'], ['center', 'Center'], ['space-between', 'Between'], ['flex-end', 'End']]); chk('wrap', 'Wrap'); fields.push(`<button type="button" class="btn btn-sm btn-yellow" data-add-slot="0">+ Add Item</button>`); }
      else if (n.type === 'split-hero') { inp('eyebrow', 'Eyebrow'); inp('title', 'Title'); ta('text', 'Copy', 3); inp('btnText', 'Button'); inp('btnHref', 'URL'); inp('imgSrc', 'Image URL'); imgPick('imgSrc'); chk('reverse', 'Image on left'); }
      else if (n.type === 'announcement') { inp('text', 'Message'); inp('ctaText', 'CTA Label'); inp('ctaHref', 'CTA URL'); }
      else if (n.type === 'navbar') { inp('brand', 'Brand'); inp('brandHref', 'Brand URL'); ta('links', 'Links (Label|URL)', 3); inp('ctaText', 'CTA'); inp('ctaHref', 'CTA URL'); chk('sticky', 'Sticky'); }
      else if (n.type === 'hero') { inp('badge', 'Badge'); inp('title', 'Headline'); ta('subtitle', 'Subtitle', 3); inp('btn1Text', 'Btn 1'); inp('btn1Href', 'URL 1'); inp('btn2Text', 'Btn 2'); inp('btn2Href', 'URL 2'); sel('align', 'Align', [['left', 'Left'], ['center', 'Center'], ['right', 'Right']]); }
      else if (n.type === 'logo-cloud') { inp('title', 'Label'); ta('items', 'Logos (one per line)', 4); }
      else if (n.type === 'steps') { inp('heading', 'Heading'); ta('items', 'Steps (Num|Title|Desc)', 4); }
      else if (n.type === 'timeline') { inp('heading', 'Heading'); ta('items', 'Items (When|Title|Desc)', 4); }
      else if (n.type === 'newsletter') { inp('title', 'Title'); inp('desc', 'Subtitle'); inp('placeholder', 'Placeholder'); inp('btnText', 'Button'); inp('action', 'Form Action URL'); }
      else if (n.type === 'cta-banner') { inp('title', 'Title'); inp('desc', 'Subtitle'); inp('btnText', 'Button'); inp('btnHref', 'URL'); }
      else if (n.type === 'heading') { sel('tag', 'Level', ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'].map((t) => [t, t.toUpperCase()])); ta('text', 'Text', 2); }
      else if (n.type === 'paragraph') ta('text', 'Text', 5);
      else if (n.type === 'button') { inp('text', 'Label'); inp('href', 'URL'); sel('variant', 'Variant', [['primary', 'Primary'], ['dark', 'Dark'], ['outline', 'Outline'], ['ghost', 'Ghost']]); sel('size', 'Size', [['sm', 'Sm'], ['md', 'Md'], ['lg', 'Lg']]); chk('newTab', 'New tab'); }
      else if (n.type === 'badge') { inp('text', 'Text'); sel('tone', 'Tone', [['primary', 'Primary'], ['success', 'Success'], ['warning', 'Warning'], ['danger', 'Danger']]); }
      else if (n.type === 'alert') { inp('title', 'Title'); ta('text', 'Message', 3); sel('tone', 'Tone', [['info', 'Info'], ['success', 'Success'], ['warning', 'Warning'], ['danger', 'Danger']]); }
      else if (n.type === 'card') { chk('showImage', 'Show image'); inp('imgSrc', 'Image URL'); imgPick('imgSrc'); inp('eyebrow', 'Eyebrow'); inp('title', 'Title'); ta('text', 'Description', 3); inp('btnText', 'Button'); inp('btnHref', 'URL'); }
      else if (n.type === 'avatar-card') { inp('avatar', 'Avatar URL'); imgPick('avatar'); inp('name', 'Name'); inp('role', 'Role'); ta('bio', 'Bio', 2); }
      else if (n.type === 'rating') { inp('stars', 'Stars (1–5)', 'number', 'min="1" max="5"'); inp('title', 'Headline'); ta('text', 'Review', 3); inp('author', 'Author'); inp('role', 'Role'); }
      else if (n.type === 'image') { inp('src', 'Image URL'); imgPick('src'); inp('alt', 'Alt Text'); inp('caption', 'Caption'); sel('ratio', 'Ratio', [['auto', 'Auto'], ['16/9', '16:9'], ['4/3', '4:3'], ['1/1', '1:1']]); sel('fit', 'Fit', [['cover', 'Cover'], ['contain', 'Contain']]); }
      else if (n.type === 'gallery') { sel('cols', 'Columns', [['2', '2 Col'], ['3', '3 Col'], ['4', '4 Col']]); ta('items', 'Images (URL|Caption)', 4, true); }
      else if (n.type === 'video-embed') { inp('title', 'Title'); inp('caption', 'Caption'); inp('posterSrc', 'Poster URL'); imgPick('posterSrc'); inp('playHref', 'Video URL'); }
      else if (n.type === 'quote') { ta('text', 'Quote', 3); inp('author', 'Author'); inp('role', 'Role'); }
      else if (n.type === 'list') { sel('style', 'Style', [['check', 'Checks'], ['bullet', 'Bullets'], ['number', 'Numbers']]); ta('items', 'Items (1/line)', 5); }
      else if (n.type === 'stats') ta('items', 'Stats (Value|Label)', 4);
      else if (n.type === 'table') { inp('headers', 'Headers (CSV)'); ta('rows', 'Rows (CSV lines)', 4); chk('striped', 'Striped'); }
      else if (n.type === 'compare') { inp('leftTitle', 'Left Title'); ta('leftItems', 'Left Items', 3); inp('rightTitle', 'Right Title'); ta('rightItems', 'Right Items', 3); }
      else if (n.type === 'tabs') ta('items', 'Tabs (Label|Content)', 5);
      else if (n.type === 'code-block') { inp('filename', 'Filename'); inp('lang', 'Language'); ta('code', 'Code', 6, true); }
      else if (n.type === 'breadcrumbs') ta('items', 'Items (Label|URL)', 3);
      else if (n.type === 'social-bar') { sel('align', 'Align', [['left', 'Left'], ['center', 'Center'], ['right', 'Right']]); ta('items', 'Links (icon|Label|URL)', 4); }
      else if (n.type === 'marquee') { inp('text', 'Ticker Text'); inp('speed', 'Duration sec', 'number', 'min="8" max="60"'); }
      else if (n.type === 'pricing') { inp('heading', 'Heading'); fields.push(`<textarea class="textarea mono" id="hbPlansJson" rows="7" style="font-size:10.5px">${esc(JSON.stringify(p.plans, null, 2))}</textarea>`); }
      else if (n.type === 'faq') { inp('heading', 'Heading'); ta('items', 'Q&A (Q|A per line)', 5); }
      else if (n.type === 'progress') { inp('label', 'Label'); inp('value', 'Percent', 'number', 'min="0" max="100"'); inp('barColor', 'Bar Color', 'color', 'style="height:28px"'); chk('showPct', 'Show %'); }
      else if (n.type === 'form') { inp('title', 'Title'); inp('desc', 'Subtitle'); inp('action', 'Action'); sel('method', 'Method', [['POST', 'POST'], ['GET', 'GET']]); chk('showName', 'Name'); chk('showEmail', 'Email'); chk('showPhone', 'Phone'); chk('showMessage', 'Message'); inp('submitText', 'Submit Label'); }
      else if (n.type === 'input') { inp('label', 'Label'); inp('placeholder', 'Placeholder'); sel('inputType', 'Type', ['text', 'email', 'password', 'number', 'tel', 'url', 'date'].map((t) => [t, t])); chk('required', 'Required'); }
      else if (n.type === 'divider') { sel('lineStyle', 'Style', [['solid', 'Solid'], ['dashed', 'Dashed'], ['dotted', 'Dotted']]); inp('thickness', 'Thickness', 'number', 'min="1" max="12"'); inp('color', 'Color', 'color', 'style="height:28px"'); }
      else if (n.type === 'spacer') inp('height', 'Height px', 'number', 'min="4" max="240"');
      else if (n.type === 'footer') { inp('brand', 'Brand'); inp('copy', 'Copyright'); ta('links', 'Links (Label|URL)', 3); }
      else if (n.type === 'custom') { ta('html', 'Custom HTML / SVG', 8, true); fields.push(`<div class="small muted">Scripts are stripped on canvas preview for safety.</div>`); }

      const geoHtml = state.layout === 'free' ? `<div class="pro-sec"><div class="pro-sec-head"><span>Position &amp; Size</span></div><div class="pro-grid-4"><label class="small">X<input class="input" type="number" data-geo="x" value="${Math.round(n.x)}"></label><label class="small">Y<input class="input" type="number" data-geo="y" value="${Math.round(n.y)}"></label><label class="small">W<input class="input" type="number" data-geo="w" value="${Math.round(n.w)}"></label><label class="small">H<input class="input" type="number" data-geo="h" value="${Math.round(n.h)}"></label></div><label class="small">Z-Index<input class="input" type="number" data-geo="z" value="${Number(n.z || 1)}"></label></div>` : '';

      body.innerHTML = `<div class="pro-sec"><div class="pro-sec-head"><span>${esc(metaOf(n.type).icon)} ${esc(n.label)}</span><button type="button" class="wb-btn" id="hbSaveSnip" title="Save as reusable snippet" style="font-size:10px">★ Snippet</button></div>
        <label class="small">Layer Name<input class="input" id="hbLblInp" value="${esc(n.label)}"></label>
        <div class="pro-grid-4"><button type="button" class="btn btn-sm" id="hbActUp">↑</button><button type="button" class="btn btn-sm" id="hbActDown">↓</button><button type="button" class="btn btn-sm" id="hbActDup">⧉</button><button type="button" class="btn btn-sm btn-danger" id="hbActDel">✕</button></div>
      </div>${geoHtml}<div class="pro-sec"><div class="pro-sec-head"><span>Content</span></div>${fields.join('')}</div>`;

      q('#hbLblInp').oninput = (e) => { n.label = e.target.value; renderCanvas(); };
      q('#hbActUp').onclick = () => moveNodeByDelta(n.id, -1); q('#hbActDown').onclick = () => moveNodeByDelta(n.id, 1);
      q('#hbActDup').onclick = () => duplicateNode(n.id); q('#hbActDel').onclick = () => deleteNode(n.id);
      q('#hbSaveSnip').onclick = () => {
        const list = loadList(SNIPPETS_KEY);
        list.unshift({ name: n.label || n.type, node: clone(n) });
        saveList(SNIPPETS_KEY, list.slice(0, 16)); renderPalette(); ctx.toast(`Saved "${n.label}" to palette snippets`);
      };
      body.querySelectorAll('[data-pr]').forEach((el) => el.addEventListener(el.tagName === 'SELECT' ? 'change' : 'input', () => { p[el.dataset.pr] = el.type === 'number' ? Number(el.value) : el.value; renderCanvas(); }));
      body.querySelectorAll('[data-prb]').forEach((cb) => { cb.onchange = () => { p[cb.dataset.prb] = cb.checked; renderCanvas(); }; });
      body.querySelectorAll('[data-geo]').forEach((gi) => { gi.oninput = () => { n[gi.dataset.geo] = Number(gi.value) || 0; renderCanvas(); }; });
      body.querySelectorAll('[data-add-slot]').forEach((b) => { b.onclick = () => { const si = Number(b.dataset.addSlot); if (n.slots?.[si]) addComponent(n.type === 'flex-bar' ? 'button' : 'card', n.slots[si], -1); }; });
      body.querySelectorAll('[data-img-key]').forEach((fi) => { fi.onchange = (e) => { const f = e.target.files?.[0]; if (!f) return; const r = new FileReader(); r.onload = () => { pushHistory(); p[fi.dataset.imgKey] = String(r.result); renderAll(); ctx.toast(`Embedded ${f.name}`); }; r.readAsDataURL(f); }; });
      const plansTa = q('#hbPlansJson');
      if (plansTa) plansTa.oninput = () => { try { const parsed = JSON.parse(plansTa.value); if (Array.isArray(parsed)) { p.plans = parsed; renderCanvas(); plansTa.style.borderColor = ''; } } catch { plansTa.style.borderColor = '#dc2626'; } };
    }

    const renderAll = () => { renderPalette(); renderCanvas(); renderInspector(); updateUndoBtns(); };
    const slugify = (s) => String(s || 'page').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'page';
    const exportHtmlFile = () => ctx.downloadText(compileExport(state, 'single').singleHtml, `${slugify(state.page.title)}.html`, 'text/html;charset=utf-8');
    const exportZip = async () => {
      if (typeof JSZip === 'undefined') return exportHtmlFile();
      const { linkedHtml, css } = compileExport(state, 'linked');
      const z = new JSZip(); z.file('index.html', linkedHtml); z.file('styles.css', css);
      ctx.downloadBlob(await z.generateAsync({ type: 'blob' }), `${slugify(state.page.title)}-site.zip`);
    };
    const exportProjectJson = () => ctx.downloadText(JSON.stringify({ app: 'iSmartUtilityKit HTML Page Builder', version: 2, layout: state.layout, freeHeight: state.freeHeight, page: state.page, nodes: state.nodes, draftName: state.draftName }, null, 2), `${slugify(state.page.title)}.hb.json`, 'application/json');
    const importProjectJson = async (file) => {
      try {
        const d = JSON.parse(await file.text()); if (!Array.isArray(d.nodes) || !d.page) throw new Error('Invalid JSON');
        pushHistory(); state.layout = d.layout === 'free' ? 'free' : 'flow'; state.freeHeight = Number(d.freeHeight) || 680;
        Object.assign(state.page, d.page); state.nodes = d.nodes; state.selectedId = d.nodes[0]?.id || null; renderAll(); ctx.toast(`Loaded ${file.name}`);
      } catch (e) { ctx.toast('Import failed: ' + e.message); }
    };
    const openModal = (html) => {
      const bg = document.createElement('div'); bg.className = 'pro-modal-bg';
      bg.innerHTML = `<div class="pro-modal" style="width:min(920px,96vw)">${html}</div>`;
      bg.onclick = (e) => { if (e.target === bg) bg.remove(); };
      document.body.appendChild(bg); bg.querySelector('[data-close]')?.addEventListener('click', () => bg.remove()); return bg;
    };
    const openPreviewModal = () => {
      const { singleHtml } = compileExport(state, 'single');
      const m = openModal(`<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap"><strong>Live Sandboxed Preview — ${esc(state.page.title)}</strong><div class="toolbar" style="gap:6px"><div class="hb-seg"><button type="button" data-pvp="100%" class="active">Desktop</button><button type="button" data-pvp="768px">Tablet</button><button type="button" data-pvp="375px">Mobile</button></div><button type="button" class="btn btn-sm btn-yellow" id="hbPvDl">Export .html</button><button type="button" class="btn btn-sm" data-close>Close</button></div></div><div style="background:#e2e8f0;padding:12px;border-radius:10px;display:flex;justify-content:center"><iframe id="hbPvFrame" sandbox="" style="width:100%;height:66vh;border:1px solid #94a3b8;border-radius:8px;background:#fff;transition:width .18s"></iframe></div>`);
      const ifr = m.querySelector('#hbPvFrame'); ifr.srcdoc = singleHtml;
      m.querySelector('#hbPvDl').onclick = exportHtmlFile;
      m.querySelectorAll('[data-pvp]').forEach((b) => { b.onclick = () => { m.querySelectorAll('[data-pvp]').forEach((x) => x.classList.toggle('active', x === b)); ifr.style.width = b.dataset.pvp; }; });
    };
    const openCodeModal = () => {
      const out = compileExport(state, 'single'); let tab = 'single';
      const m = openModal(`<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap"><strong>Exported Source Code</strong><div class="toolbar" style="gap:6px"><button type="button" class="btn btn-sm" id="hbCodeCopy">Copy</button><button type="button" class="btn btn-sm btn-yellow" id="hbCodeDl">Download .html</button><button type="button" class="btn btn-sm" data-close>Close</button></div></div><div class="toolbar" style="gap:6px"><button type="button" class="pro-chip active" data-ctab="single">Single HTML (${(out.singleHtml.length / 1024).toFixed(1)} KB)</button><button type="button" class="pro-chip" data-ctab="body">Body HTML</button><button type="button" class="pro-chip" data-ctab="css">CSS (${(out.css.length / 1024).toFixed(1)} KB)</button></div><pre class="code-out mono" id="hbCodePre" style="max-height:58vh;overflow:auto;font-size:11.5px;white-space:pre"></pre>`);
      const show = () => { m.querySelector('#hbCodePre').textContent = tab === 'body' ? out.bodyOnly : tab === 'css' ? out.css : out.singleHtml; m.querySelectorAll('[data-ctab]').forEach((b) => b.classList.toggle('active', b.dataset.ctab === tab)); };
      m.querySelectorAll('[data-ctab]').forEach((b) => { b.onclick = () => { tab = b.dataset.ctab; show(); }; });
      m.querySelector('#hbCodeCopy').onclick = () => { navigator.clipboard?.writeText(m.querySelector('#hbCodePre').textContent); ctx.toast('Copied code'); };
      m.querySelector('#hbCodeDl').onclick = exportHtmlFile; show();
    };
    const openDraftsModal = () => {
      const m = openModal(`<div style="display:flex;justify-content:space-between;align-items:center"><strong>Saved Drafts</strong><button type="button" class="btn btn-sm" data-close>Close</button></div><div class="toolbar" style="gap:6px"><input class="input" id="hbDrName" value="${esc(state.draftName)}" style="flex:1"><button type="button" class="btn btn-sm btn-yellow" id="hbDrSave">Save Current</button></div><div id="hbDrList" style="display:flex;flex-direction:column;gap:6px;max-height:46vh;overflow-y:auto"></div>`);
      const draw = () => {
        const list = loadList(DRAFTS_KEY);
        m.querySelector('#hbDrList').innerHTML = list.map((d, i) => `<div class="ws-row" style="gap:8px"><div style="flex:1"><strong>${esc(d.name)}</strong><div class="small muted">${esc(d.layout)} · ${d.count} blocks · ${new Date(d.ts).toLocaleString()}</div></div><button type="button" class="btn btn-sm" data-drload="${i}">Load</button><button type="button" class="btn btn-sm btn-danger" data-drdel="${i}">Delete</button></div>`).join('') || '<div class="empty-striped">No saved drafts yet.</div>';
        m.querySelectorAll('[data-drload]').forEach((b) => { b.onclick = () => { const d = loadList(DRAFTS_KEY)[Number(b.dataset.drload)]; if (!d) return; pushHistory(); state.layout = d.layout; state.freeHeight = d.freeHeight || 680; state.page = d.page; state.nodes = d.nodes; state.draftName = d.name; state.selectedId = null; renderAll(); m.remove(); ctx.toast(`Loaded "${d.name}"`); }; });
        m.querySelectorAll('[data-drdel]').forEach((b) => { b.onclick = () => { const a = loadList(DRAFTS_KEY); a.splice(Number(b.dataset.drdel), 1); saveList(DRAFTS_KEY, a); draw(); }; });
      };
      m.querySelector('#hbDrSave').onclick = () => { const name = (m.querySelector('#hbDrName').value || 'Untitled Draft').trim(); state.draftName = name; const a = loadList(DRAFTS_KEY); a.unshift({ name, ts: Date.now(), layout: state.layout, freeHeight: state.freeHeight, page: clone(state.page), nodes: clone(state.nodes), count: flattenNodes(state.nodes).length }); saveList(DRAFTS_KEY, a.slice(0, 20)); draw(); ctx.toast(`Saved "${name}"`); };
      draw();
    };

    const switchLayout = (mode) => {
      if (state.layout === mode) return; pushHistory();
      if (mode === 'free') { let y = 28; state.nodes.forEach((n, i) => { if (n.y === 48 && n.x === 48) { n.x = 32; n.y = y; n.w = Math.min(760, Math.max(220, n.w)); n.z = i + 1; y += Math.max(68, n.h) + 18; } }); state.freeHeight = Math.max(580, y + 40); }
      state.layout = mode; renderAll();
    };

    q('#hbModeFlow').onclick = () => switchLayout('flow');
    q('#hbModeFree').onclick = () => switchLayout('free');
    box.querySelectorAll('[data-vp]').forEach((b) => { b.onclick = () => { state.viewport = b.dataset.vp; box.querySelectorAll('[data-vp]').forEach((x) => x.classList.toggle('active', x === b)); renderCanvas(); }; });
    q('#hbPalSearch').oninput = (e) => { state.paletteQuery = e.target.value; renderPalette(); };
    q('#hbTplSel').onchange = (e) => {
      const k = e.target.value; e.target.value = ''; if (!k) return;
      pushHistory(); const tpl = makeTemplate(k);
      state.layout = tpl.layout; state.freeHeight = tpl.freeHeight;
      Object.assign(state.page, { title: tpl.page.title, bg: tpl.page.bg, text: tpl.page.text, primary: tpl.page.primary, maxWidth: tpl.page.maxWidth || 1120 });
      state.nodes = tpl.nodes; state.selectedId = tpl.nodes[0]?.id || null; renderAll(); ctx.toast(`Loaded ${k} template`);
    };
    q('#hbUndo').onclick = () => { if (!state.history.length) return; state.future.push(snapState()); restoreSnapshot(state.history.pop()); };
    q('#hbRedo').onclick = () => { if (!state.future.length) return; state.history.push(snapState()); restoreSnapshot(state.future.pop()); };
    q('#hbToEditor').onclick = () => {
      const { singleHtml } = compileExport(state, 'single');
      ctx.sendTo('html-editor', { html: singleHtml, name: `${slugify(state.page.title)}.html` }, 'Opened generated HTML in HTML File Editor');
    };
    const shellEl = q('.hb-shell');
    const toggleExpand = (force) => { const next = typeof force === 'boolean' ? force : !shellEl.classList.contains('is-expanded'); shellEl.classList.toggle('is-expanded', next); q('#hbExpandBtn').textContent = next ? '⤢ Exit Full' : '⛶ Expand'; };
    q('#hbExpandBtn').onclick = () => toggleExpand();
    q('#hbDraftsBtn').onclick = openDraftsModal; q('#hbPreviewBtn').onclick = openPreviewModal; q('#hbCodeBtn').onclick = openCodeModal; q('#hbExportBtn').onclick = exportHtmlFile;
    box.querySelectorAll('[data-htab]').forEach((b) => { b.onclick = () => { state.activeTab = b.dataset.htab; renderInspector(); }; });

    const onKey = (e) => {
      if (!box.isConnected) { document.removeEventListener('keydown', onKey); return; }
      if (e.key === 'Escape' && shellEl.classList.contains('is-expanded') && !document.querySelector('.pro-modal-bg')) { toggleExpand(false); return; }
      const ae = document.activeElement; if (ae && (/INPUT|TEXTAREA|SELECT/.test(ae.tagName) || ae.isContentEditable)) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) { e.preventDefault(); q('#hbUndo')?.click(); }
      else if ((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === 'y' || (e.shiftKey && e.key.toLowerCase() === 'z'))) { e.preventDefault(); q('#hbRedo')?.click(); }
      else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd' && state.selectedId) { e.preventDefault(); duplicateNode(state.selectedId); }
      else if (e.key === 'Delete' && state.selectedId) { e.preventDefault(); deleteNode(state.selectedId); }
    };
    document.addEventListener('keydown', onKey);
    renderAll();
  };
})();
