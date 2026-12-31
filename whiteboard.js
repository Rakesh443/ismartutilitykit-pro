/* iSmartUtilityKit v3.1 — Shared Vector Canvas Engine (window.ISK_BOARD v2)
   Powers separate studios: Whiteboard, Visio & Flowchart, Retro/Sticky Board, Org Chart, Visual Mind Map, and Media Recorder overlay. */
(() => {
  'use strict';
  const T = (window.PK_TOOLS = window.PK_TOOLS || {});

  const STICKY_COLORS = ['#fef08a', '#bbf7d0', '#fbcfe8', '#bfdbfe', '#ddd6fe', '#fed7aa'];
  const PALETTE_DOTS = ['#1e293b', '#3554f5', '#0f766e', '#16a34a', '#ca8a04', '#dc2626', '#7c3aed', '#dbeafe', '#fef08a', '#bbf7d0', '#fbcfe8', '#fed7aa'];
  const STICKERS = ['👍', '❤️', '🔥', '✅', '⚠️', '⭐', '💡', '🚀'];

  const STENCILS = [
    // Flowchart & Basic
    { id: 'rect', label: 'Process', group: 'flow', title: 'Rectangle / Process Step' },
    { id: 'round', label: 'Card', group: 'flow', title: 'Rounded Card / Action' },
    { id: 'pill', label: 'Start/End', group: 'flow', title: 'Terminator Pill (Start / End)' },
    { id: 'diamond', label: '◇ Decision', group: 'flow', title: 'Decision Diamond (Yes/No)' },
    { id: 'para', label: '▱ I/O', group: 'flow', title: 'Input / Output Parallelogram' },
    { id: 'document', label: 'Document', group: 'flow', title: 'Document (wavy bottom)' },
    { id: 'delay', label: 'Delay', group: 'flow', title: 'Delay / Wait (D-shape)' },
    { id: 'note', label: 'Note', group: 'flow', title: 'Folded-Corner Annotation Note' },
    { id: 'frame', label: 'Swimlane', group: 'flow', title: 'Swimlane / Container Frame' },
    // Architecture & Shapes
    { id: 'cylinder', label: 'Database', group: 'arch', title: 'Database Cylinder' },
    { id: 'server', label: 'Server', group: 'arch', title: 'Server / Compute Rack' },
    { id: 'queue', label: 'Queue', group: 'arch', title: 'Message Queue / Bus' },
    { id: 'cloud', label: 'Cloud', group: 'arch', title: 'Cloud / External Network' },
    { id: 'actor', label: 'User', group: 'arch', title: 'User / Actor' },
    { id: 'hex', label: '⬡ Service', group: 'arch', title: 'Hexagon / API Gateway / Prep' },
    { id: 'ellipse', label: 'Oval', group: 'arch', title: 'Circle / Ellipse / State' },
    { id: 'triangle', label: '△ Triangle', group: 'arch', title: 'Triangle' },
    { id: 'bubble', label: 'Callout', group: 'arch', title: 'Speech Bubble / Callout' },
    { id: 'star', label: '★ Star', group: 'arch', title: 'Star / Highlight' }
  ];

  const uid = () => 'o' + Math.random().toString(36).slice(2, 9);
  const clone = (x) => JSON.parse(JSON.stringify(x));
  const fmtTime = (ts) => {
    try { return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }); }
    catch { return ''; }
  };
  const fmtShortDate = (ts) => {
    try { return new Date(ts).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }); }
    catch { return ''; }
  };

  function buildTemplate(name) {
    const mk = (type, x, y, w, h, text, fill, stroke, extra = {}) => ({
      id: uid(), type, x, y, w, h, text, fill, stroke, sw: 2, dash: 'solid', op: 1, ...extra
    });
    const cn = (fromId, fromPort, toId, toPort, route = 'elbow', arrow = 'end', stroke = '#334155', text = '', dash = 'solid', sw = 2) => ({
      id: uid(), type: 'conn', fromId, fromPort, toId, toPort, route, arrow, stroke, sw, dash, text
    });

    if (name === 'flowchart') {
      const a = mk('pill', 340, 36, 175, 52, 'Start Request', '#bbf7d0', '#166534');
      const b = mk('rect', 330, 128, 195, 64, 'Validate Input\n& Auth Token', '#dbeafe', '#1d4ed8');
      const c = mk('diamond', 335, 232, 185, 96, 'Valid?', '#fef08a', '#a16207');
      const d = mk('cylinder', 600, 236, 155, 86, 'Save to DB', '#e0e7ff', '#4338ca');
      const e = mk('round', 100, 248, 160, 64, 'Return 400 Error', '#fecaca', '#b91c1c');
      const f = mk('document', 595, 366, 165, 72, 'Generate Receipt\n(PDF / 200 OK)', '#bbf7d0', '#166534');
      return [
        a, b, c, d, e, f,
        cn(a.id, 'b', b.id, 't'),
        cn(b.id, 'b', c.id, 't'),
        cn(c.id, 'r', d.id, 'l', 'elbow', 'end', '#16a34a', 'Yes'),
        cn(c.id, 'l', e.id, 'r', 'elbow', 'end', '#dc2626', 'No'),
        cn(d.id, 'b', f.id, 't')
      ];
    }
    if (name === 'architecture') {
      const f1 = mk('frame', 250, 36, 620, 410, 'Cloud VPC / Production', '#f8fafc', '#94a3b8', { sw: 1.5, dash: 'dashed' });
      const u = mk('actor', 60, 170, 96, 118, 'End User\n(Web/App)', '#dbeafe', '#1d4ed8');
      const gw = mk('hex', 280, 185, 145, 76, 'API\nGateway', '#dbeafe', '#1d4ed8');
      const s1 = mk('server', 475, 88, 155, 82, 'Auth Service\n(JWT/OAuth)', '#e0e7ff', '#4338ca');
      const s2 = mk('server', 475, 222, 155, 82, 'Core Worker\n(Node / Go)', '#bbf7d0', '#15803d');
      const q = mk('queue', 475, 342, 155, 62, 'Event Queue', '#fef08a', '#a16207');
      const db = mk('cylinder', 695, 218, 130, 90, 'Postgres\nPrimary', '#fbcfe8', '#be185d');
      const cl = mk('cloud', 688, 76, 145, 92, 'Redis Cache\n/ CDN', '#fed7aa', '#c2410c');
      return [
        f1, u, gw, s1, s2, q, db, cl,
        cn(u.id, 'r', gw.id, 'l', 'straight', 'both', '#334155', 'HTTPS'),
        cn(gw.id, 'r', s1.id, 'l', 'elbow', 'end', '#4338ca'),
        cn(gw.id, 'r', s2.id, 'l', 'elbow', 'end', '#15803d'),
        cn(s2.id, 'r', db.id, 'l', 'straight', 'end', '#be185d', 'SQL'),
        cn(s2.id, 't', cl.id, 'b', 'elbow', 'both', '#c2410c', '', 'dashed'),
        cn(s2.id, 'b', q.id, 't', 'straight', 'end', '#a16207', 'Async')
      ];
    }
    if (name === 'microservices') {
      const u = mk('pill', 40, 200, 140, 56, 'Client App', '#fef08a', '#a16207');
      const gw = mk('hex', 235, 192, 135, 72, 'Edge Proxy', '#dbeafe', '#1d4ed8');
      const ord = mk('server', 440, 75, 150, 76, 'Order API', '#bbf7d0', '#166534');
      const pay = mk('server', 440, 190, 150, 76, 'Payments', '#fbcfe8', '#be185d');
      const ntf = mk('server', 440, 310, 150, 76, 'Notifier', '#ddd6fe', '#6d28d9');
      const bus = mk('queue', 660, 198, 175, 62, 'Kafka / SQS Bus', '#fef08a', '#a16207');
      const db = mk('cylinder', 680, 68, 135, 86, 'Orders DB', '#e0e7ff', '#4338ca');
      return [
        u, gw, ord, pay, ntf, bus, db,
        cn(u.id, 'r', gw.id, 'l', 'straight'),
        cn(gw.id, 'r', ord.id, 'l'), cn(gw.id, 'r', pay.id, 'l'),
        cn(ord.id, 'r', db.id, 'l', 'straight'),
        cn(ord.id, 'r', bus.id, 't', 'elbow', 'end', '#a16207', 'emit'),
        cn(pay.id, 'r', bus.id, 'l', 'straight', 'end', '#be185d'),
        cn(bus.id, 'b', ntf.id, 'r', 'elbow', 'end', '#6d28d9', 'sub')
      ];
    }
    if (name === 'checkout') {
      const f1 = mk('frame', 36, 36, 860, 128, 'CUSTOMER', '#f8fafc', '#64748b', { sw: 1.5, dash: 'dashed' });
      const f2 = mk('frame', 36, 180, 860, 140, 'CHECKOUT API', '#eff6ff', '#3b82f6', { sw: 1.5, dash: 'dashed' });
      const f3 = mk('frame', 36, 336, 860, 130, 'PAYMENT & FULFILLMENT', '#f0fdf4', '#16a34a', { sw: 1.5, dash: 'dashed' });
      const c1 = mk('pill', 75, 78, 145, 50, 'Add to Cart', '#fef08a', '#a16207');
      const c2 = mk('para', 270, 74, 175, 58, 'Enter UPI / Card', '#dbeafe', '#1d4ed8');
      const a1 = mk('rect', 275, 220, 165, 62, 'Validate Stock\n& Taxes (GST)', '#dbeafe', '#1d4ed8');
      const a2 = mk('diamond', 500, 204, 155, 92, 'Paid?', '#fef08a', '#a16207');
      const p1 = mk('rect', 495, 372, 165, 62, 'Capture Payment\n& Save Invoice', '#bbf7d0', '#166534');
      const p2 = mk('document', 710, 368, 155, 70, 'Send Receipt', '#bbf7d0', '#166534');
      const err = mk('round', 710, 220, 150, 62, 'Retry Prompt', '#fecaca', '#dc2626');
      return [
        f1, f2, f3, c1, c2, a1, a2, p1, p2, err,
        cn(c1.id, 'r', c2.id, 'l', 'straight'),
        cn(c2.id, 'b', a1.id, 't'),
        cn(a1.id, 'r', a2.id, 'l', 'straight'),
        cn(a2.id, 'b', p1.id, 't', 'straight', 'end', '#16a34a', 'Yes'),
        cn(a2.id, 'r', err.id, 'l', 'straight', 'end', '#dc2626', 'No'),
        cn(p1.id, 'r', p2.id, 'l', 'straight')
      ];
    }
    if (name === 'er') {
      const cust = mk('rect', 70, 90, 210, 175, 'CUSTOMERS\n────────────\nPK id : uuid\nname : text\nemail : text\ngstin : text', '#dbeafe', '#1d4ed8');
      const ord = mk('rect', 360, 80, 220, 195, 'ORDERS\n────────────\nPK id : uuid\nFK customer_id\ntotal : numeric\nstatus : text\ncreated_at : ts', '#fef08a', '#a16207');
      const item = mk('rect', 660, 90, 210, 175, 'ORDER_ITEMS\n────────────\nPK id : uuid\nFK order_id\nsku : text\nqty : int\nprice : numeric', '#bbf7d0', '#166534');
      return [
        cust, ord, item,
        cn(cust.id, 'r', ord.id, 'l', 'straight', 'end', '#1d4ed8', '1 : N'),
        cn(ord.id, 'r', item.id, 'l', 'straight', 'end', '#166534', '1 : N')
      ];
    }
    if (name === 'swimlane') {
      return [
        mk('frame', 40, 36, 860, 130, 'REQUESTER', '#f8fafc', '#64748b', { sw: 1.5, dash: 'dashed' }),
        mk('frame', 40, 180, 860, 130, 'REVIEWER / APPROVER', '#fefce8', '#ca8a04', { sw: 1.5, dash: 'dashed' }),
        mk('frame', 40, 324, 860, 130, 'OPERATIONS / SYSTEM', '#f0fdf4', '#16a34a', { sw: 1.5, dash: 'dashed' }),
        mk('note', 690, 48, 190, 88, 'Double-click any\nswimlane or box\nto rename it.', '#fef9c3', '#ca8a04')
      ];
    }
    if (name === 'brainstorm') {
      return [
        mk('text', 50, 30, 320, 44, '💡 Brainstorm Session', 'transparent', '#1e293b', { sw: 4.5 }),
        mk('sticky', 60, 100, 185, 130, 'Core Goal:\nShip faster with\nzero complexity', '#fef08a', '#ca8a04', { sw: 1 }),
        mk('sticky', 275, 100, 185, 130, 'User Pain:\nHard to find Save\n& Draft versions', '#fbcfe8', '#db2777', { sw: 1 }),
        mk('sticky', 490, 100, 185, 130, 'Quick Win:\nSplit Whiteboard\n& Visio tools', '#bbf7d0', '#16a34a', { sw: 1 }),
        mk('sticky', 705, 100, 185, 130, 'Next Idea:\nAuto-save drafts\n+ 2× HD PNG', '#bfdbfe', '#2563eb', { sw: 1 }),
        mk('sticky', 165, 270, 195, 125, 'Question:\nExport full SVG\nwith arrows?', '#ddd6fe', '#7c3aed', { sw: 1 }),
        mk('sticky', 400, 270, 195, 125, 'Action:\nAdd Import Merge\nfor JSON files', '#fed7aa', '#ea580c', { sw: 1 })
      ];
    }
    if (name === 'standup') {
      return [
        mk('frame', 40, 40, 275, 410, 'YESTERDAY', '#f1f5f9', '#64748b'),
        mk('frame', 335, 40, 275, 410, 'TODAY', '#fefce8', '#ca8a04'),
        mk('frame', 630, 40, 275, 410, 'BLOCKERS', '#fef2f2', '#dc2626'),
        mk('sticky', 62, 92, 230, 110, 'Completed API Tester\nREST + SOAP 1.1/1.2', '#bbf7d0', '#16a34a', { sw: 1 }),
        mk('sticky', 357, 92, 230, 110, 'Separate Whiteboard,\nVisio & Mind Map', '#fef08a', '#ca8a04', { sw: 1 }),
        mk('sticky', 652, 92, 230, 110, 'None — ready for QA!', '#fecaca', '#dc2626', { sw: 1 })
      ];
    }
    if (name === 'lesson') {
      const a = mk('round', 60, 80, 210, 74, '1. Concept\nVisual intuition', '#dbeafe', '#1d4ed8');
      const b = mk('round', 340, 80, 210, 74, '2. Example\nWorked walkthrough', '#fef08a', '#ca8a04');
      const c = mk('round', 620, 80, 210, 74, '3. Practice\nTry it live', '#bbf7d0', '#166534');
      const n = mk('note', 60, 210, 770, 180, 'Sketch notes below using Pen or Highlighter during audio recording…', '#fdfcf9', '#94a3b8', { dash: 'dashed' });
      return [a, b, c, n, cn(a.id, 'r', b.id, 'l', 'straight'), cn(b.id, 'r', c.id, 'l', 'straight')];
    }
    if (name === 'swot') {
      return [
        mk('frame', 35, 30, 430, 215, 'STRENGTHS', '#f0fdf4', '#16a34a'),
        mk('frame', 485, 30, 430, 215, 'WEAKNESSES', '#fef2f2', '#dc2626'),
        mk('frame', 35, 265, 430, 215, 'OPPORTUNITIES', '#eff6ff', '#2563eb'),
        mk('frame', 485, 265, 430, 215, 'THREATS', '#fff7ed', '#ea580c'),
        mk('sticky', 60, 75, 180, 120, '100% offline\nZero uploads\nInstant load', '#bbf7d0', '#16a34a', { sw: 1 }),
        mk('sticky', 510, 75, 180, 120, 'Mobile browser\nscreen API limit', '#fecaca', '#dc2626', { sw: 1 }),
        mk('sticky', 60, 310, 180, 120, 'Separate focused\nvisual studios', '#bfdbfe', '#2563eb', { sw: 1 }),
        mk('sticky', 510, 310, 180, 120, 'Heavy cloud\nSaaS suites', '#fed7aa', '#ea580c', { sw: 1 })
      ];
    }
    if (name === 'retro') {
      return [
        mk('frame', 35, 35, 285, 430, 'WENT WELL', '#f0fdf4', '#16a34a'),
        mk('frame', 340, 35, 285, 430, 'TO IMPROVE', '#fefce8', '#ca8a04'),
        mk('frame', 645, 35, 285, 430, 'ACTION ITEMS', '#eff6ff', '#2563eb'),
        mk('sticky', 58, 88, 238, 110, 'API Tester shipped\nwith SOAP & WSDL', '#bbf7d0', '#16a34a', { sw: 1 }),
        mk('sticky', 363, 88, 238, 110, 'Add Save & Drafts\nversion recovery', '#fef08a', '#ca8a04', { sw: 1 }),
        mk('sticky', 668, 88, 238, 110, 'Add 2× HD PNG &\nfull SVG export', '#bfdbfe', '#2563eb', { sw: 1 })
      ];
    }
    if (name === 'eisenhower') {
      return [
        mk('frame', 40, 35, 425, 210, 'DO NOW (Urgent & Important)', '#fef2f2', '#dc2626'),
        mk('frame', 485, 35, 425, 210, 'SCHEDULE (Important, Not Urgent)', '#eff6ff', '#2563eb'),
        mk('frame', 40, 265, 425, 210, 'DELEGATE (Urgent, Not Important)', '#fefce8', '#ca8a04'),
        mk('frame', 485, 265, 425, 210, 'ELIMINATE (Neither)', '#f1f5f9', '#64748b'),
        mk('sticky', 65, 82, 175, 110, 'Fix critical bugs\n& customer issues', '#fecaca', '#dc2626', { sw: 1 }),
        mk('sticky', 510, 82, 175, 110, 'Plan Q1 roadmap\n& architecture', '#bfdbfe', '#2563eb', { sw: 1 })
      ];
    }
    if (name === 'kanban') {
      return [
        mk('frame', 35, 35, 280, 420, 'TO DO', '#f1f5f9', '#64748b'),
        mk('frame', 335, 35, 280, 420, 'IN PROGRESS', '#fefce8', '#ca8a04'),
        mk('frame', 635, 35, 280, 420, 'DONE', '#f0fdf4', '#16a34a'),
        mk('sticky', 55, 85, 240, 110, 'Add team feedback\nto backlog', '#fef08a', '#ca8a04', { sw: 1 }),
        mk('sticky', 355, 85, 240, 110, 'Polish SVG export\n& Drafts drawer', '#fbcfe8', '#db2777', { sw: 1 }),
        mk('sticky', 655, 85, 240, 110, 'Build dedicated\nVisio studio ✓', '#bbf7d0', '#16a34a', { sw: 1 })
      ];
    }
    if (name === 'empathy') {
      return [
        mk('frame', 40, 35, 425, 180, 'SAYS', '#fefce8', '#ca8a04'),
        mk('frame', 485, 35, 425, 180, 'THINKS', '#eff6ff', '#2563eb'),
        mk('frame', 40, 235, 425, 180, 'DOES', '#f0fdf4', '#16a34a'),
        mk('frame', 485, 235, 425, 180, 'FEELS', '#fdf2f8', '#db2777'),
        mk('ellipse', 390, 165, 170, 120, 'Target\nUser', '#1e293b', '#0f172a', { tc: '#ffffff' })
      ];
    }
    if (name === 'journey') {
      const stages = ['Discover', 'Compare', 'Sign Up', 'Use Daily', 'Share'];
      const cols = ['#dbeafe', '#ddd6fe', '#fef08a', '#bbf7d0', '#fed7aa'];
      const frames = stages.map((st, i) => mk('frame', 24 + i * 184, 40, 172, 410, `${i + 1}. ${st}`, '#f8fafc', '#64748b'));
      const cards = stages.map((st, i) => mk('sticky', 38 + i * 184, 95, 144, 115, `${st}\ntouchpoint…`, cols[i], '#475569', { sw: 1 }));
      return [...frames, ...cards];
    }
    if (name === 'startup' || name === 'org') {
      const ceo = mk('round', 380, 40, 190, 64, 'Founder / CEO\nExecutive', '#1e293b', '#0f172a', { tc: '#ffffff' });
      const e = mk('round', 80, 165, 180, 62, 'Engineering Lead\nTech', '#dbeafe', '#1d4ed8');
      const p = mk('round', 385, 165, 180, 62, 'Product & Design\nUX / Roadmap', '#fef08a', '#ca8a04');
      const g = mk('round', 690, 165, 180, 62, 'Growth & Ops\nSales / Support', '#bbf7d0', '#15803d');
      const e1 = mk('round', 25, 295, 138, 56, 'Frontend Eng', '#eff6ff', '#3b82f6');
      const e2 = mk('round', 180, 295, 138, 56, 'Backend Eng', '#eff6ff', '#3b82f6');
      const p1 = mk('round', 405, 295, 140, 56, 'UI/UX Designer', '#fefce8', '#ca8a04');
      const g1 = mk('round', 710, 295, 140, 56, 'Customer Success', '#f0fdf4', '#16a34a');
      return [
        ceo, e, p, g, e1, e2, p1, g1,
        cn(ceo.id, 'b', e.id, 't'), cn(ceo.id, 'b', p.id, 't'), cn(ceo.id, 'b', g.id, 't'),
        cn(e.id, 'b', e1.id, 't'), cn(e.id, 'b', e2.id, 't'),
        cn(p.id, 'b', p1.id, 't'), cn(g.id, 'b', g1.id, 't')
      ];
    }
    if (name === 'department') {
      const vp = mk('round', 380, 40, 190, 64, 'VP Engineering', '#1e293b', '#0f172a', { tc: '#ffffff' });
      const m1 = mk('round', 140, 165, 190, 62, 'Platform Manager', '#dbeafe', '#1d4ed8');
      const m2 = mk('round', 620, 165, 190, 62, 'Product Eng Manager', '#bbf7d0', '#15803d');
      const s1 = mk('round', 45, 295, 150, 56, 'SRE / Infra', '#e0e7ff', '#4338ca');
      const s2 = mk('round', 225, 295, 150, 56, 'Security Eng', '#e0e7ff', '#4338ca');
      const s3 = mk('round', 535, 295, 150, 56, 'Web Squad', '#f0fdf4', '#16a34a');
      const s4 = mk('round', 715, 295, 150, 56, 'Mobile Squad', '#f0fdf4', '#16a34a');
      return [
        vp, m1, m2, s1, s2, s3, s4,
        cn(vp.id, 'b', m1.id, 't'), cn(vp.id, 'b', m2.id, 't'),
        cn(m1.id, 'b', s1.id, 't'), cn(m1.id, 'b', s2.id, 't'),
        cn(m2.id, 'b', s3.id, 't'), cn(m2.id, 'b', s4.id, 't')
      ];
    }
    if (name === 'squad') {
      const pm = mk('round', 380, 45, 190, 62, 'Product Manager\n(Outcome Owner)', '#fef08a', '#a16207');
      const tl = mk('round', 120, 175, 170, 58, 'Tech Lead', '#dbeafe', '#1d4ed8');
      const ux = mk('round', 390, 175, 170, 58, 'Product Designer', '#fbcfe8', '#be185d');
      const qa = mk('round', 660, 175, 170, 58, 'QA Engineer', '#bbf7d0', '#166534');
      return [pm, tl, ux, qa, cn(pm.id, 'b', tl.id, 't'), cn(pm.id, 'b', ux.id, 't'), cn(pm.id, 'b', qa.id, 't')];
    }
    if (name === 'mindmap' || name === 'mindmap_launch') {
      const c = mk('pill', 370, 210, 200, 68, 'Product Launch\n2026', '#3554f5', '#1e3a8a', { tc: '#ffffff' });
      const b1 = mk('round', 90, 85, 185, 58, 'Marketing & SEO', '#fef08a', '#ca8a04');
      const b2 = mk('round', 90, 335, 185, 58, 'Privacy & Docs', '#bbf7d0', '#15803d');
      const b3 = mk('round', 670, 85, 185, 58, 'Pricing & Sales', '#fbcfe8', '#be185d');
      const b4 = mk('round', 670, 335, 185, 58, 'Engineering QA', '#ddd6fe', '#6d28d9');
      const b1a = mk('note', 15, 175, 155, 48, 'Launch blog post', '#fef9c3', '#ca8a04');
      const b3a = mk('note', 770, 175, 155, 48, 'Demo video', '#fce7f3', '#be185d');
      return [
        c, b1, b2, b3, b4, b1a, b3a,
        cn(c.id, 'l', b1.id, 'r', 'curve', 'none', '#ca8a04', '', 'solid', 3),
        cn(c.id, 'l', b2.id, 'r', 'curve', 'none', '#15803d', '', 'solid', 3),
        cn(c.id, 'r', b3.id, 'l', 'curve', 'none', '#be185d', '', 'solid', 3),
        cn(c.id, 'r', b4.id, 'l', 'curve', 'none', '#6d28d9', '', 'solid', 3),
        cn(b1.id, 'b', b1a.id, 't', 'curve', 'none', '#ca8a04', '', 'solid', 2),
        cn(b3.id, 'b', b3a.id, 't', 'curve', 'none', '#be185d', '', 'solid', 2)
      ];
    }
    if (name === 'mindmap_study') {
      const c = mk('pill', 370, 210, 195, 66, 'System Design\nNotes', '#1e293b', '#0f172a', { tc: '#ffffff' });
      const a = mk('round', 100, 95, 170, 56, 'Caching (Redis)', '#dbeafe', '#1d4ed8');
      const b = mk('round', 100, 325, 170, 56, 'Load Balancing', '#bbf7d0', '#166534');
      const d = mk('round', 670, 95, 170, 56, 'Databases / SQL', '#fed7aa', '#c2410c');
      const e = mk('round', 670, 325, 170, 56, 'Queues / Async', '#ddd6fe', '#6d28d9');
      return [
        c, a, b, d, e,
        cn(c.id, 'l', a.id, 'r', 'curve', 'none', '#1d4ed8', '', 'solid', 3),
        cn(c.id, 'l', b.id, 'r', 'curve', 'none', '#166534', '', 'solid', 3),
        cn(c.id, 'r', d.id, 'l', 'curve', 'none', '#c2410c', '', 'solid', 3),
        cn(c.id, 'r', e.id, 'l', 'curve', 'none', '#6d28d9', '', 'solid', 3)
      ];
    }
    if (name === 'mindmap_plan') {
      const c = mk('pill', 375, 210, 190, 66, 'Quarterly Plan', '#0f766e', '#115e59', { tc: '#ffffff' });
      const a = mk('round', 100, 95, 170, 56, 'Month 1: Build', '#fef08a', '#ca8a04');
      const b = mk('round', 670, 95, 170, 56, 'Month 2: Test', '#dbeafe', '#1d4ed8');
      const d = mk('round', 385, 365, 170, 56, 'Month 3: Launch', '#bbf7d0', '#166534');
      return [
        c, a, b, d,
        cn(c.id, 'l', a.id, 'r', 'curve', 'none', '#ca8a04', '', 'solid', 3),
        cn(c.id, 'r', b.id, 'l', 'curve', 'none', '#1d4ed8', '', 'solid', 3),
        cn(c.id, 'b', d.id, 't', 'curve', 'none', '#166534', '', 'solid', 3)
      ];
    }
    return [];
  }

  const MODE_CONFIG = {
    whiteboard: {
      label: 'Whiteboard',
      storeKey: 'isk_vs_whiteboard_v2',
      legacyKey: 'isk_wb_boards_v1',
      defaultName: 'Untitled Whiteboard',
      defaultBg: 'dots',
      defaultStyle: 'sketchy',
      defaultTpl: 'brainstorm',
      defaultTool: 'pen',
      connRoute: 'curve',
      connArrow: 'end',
      templates: [
        ['blank', 'Blank Canvas'],
        ['brainstorm', 'Brainstorm Session'],
        ['standup', 'Daily Standup'],
        ['lesson', 'Lesson / Explain']
      ]
    },
    visio: {
      label: 'Visio Diagram',
      storeKey: 'isk_vs_visio_v2',
      defaultName: 'Untitled Flowchart',
      defaultBg: 'grid',
      defaultStyle: 'clean',
      defaultTpl: 'flowchart',
      defaultTool: 'select',
      connRoute: 'elbow',
      connArrow: 'end',
      templates: [
        ['flowchart', 'Business Flowchart'],
        ['architecture', 'Cloud Architecture'],
        ['microservices', 'Microservices + Queue'],
        ['checkout', 'Swimlane Checkout'],
        ['er', 'ER Database Model'],
        ['swimlane', 'Blank Swimlanes'],
        ['blank', 'Blank Diagram']
      ]
    },
    sticky: {
      label: 'Sticky Board',
      storeKey: 'isk_vs_sticky_v2',
      defaultName: 'Team Retro Board',
      defaultBg: 'dots',
      defaultStyle: 'clean',
      defaultTpl: 'retro',
      defaultTool: 'select',
      connRoute: 'straight',
      connArrow: 'end',
      templates: [
        ['retro', 'Sprint Retro'],
        ['swot', 'SWOT Matrix'],
        ['eisenhower', 'Eisenhower Priority'],
        ['kanban', 'Sticky Kanban'],
        ['empathy', 'Empathy Map'],
        ['journey', 'User Journey'],
        ['blank', 'Blank Board']
      ]
    },
    org: {
      label: 'Org Chart',
      storeKey: 'isk_vs_org_v2',
      defaultName: 'Company Org Chart',
      defaultBg: 'dots',
      defaultStyle: 'clean',
      defaultTpl: 'startup',
      defaultTool: 'select',
      connRoute: 'elbow',
      connArrow: 'end',
      templates: [
        ['startup', 'Startup Team'],
        ['department', 'Engineering Dept'],
        ['squad', 'Product Squad'],
        ['blank', 'Blank Org Chart']
      ]
    },
    mindmap: {
      label: 'Mind Map',
      storeKey: 'isk_vs_mindmap_v2',
      defaultName: 'Product Mind Map',
      defaultBg: 'plain',
      defaultStyle: 'clean',
      defaultTpl: 'mindmap_launch',
      defaultTool: 'select',
      connRoute: 'curve',
      connArrow: 'none',
      templates: [
        ['mindmap_launch', 'Product Launch'],
        ['mindmap_study', 'Study Notes'],
        ['mindmap_plan', 'Quarterly Plan'],
        ['blank', 'Blank Mind Map']
      ]
    }
  };

  function portPos(obj, port) {
    const cx = obj.x + obj.w / 2, cy = obj.y + obj.h / 2;
    if (port === 't') return { x: cx, y: obj.y };
    if (port === 'b') return { x: cx, y: obj.y + obj.h };
    if (port === 'l') return { x: obj.x, y: cy };
    if (port === 'r') return { x: obj.x + obj.w, y: cy };
    return { x: cx, y: cy };
  }

  function nearestPort(obj, px, py) {
    let best = 'r', bd = 1e9;
    for (const p of ['t', 'r', 'b', 'l']) {
      const pt = portPos(obj, p);
      const d = Math.hypot(pt.x - px, pt.y - py);
      if (d < bd) { bd = d; best = p; }
    }
    return best;
  }

  function distToSeg(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1, dy = y2 - y1;
    const l2 = dx * dx + dy * dy;
    if (l2 === 0) return Math.hypot(px - x1, py - y1);
    const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / l2));
    return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
  }

  function isDarkHex(bg) {
    return bg === 'blueprint' || bg === 'chalkboard';
  }

  // Pure SVG geometry serializer covering ALL 19 Visio stencils, connectors + arrowheads, paths, text & images
  function svgEscape(s) {
    return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function exportSvgString(objects, W, H, bgMode) {
    const bgCol = bgMode === 'blueprint' ? '#0f172a' : (bgMode === 'chalkboard' ? '#1c2b22' : (bgMode === 'plain' ? '#ffffff' : '#fdfcf9'));
    const defs = [
      `<marker id="iskArw" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse"><path d="M 0 0 L 10 5 L 0 10 z" fill="context-stroke"/></marker>`,
      `<marker id="iskArwDark" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse"><path d="M 0 0 L 10 5 L 0 10 z" fill="#334155"/></marker>`
    ];
    const dashAttr = (d) => d === 'dashed' ? ' stroke-dasharray="8 5"' : (d === 'dotted' ? ' stroke-dasharray="2.5 4.5"' : '');
    const getPts = (c) => {
      const a = c.fromId ? objects.find((x) => x.id === c.fromId) : null;
      const b = c.toId ? objects.find((x) => x.id === c.toId) : null;
      const p1 = a ? portPos(a, c.fromPort || 'r') : { x: c.x1 || 0, y: c.y1 || 0 };
      const p2 = b ? portPos(b, c.toPort || 'l') : { x: c.x2 || 0, y: c.y2 || 0 };
      return { p1, p2 };
    };
    const parts = [`<rect width="${W}" height="${H}" fill="${bgCol}"/>`];
    for (const o of objects) {
      const op = o.op !== undefined && o.op !== 1 ? ` opacity="${o.op}"` : '';
      if (o.type === 'path' && o.pts?.length) {
        parts.push(`<polyline fill="none" stroke="${svgEscape(o.stroke || '#3554f5')}" stroke-width="${o.sw || 3}" stroke-linecap="round" stroke-linejoin="round" opacity="${o.highlighter ? 0.36 : (o.op ?? 1)}" points="${o.pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')}"/>`);
      } else if (o.type === 'conn') {
        const { p1, p2 } = getPts(o);
        const mx = (p1.x + p2.x) / 2, my = (p1.y + p2.y) / 2;
        let dStr = '';
        if (o.route === 'straight') dStr = `M${p1.x.toFixed(1)},${p1.y.toFixed(1)} L${p2.x.toFixed(1)},${p2.y.toFixed(1)}`;
        else if (o.route === 'curve') dStr = `M${p1.x.toFixed(1)},${p1.y.toFixed(1)} C${mx.toFixed(1)},${p1.y.toFixed(1)} ${mx.toFixed(1)},${p2.y.toFixed(1)} ${p2.x.toFixed(1)},${p2.y.toFixed(1)}`;
        else {
          const horiz = o.fromPort === 'l' || o.fromPort === 'r' || (!o.fromPort && Math.abs(p2.x - p1.x) >= Math.abs(p2.y - p1.y));
          dStr = horiz
            ? `M${p1.x.toFixed(1)},${p1.y.toFixed(1)} L${mx.toFixed(1)},${p1.y.toFixed(1)} L${mx.toFixed(1)},${p2.y.toFixed(1)} L${p2.x.toFixed(1)},${p2.y.toFixed(1)}`
            : `M${p1.x.toFixed(1)},${p1.y.toFixed(1)} L${p1.x.toFixed(1)},${my.toFixed(1)} L${p2.x.toFixed(1)},${my.toFixed(1)} L${p2.x.toFixed(1)},${p2.y.toFixed(1)}`;
        }
        const mEnd = (o.arrow === 'end' || o.arrow === 'both') ? ' marker-end="url(#iskArwDark)"' : '';
        const mStart = o.arrow === 'both' ? ' marker-start="url(#iskArwDark)"' : '';
        parts.push(`<path d="${dStr}" fill="none" stroke="${svgEscape(o.stroke || '#334155')}" stroke-width="${o.sw || 2}"${dashAttr(o.dash)}${mStart}${mEnd}/>`);
        if (o.text) parts.push(`<rect x="${mx - Math.max(24, o.text.length * 4 + 8)}" y="${my - 10}" width="${Math.max(48, o.text.length * 8 + 16)}" height="20" rx="4" fill="#fff"/><text x="${mx}" y="${my + 4}" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="700" font-size="11" fill="${svgEscape(o.stroke || '#334155')}">${svgEscape(o.text)}</text>`);
      } else if (o.type === 'image' && o.src) {
        parts.push(`<image href="${svgEscape(o.src)}" x="${o.x}" y="${o.y}" width="${o.w}" height="${o.h}"${op}/>`);
      } else if (o.type === 'text' || o.type === 'sticker') {
        const fs = o.type === 'sticker' ? Math.max(28, Math.round(o.h * 0.72)) : Math.max(13, Math.round((o.sw || 3) * 4.5));
        const tc = o.stroke || (isDarkHex(bgMode) ? '#f8fafc' : '#0f172a');
        const lines = String(o.text || '').split('\n');
        parts.push(...lines.map((ln, i) => `<text x="${o.type === 'sticker' ? o.x + o.w / 2 : o.x + 6}" y="${o.y + (o.type === 'sticker' ? o.h / 2 + fs * 0.3 : 20 + i * (fs + 5))}" text-anchor="${o.type === 'sticker' ? 'middle' : 'start'}" font-family="system-ui,sans-serif" font-weight="700" font-size="${fs}" fill="${svgEscape(tc)}"${op}>${svgEscape(ln)}</text>`));
      } else {
        const { x, y, w, h, type } = o;
        const cx = x + w / 2, cy = y + h / 2;
        const fl = svgEscape(o.fill || '#dbeafe');
        const st = svgEscape(o.stroke || '#334155');
        const swv = o.sw || 2;
        const dA = dashAttr(o.dash);
        if (type === 'ellipse') parts.push(`<ellipse cx="${cx}" cy="${cy}" rx="${w / 2}" ry="${h / 2}" fill="${fl}" stroke="${st}" stroke-width="${swv}"${dA}${op}/>`);
        else if (type === 'diamond') parts.push(`<polygon points="${cx},${y} ${x + w},${cy} ${cx},${y + h} ${x},${cy}" fill="${fl}" stroke="${st}" stroke-width="${swv}"${dA}${op}/>`);
        else if (type === 'para') { const sk = Math.min(24, w * 0.18); parts.push(`<polygon points="${x + sk},${y} ${x + w},${y} ${x + w - sk},${y + h} ${x},${y + h}" fill="${fl}" stroke="${st}" stroke-width="${swv}"${dA}${op}/>`); }
        else if (type === 'triangle') parts.push(`<polygon points="${cx},${y} ${x + w},${y + h} ${x},${y + h}" fill="${fl}" stroke="${st}" stroke-width="${swv}"${dA}${op}/>`);
        else if (type === 'hex') { const q = Math.min(22, w * 0.22); parts.push(`<polygon points="${x + q},${y} ${x + w - q},${y} ${x + w},${cy} ${x + w - q},${y + h} ${x + q},${y + h} ${x},${cy}" fill="${fl}" stroke="${st}" stroke-width="${swv}"${dA}${op}/>`); }
        else if (type === 'cloud') {
          const d = `M${x + w * 0.24},${y + h * 0.78} C${x + w * 0.02},${y + h * 0.78} ${x + w * 0.02},${y + h * 0.44} ${x + w * 0.22},${y + h * 0.42} C${x + w * 0.24},${y + h * 0.14} ${x + w * 0.52},${y + h * 0.08} ${x + w * 0.62},${y + h * 0.26} C${x + w * 0.8},${y + h * 0.16} ${x + w * 0.96},${y + h * 0.34} ${x + w * 0.88},${y + h * 0.52} C${x + w * 0.98},${y + h * 0.68} ${x + w * 0.88},${y + h * 0.78} ${x + w * 0.74},${y + h * 0.78} Z`;
          parts.push(`<path d="${d}" fill="${fl}" stroke="${st}" stroke-width="${swv}"${dA}${op}/>`);
        } else if (type === 'cylinder') {
          const ry = Math.min(14, h * 0.18);
          parts.push(`<path d="M${x},${y + ry} L${x},${y + h - ry} A${w / 2},${ry} 0 0 0 ${x + w},${y + h - ry} L${x + w},${y + ry} Z" fill="${fl}" stroke="${st}" stroke-width="${swv}"${op}/><ellipse cx="${cx}" cy="${y + ry}" rx="${w / 2}" ry="${ry}" fill="${fl}" stroke="${st}" stroke-width="${swv}"${op}/>`);
        } else if (type === 'document') {
          const wv = Math.min(14, h * 0.2);
          parts.push(`<path d="M${x},${y} L${x + w},${y} L${x + w},${y + h - wv} Q${x + w * 0.75},${y + h - wv * 2} ${cx},${y + h - wv} T${x},${y + h - wv} Z" fill="${fl}" stroke="${st}" stroke-width="${swv}"${dA}${op}/>`);
        } else if (type === 'delay') {
          const r = Math.min(h / 2, w * 0.48);
          parts.push(`<path d="M${x},${y} L${x + w - r},${y} A${r},${h / 2} 0 0 1 ${x + w - r},${y + h} L${x},${y + h} Z" fill="${fl}" stroke="${st}" stroke-width="${swv}"${dA}${op}/>`);
        } else if (type === 'note') {
          const f = 18;
          parts.push(`<polygon points="${x},${y} ${x + w - f},${y} ${x + w},${y + f} ${x + w},${y + h} ${x},${y + h}" fill="${fl}" stroke="${st}" stroke-width="${swv}"${op}/><polyline points="${x + w - f},${y} ${x + w - f},${y + f} ${x + w},${y + f}" fill="none" stroke="${st}" stroke-width="${swv}"/>`);
        } else if (type === 'queue') {
          const r = Math.min(14, w * 0.16);
          parts.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fl}" stroke="${st}" stroke-width="${swv}"${op}/><line x1="${x + r * 1.4}" y1="${y}" x2="${x + r * 1.4}" y2="${y + h}" stroke="${st}" stroke-width="${swv}"/><line x1="${x + w - r * 1.4}" y1="${y}" x2="${x + w - r * 1.4}" y2="${y + h}" stroke="${st}" stroke-width="${swv}"/>`);
        } else if (type === 'server') {
          parts.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="${fl}" stroke="${st}" stroke-width="${swv}"${op}/><line x1="${x}" y1="${y + 18}" x2="${x + w}" y2="${y + 18}" stroke="${st}" stroke-width="1.2"/><circle cx="${x + 12}" cy="${y + 9}" r="3" fill="${st}"/><circle cx="${x + 22}" cy="${y + 9}" r="3" fill="#16a34a"/>`);
        } else if (type === 'actor') {
          const r = Math.min(14, w * 0.16);
          parts.push(`<circle cx="${cx}" cy="${y + r + 4}" r="${r}" fill="${fl}" stroke="${st}" stroke-width="${swv}"/><line x1="${cx}" y1="${y + r * 2 + 4}" x2="${cx}" y2="${y + h * 0.56}" stroke="${st}" stroke-width="${swv}"/><line x1="${cx - 22}" y1="${y + r * 2 + 16}" x2="${cx + 22}" y2="${y + r * 2 + 16}" stroke="${st}" stroke-width="${swv}"/><line x1="${cx}" y1="${y + h * 0.56}" x2="${cx - 18}" y2="${y + h * 0.78}" stroke="${st}" stroke-width="${swv}"/><line x1="${cx}" y1="${y + h * 0.56}" x2="${cx + 18}" y2="${y + h * 0.78}" stroke="${st}" stroke-width="${swv}"/>`);
        } else if (type === 'star') {
          const pts = [];
          for (let i = 0; i < 10; i++) {
            const a = -Math.PI / 2 + (i * Math.PI) / 5, k = i % 2 === 0 ? 1 : 0.46;
            pts.push(`${(cx + Math.cos(a) * (w / 2) * k).toFixed(1)},${(cy + Math.sin(a) * (h / 2) * k).toFixed(1)}`);
          }
          parts.push(`<polygon points="${pts.join(' ')}" fill="${fl}" stroke="${st}" stroke-width="${swv}"${op}/>`);
        } else if (type === 'bubble') {
          parts.push(`<rect x="${x}" y="${y}" width="${w}" height="${h * 0.82}" rx="12" fill="${fl}" stroke="${st}" stroke-width="${swv}"${op}/><polygon points="${x + w * 0.26},${y + h * 0.82} ${x + w * 0.18},${y + h} ${x + w * 0.42},${y + h * 0.82}" fill="${fl}" stroke="${st}" stroke-width="${swv}"/>`);
        } else {
          const rx = type === 'round' ? 14 : (type === 'pill' ? h / 2 : 0);
          parts.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fl}" stroke="${st}" stroke-width="${swv}"${dA}${op}/>`);
        }
        if (o.text) {
          const tc = o.tc || (o.fill === '#1e293b' || o.fill === '#3554f5' || o.fill === '#0f766e' ? '#ffffff' : '#0f172a');
          const lines = String(o.text).split('\n');
          if (type === 'frame') {
            parts.push(`<text x="${x + 12}" y="${y + 20}" font-family="system-ui,sans-serif" font-weight="800" font-size="11" fill="${st}">${svgEscape(String(o.text).toUpperCase())}</text>`);
          } else {
            const baseY = type === 'actor' ? y + h * 0.88 : (cy - ((lines.length - 1) * 16) / 2);
            parts.push(...lines.map((ln, i) => `<text x="${type === 'sticky' ? x + 12 : cx}" y="${baseY + i * 16}" text-anchor="${type === 'sticky' ? 'start' : 'middle'}" dominant-baseline="middle" font-family="system-ui,sans-serif" font-weight="700" font-size="12.5" fill="${svgEscape(tc)}">${svgEscape(ln)}</text>`));
          }
        }
      }
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs>${defs.join('')}</defs>${parts.join('')}</svg>`;
  }

  function mount(container, ctx, opts = {}) {
    const compact = !!opts.compact;
    const mode = opts.mode || 'whiteboard';
    const cfg = MODE_CONFIG[mode] || MODE_CONFIG.whiteboard;
    const storageKey = compact ? '' : (opts.storageKey || cfg.storeKey);
    const W = opts.width || (compact ? 760 : 1020);
    const H = opts.height || (compact ? 420 : 560);

    let objects = opts.initialObjects ? clone(opts.initialObjects) : [];
    let docTitle = cfg.defaultName;
    let activeBg = opts.bg || cfg.defaultBg;
    let styleMode = opts.styleMode || cfg.defaultStyle;
    let savedDocs = [];
    let draftVersions = [];
    let activeDocId = 'doc_default';
    let lastSavedAt = 0;
    let lastDraftAt = 0;
    let dirty = false;
    let draftTimer = null;

    let undoStack = [];
    let redoStack = [];
    let clipboardObj = null;
    let tool = compact ? 'pen' : cfg.defaultTool;
    let selectedId = null;
    let snap = true;
    let zoom = 1, panX = 0, panY = 0;
    let penColor = '#3554f5', fillColor = '#dbeafe', sw = 2.5, dash = 'solid';
    let connRoute = cfg.connRoute || 'elbow', connArrow = cfg.connArrow || 'end';
    let stickyIdx = 0;
    let spawnOffset = 0;
    let dragState = null;
    let hoverPort = null;
    let imgCache = new Map();
    let overlayTransparent = false;
    let focusMode = false;
    let draftsOpen = false;
    let draftsTab = 'saved'; // 'saved' | 'revisions'
    let exportOpen = false;
    let importOpen = false;
    let shortcutsOpen = false;

    const persistStore = () => {
      if (!storageKey) return;
      try {
        localStorage.setItem(storageKey, JSON.stringify({
          activeDocId,
          docs: savedDocs,
          drafts: draftVersions.slice(0, 12)
        }));
      } catch {}
    };

    const loadStore = () => {
      if (!storageKey) return;
      let raw = null;
      try { raw = JSON.parse(localStorage.getItem(storageKey) || 'null'); } catch {}
      if (!raw || !Array.isArray(raw.docs) || !raw.docs.length) {
        // Migrate legacy v1 whiteboard boards once
        if (cfg.legacyKey) {
          try {
            const old = JSON.parse(localStorage.getItem(cfg.legacyKey) || '[]');
            if (Array.isArray(old) && old.length) {
              savedDocs = old.map((b, i) => ({
                id: b.id || uid(),
                name: b.name || `Board ${i + 1}`,
                bg: b.bg || cfg.defaultBg,
                styleMode: b.styleMode || cfg.defaultStyle,
                objects: Array.isArray(b.objects) ? b.objects : [],
                updatedAt: Date.now(),
                savedAt: Date.now()
              }));
            }
          } catch {}
        }
        if (!savedDocs.length) {
          savedDocs = [{
            id: uid(), name: cfg.defaultName, bg: cfg.defaultBg, styleMode: cfg.defaultStyle,
            objects: opts.initialObjects ? clone(opts.initialObjects) : buildTemplate(cfg.defaultTpl),
            updatedAt: Date.now(), savedAt: Date.now()
          }];
        }
        activeDocId = savedDocs[0].id;
        draftVersions = [];
        persistStore();
      } else {
        savedDocs = raw.docs;
        draftVersions = Array.isArray(raw.drafts) ? raw.drafts : [];
        activeDocId = savedDocs.some((d) => d.id === raw.activeDocId) ? raw.activeDocId : savedDocs[0].id;
      }
      const cur = savedDocs.find((d) => d.id === activeDocId) || savedDocs[0];
      docTitle = cur.name;
      activeBg = opts.bg || cur.bg || cfg.defaultBg;
      styleMode = cur.styleMode || cfg.defaultStyle;
      objects = opts.initialObjects ? clone(opts.initialObjects) : clone(cur.objects || []);
      lastSavedAt = cur.savedAt || Date.now();
      lastDraftAt = cur.updatedAt || Date.now();
    };
    const clampObjPos = (x, y, w = 80, h = 40) => {
      const maxX = Math.max(8, W - Math.min(w, W) - 8);
      const maxY = Math.max(8, H - Math.min(h, H) - 8);
      return {
        x: Math.max(8, Math.min(maxX, x)),
        y: Math.max(8, Math.min(maxY, y))
      };
    };
    const rescueOffCanvas = () => {
      let moved = 0;
      objects.forEach((o) => {
        if (o.type === 'conn' || o.type === 'path' || o.x === undefined || o.y === undefined) return;
        const c = clampObjPos(o.x, o.y, o.w || 80, o.h || 40);
        if (Math.abs(c.x - o.x) > 0.5 || Math.abs(c.y - o.y) > 0.5) {
          o.x = c.x; o.y = c.y; moved++;
        }
      });
      return moved;
    };
    loadStore();
    rescueOffCanvas();

    const scheduleAutoDraft = () => {
      if (!storageKey) return;
      dirty = true;
      updateSaveBadge();
      clearTimeout(draftTimer);
      draftTimer = setTimeout(() => {
        const cur = savedDocs.find((d) => d.id === activeDocId);
        if (cur) {
          cur.name = docTitle; cur.bg = activeBg; cur.styleMode = styleMode;
          cur.objects = clone(objects); cur.updatedAt = Date.now();
          lastDraftAt = cur.updatedAt;
          persistStore();
          updateSaveBadge();
        }
      }, 600);
    };

    const saveNamedDoc = (silent = false) => {
      if (!storageKey) return;
      const now = Date.now();
      const cur = savedDocs.find((d) => d.id === activeDocId);
      if (cur) {
        cur.name = docTitle.trim() || cfg.defaultName;
        cur.bg = activeBg; cur.styleMode = styleMode; cur.objects = clone(objects);
        cur.updatedAt = now; cur.savedAt = now;
      } else {
        activeDocId = uid();
        savedDocs.unshift({ id: activeDocId, name: docTitle.trim() || cfg.defaultName, bg: activeBg, styleMode, objects: clone(objects), updatedAt: now, savedAt: now });
      }
      lastSavedAt = now; lastDraftAt = now; dirty = false;
      persistStore(); updateSaveBadge(); renderPopPanels();
      if (!silent) ctx.toast(`Saved "${docTitle.trim() || cfg.defaultName}"`);
    };

    const saveSnapshotDraft = (label = '') => {
      if (!storageKey) return;
      draftVersions.unshift({
        id: uid(),
        docName: label || `${docTitle} (draft)`,
        savedAt: Date.now(),
        bg: activeBg, styleMode, objects: clone(objects)
      });
      draftVersions = draftVersions.slice(0, 12);
      persistStore(); updateDraftCount(); renderPopPanels();
      ctx.toast('Saved draft snapshot');
    };

    const pushUndo = () => {
      undoStack.push(clone(objects));
      if (undoStack.length > 60) undoStack.shift();
      redoStack.length = 0;
      syncUndoBtns();
    };

    const wbId = 'wb_' + Math.random().toString(36).slice(2, 7);

    // Mode-specific quick-add bar
    const buildQuickPaletteHtml = () => {
      if (mode === 'sticky') {
        return `<span class="small muted" style="font-weight:700">Sticky Pad:</span>
          ${STICKY_COLORS.map((c, i) => `<button type="button" class="wb-sticky-dot" data-add-sticky="${c}" title="Add ${['Yellow','Green','Pink','Blue','Lavender','Orange'][i]} Sticky" style="background:${c}">+</button>`).join('')}
          <button type="button" class="wb-chip" data-add-shape="frame">+ Zone / Frame</button>
          <span class="small muted" style="font-weight:700;margin-left:6px">Stickers:</span>
          ${STICKERS.map((em) => `<button type="button" class="wb-chip" data-add-sticker="${em}" title="Add ${em}">${em}</button>`).join('')}`;
      }
      if (mode === 'org') {
        return `<span class="small muted" style="font-weight:700">Add Role:</span>
          <button type="button" class="wb-chip" data-add-role="exec" style="background:#1e293b;color:#fff">+ Executive</button>
          <button type="button" class="wb-chip" data-add-role="mgr" style="background:#dbeafe;color:#1e3a8a">+ Manager / Lead</button>
          <button type="button" class="wb-chip" data-add-role="ic" style="background:#bbf7d0;color:#166534">+ Team Member</button>
          <button type="button" class="wb-chip" data-add-role="ext" style="background:#fef08a;color:#854d0e">+ Advisor / External</button>
          <button type="button" class="wb-chip" id="${wbId}_addChild" style="margin-left:auto;background:var(--yellow);color:#111">+ Add Report Below Selected</button>`;
      }
      if (mode === 'mindmap') {
        return `<span class="small muted" style="font-weight:700">Mind Map:</span>
          <button type="button" class="wb-chip" data-add-mm="root" style="background:#3554f5;color:#fff">+ Central Topic</button>
          <button type="button" class="wb-chip" id="${wbId}_addChild" style="background:var(--yellow);color:#111">+ Add Child Branch</button>
          <button type="button" class="wb-chip" data-add-shape="note">+ Side Note</button>
          <span class="small muted" style="margin-left:6px">Select any node &amp; click <strong>+ Add Child Branch</strong></span>`;
      }
      if (mode === 'visio') {
        const flow = STENCILS.filter((s) => s.group === 'flow');
        const arch = STENCILS.filter((s) => s.group === 'arch');
        return `<span class="small muted" style="font-weight:700">Flow:</span>
          ${flow.map((s) => `<button type="button" class="wb-chip" data-add-shape="${s.id}" title="Drop ${s.title}">${s.label}</button>`).join('')}
          <span class="small muted" style="font-weight:700;margin-left:6px">Arch:</span>
          ${arch.map((s) => `<button type="button" class="wb-chip" data-add-shape="${s.id}" title="Drop ${s.title}">${s.label}</button>`).join('')}`;
      }
      // whiteboard & compact recorder
      const basic = ['rect', 'round', 'pill', 'ellipse', 'diamond', 'cylinder', 'cloud', 'frame'];
      return `<span class="small muted" style="font-weight:700">Quick Drop:</span>
        ${basic.map((id) => { const s = STENCILS.find((x) => x.id === id); return `<button type="button" class="wb-chip" data-add-shape="${id}" title="Drop ${s.title}">${s.label}</button>`; }).join('')}
        ${!compact ? STICKERS.slice(0, 4).map((em) => `<button type="button" class="wb-chip" data-add-sticker="${em}">${em}</button>`).join('') : ''}`;
    };

    const fileBarHtml = compact ? '' : `
      <div class="wb-filebar">
        <div class="wb-group" style="flex:1;min-width:180px">
          <span class="wb-mode-badge">${cfg.label}</span>
          <input type="text" class="wb-title-inp" id="${wbId}_title" value="${ctx.esc(docTitle)}" title="Click to rename document" aria-label="Document title">
          <span class="wb-save-pill" id="${wbId}_savePill">✓ Saved</span>
        </div>
        <div class="wb-group">
          <button type="button" class="wb-btn" id="${wbId}_newDoc" title="Start a new blank board">+ New</button>
          <button type="button" class="wb-btn wb-btn-primary" id="${wbId}_saveDoc" title="Save (Ctrl+S)">Save</button>
          <button type="button" class="wb-btn" id="${wbId}_draftsBtn" title="Manage saved files & auto-drafts">Drafts (<span id="${wbId}_draftCnt">${savedDocs.length + draftVersions.length}</span>)</button>
          <button type="button" class="wb-btn" id="${wbId}_importBtn" title="Import JSON or Image">Import ▾</button>
          <button type="button" class="wb-btn" id="${wbId}_exportBtn" title="Export PNG / HD / JPG / SVG / PDF / JSON">Export ▾</button>
          <button type="button" class="wb-btn" id="${wbId}_recBtn" title="Record this board with audio">● Record</button>
          <button type="button" class="wb-btn" id="${wbId}_focusBtn" title="Toggle fullscreen focus mode">⛶</button>
        </div>
      </div>
      <div id="${wbId}_popPanel" class="wb-pop-panel hidden"></div>`;

    container.innerHTML = `
      <div class="wb-shell${compact ? ' wb-compact' : ''}" id="${wbId}">
        ${fileBarHtml}
        <div class="wb-topbar">
          <div class="wb-group" id="${wbId}_tools">
            <button type="button" class="wb-btn" data-t="select" title="Select / Move / Resize (V)">↖ Select</button>
            <button type="button" class="wb-btn" data-t="pan" title="Pan Board (H or Space+Drag)">✋ Pan</button>
            <button type="button" class="wb-btn" data-t="pen" title="Freehand Pen (P)">✎ Pen</button>
            <button type="button" class="wb-btn" data-t="highlighter" title="Highlighter (M)">🖍 Mark</button>
            <button type="button" class="wb-btn" data-t="eraser" title="Erase clicked object (E)">⌫ Erase</button>
            <button type="button" class="wb-btn" data-t="sticky" title="Place Sticky Note (N)">Sticky</button>
            <button type="button" class="wb-btn" data-t="text" title="Place Text Box (T)">T Text</button>
            <button type="button" class="wb-btn" data-t="conn" title="Smart Connector (L)">↗ Connect</button>
            <label class="wb-btn" title="Insert Image or SVG" style="cursor:pointer">🖼 Image<input type="file" accept="image/*" id="${wbId}_imgInp" class="sr-only"></label>
          </div>
          <div class="wb-group">
            <button type="button" class="wb-btn" id="${wbId}_undo" title="Undo (Ctrl+Z)" disabled>↩</button>
            <button type="button" class="wb-btn" id="${wbId}_redo" title="Redo (Ctrl+Y)" disabled>↪</button>
            <button type="button" class="wb-btn" id="${wbId}_dup" title="Duplicate Selected (Ctrl+D)">⧉</button>
            <button type="button" class="wb-btn" id="${wbId}_clr" title="Clear Canvas">Clear</button>
          </div>
          <div class="wb-group">
            <select class="select" id="${wbId}_tpl" style="width:auto;padding:4px 6px;font-size:11.5px" title="Load Template">
              <option value="">Templates…</option>
              ${(cfg.templates || MODE_CONFIG.whiteboard.templates).map(([k, l]) => `<option value="${k}">${l}</option>`).join('')}
            </select>
            <select class="select" id="${wbId}_bg" style="width:auto;padding:4px 6px;font-size:11.5px" title="Canvas background">
              <option value="dots"${activeBg === 'dots' ? ' selected' : ''}>Dot Grid</option>
              <option value="grid"${activeBg === 'grid' ? ' selected' : ''}>Square Grid</option>
              <option value="lined"${activeBg === 'lined' ? ' selected' : ''}>Lined Paper</option>
              <option value="plain"${activeBg === 'plain' ? ' selected' : ''}>Plain White</option>
              <option value="blueprint"${activeBg === 'blueprint' ? ' selected' : ''}>Blueprint</option>
              <option value="chalkboard"${activeBg === 'chalkboard' ? ' selected' : ''}>Chalkboard</option>
            </select>
            <select class="select" id="${wbId}_style" style="width:auto;padding:4px 6px;font-size:11.5px" title="Line style">
              <option value="clean"${styleMode === 'clean' ? ' selected' : ''}>Clean</option>
              <option value="sketchy"${styleMode === 'sketchy' ? ' selected' : ''}>Sketchy</option>
            </select>
          </div>
        </div>

        <div class="wb-subbar">
          <div class="wb-group" style="flex-wrap:wrap;width:100%">
            ${buildQuickPaletteHtml()}
          </div>
        </div>

        <div class="wb-propbar" id="${wbId}_propbar">
          <label class="wb-prop">Stroke <input type="color" id="${wbId}_sc" value="${penColor}"></label>
          <label class="wb-prop">Fill <input type="color" id="${wbId}_fc" value="${fillColor}"></label>
          <div class="wb-dots-row">
            ${PALETTE_DOTS.slice(0, 8).map((c) => `<button type="button" class="wb-swatch-dot" data-quick-fill="${c}" style="background:${c}" title="Fill ${c}"></button>`).join('')}
          </div>
          <label class="wb-prop">Width <input type="range" id="${wbId}_sw" min="1" max="14" value="${sw}" style="width:58px"></label>
          <select class="select" id="${wbId}_dash" style="width:auto;padding:3px 6px;font-size:11px"><option value="solid">Solid</option><option value="dashed">Dashed</option><option value="dotted">Dotted</option></select>
          <select class="select" id="${wbId}_route" style="width:auto;padding:3px 6px;font-size:11px" title="Connector route"><option value="elbow"${connRoute==='elbow'?' selected':''}>Elbow</option><option value="straight"${connRoute==='straight'?' selected':''}>Straight</option><option value="curve"${connRoute==='curve'?' selected':''}>Curved</option></select>
          <select class="select" id="${wbId}_arrow" style="width:auto;padding:3px 6px;font-size:11px" title="Arrowhead"><option value="end"${connArrow==='end'?' selected':''}>→</option><option value="both"${connArrow==='both'?' selected':''}>↔</option><option value="none"${connArrow==='none'?' selected':''}>—</option></select>
          <label class="check-row small" style="gap:4px"><input type="checkbox" id="${wbId}_snap" checked>Snap</label>
          <div class="wb-group" style="margin-left:auto">
            <button type="button" class="wb-btn" id="${wbId}_alignC" title="Center all objects on canvas">Center</button>
            <button type="button" class="wb-btn" id="${wbId}_snapAll" title="Snap all shapes to grid">Tidy Grid</button>
            <button type="button" class="wb-btn" id="${wbId}_zm" title="Zoom out">−</button>
            <span class="mono small" id="${wbId}_zv" style="min-width:36px;text-align:center">100%</span>
            <button type="button" class="wb-btn" id="${wbId}_zp" title="Zoom in">+</button>
            <button type="button" class="wb-btn" id="${wbId}_fit" title="Reset view">Fit</button>
          </div>
        </div>

        <div class="wb-canvas-host" id="${wbId}_host">
          <canvas id="${wbId}_cv" width="${W}" height="${H}"></canvas>
          <textarea id="${wbId}_editor" class="wb-inline-editor hidden" spellcheck="false"></textarea>
          <div id="${wbId}_shortcuts" class="wb-shortcuts hidden">
            <strong>Shortcuts</strong> · <code>V</code> Select · <code>P</code> Pen · <code>M</code> Mark · <code>E</code> Erase · <code>N</code> Sticky · <code>T</code> Text · <code>L</code> Connect · <code>H</code> Pan · <code>Ctrl+Z/Y</code> Undo/Redo · <code>Ctrl+S</code> Save · <code>Ctrl+C/V/D</code> Copy/Paste/Dup · <code>[ / ]</code> Layer · <code>Del</code> Delete
          </div>
        </div>
        ${!compact ? `<div class="wb-inspector" id="${wbId}_inspector"></div>` : ''}
        <div class="wb-foot small muted">
          <span id="${wbId}_status">Click any stencil to drop · Double-click to edit text · Drag blue anchor dots to connect · Drop JSON or image files right on the canvas</span>
          <span style="display:flex;gap:8px;align-items:center">
            <button type="button" class="wb-link-btn" id="${wbId}_kbBtn">? Keys</button>
            <span class="mono" id="${wbId}_count">0 objects</span>
          </span>
        </div>
      </div>`;

    const root = container.querySelector(`#${wbId}`);
    const host = container.querySelector(`#${wbId}_host`);
    const cv = container.querySelector(`#${wbId}_cv`);
    const g = cv.getContext('2d');
    const editor = container.querySelector(`#${wbId}_editor`);
    const $w = (s) => container.querySelector(`#${wbId}_${s}`);

    const updateSaveBadge = () => {
      const pill = $w('savePill'); if (!pill) return;
      if (dirty) { pill.textContent = `● Draft ${fmtTime(lastDraftAt)}`; pill.className = 'wb-save-pill dirty'; }
      else { pill.textContent = `✓ Saved ${fmtTime(lastSavedAt)}`; pill.className = 'wb-save-pill'; }
      updateDraftCount();
    };
    const updateDraftCount = () => {
      const el = $w('draftCnt'); if (el) el.textContent = String(savedDocs.length + draftVersions.length);
    };
    const syncUndoBtns = () => {
      $w('undo').disabled = !undoStack.length;
      $w('redo').disabled = !redoStack.length;
    };

    const setTool = (t) => {
      tool = t;
      root.querySelectorAll('[data-t]').forEach((b) => b.classList.toggle('active', b.dataset.t === t));
      cv.style.cursor = t === 'select' ? 'default' : t === 'pan' ? 'grab' : t === 'text' ? 'text' : 'crosshair';
    };

    const snapVal = (v) => snap ? Math.round(v / 20) * 20 : v;
    const toWorld = (e) => {
      const r = cv.getBoundingClientRect();
      return {
        x: ((e.clientX - r.left) * (cv.width / Math.max(1, r.width)) - panX) / zoom,
        y: ((e.clientY - r.top) * (cv.height / Math.max(1, r.height)) - panY) / zoom
      };
    };

    const applyDash = (dc, kind, scale = 1) => {
      if (kind === 'dashed') dc.setLineDash([8 * scale, 5 * scale]);
      else if (kind === 'dotted') dc.setLineDash([2.5 * scale, 4.5 * scale]);
      else dc.setLineDash([]);
    };

    const drawSketchLine = (dc, x1, y1, x2, y2, seed) => {
      const wob = Math.min(2.4, Math.hypot(x2 - x1, y2 - y1) * 0.015);
      const j = (k) => Math.sin(seed * 12.9898 + k * 78.233) * wob;
      dc.beginPath(); dc.moveTo(x1 + j(1), y1 + j(2));
      dc.quadraticCurveTo((x1 + x2) / 2 + j(3), (y1 + y2) / 2 + j(4), x2 + j(5), y2 + j(6));
      dc.stroke();
    };

    const traceShapePath = (dc, o) => {
      const { x, y, w, h, type } = o;
      const cx = x + w / 2, cy = y + h / 2;
      dc.beginPath();
      if (type === 'rect' || type === 'sticky' || type === 'frame' || type === 'server' || type === 'note') {
        if (type === 'note') {
          const f = 18;
          dc.moveTo(x, y); dc.lineTo(x + w - f, y); dc.lineTo(x + w, y + f); dc.lineTo(x + w, y + h); dc.lineTo(x, y + h); dc.closePath();
        } else if (type === 'server') {
          dc.roundRect(x, y, w, h, 8);
        } else dc.rect(x, y, w, h);
      } else if (type === 'round') {
        dc.roundRect(x, y, w, h, Math.min(16, w * 0.16, h * 0.22));
      } else if (type === 'pill') {
        dc.roundRect(x, y, w, h, Math.min(w, h) / 2);
      } else if (type === 'queue') {
        dc.roundRect(x, y, w, h, Math.min(14, w * 0.16));
      } else if (type === 'ellipse') {
        dc.ellipse(cx, cy, Math.abs(w / 2), Math.abs(h / 2), 0, 0, Math.PI * 2);
      } else if (type === 'diamond') {
        dc.moveTo(cx, y); dc.lineTo(x + w, cy); dc.lineTo(cx, y + h); dc.lineTo(x, cy); dc.closePath();
      } else if (type === 'para') {
        const sk = Math.min(24, w * 0.18);
        dc.moveTo(x + sk, y); dc.lineTo(x + w, y); dc.lineTo(x + w - sk, y + h); dc.lineTo(x, y + h); dc.closePath();
      } else if (type === 'document') {
        const wv = Math.min(14, h * 0.2);
        dc.moveTo(x, y); dc.lineTo(x + w, y); dc.lineTo(x + w, y + h - wv);
        dc.quadraticCurveTo(x + w * 0.75, y + h - wv * 2, cx, y + h - wv);
        dc.quadraticCurveTo(x + w * 0.25, y + h, x, y + h - wv);
        dc.closePath();
      } else if (type === 'delay') {
        const r = Math.min(h / 2, w * 0.48);
        dc.moveTo(x, y); dc.lineTo(x + w - r, y);
        dc.ellipse(x + w - r, cy, r, h / 2, 0, -Math.PI / 2, Math.PI / 2, false);
        dc.lineTo(x, y + h); dc.closePath();
      } else if (type === 'triangle') {
        dc.moveTo(cx, y); dc.lineTo(x + w, y + h); dc.lineTo(x, y + h); dc.closePath();
      } else if (type === 'hex') {
        const q = Math.min(22, w * 0.22);
        dc.moveTo(x + q, y); dc.lineTo(x + w - q, y); dc.lineTo(x + w, cy); dc.lineTo(x + w - q, y + h); dc.lineTo(x + q, y + h); dc.lineTo(x, cy); dc.closePath();
      } else if (type === 'bubble') {
        dc.roundRect(x, y, w, h * 0.82, 12);
        dc.moveTo(x + w * 0.26, y + h * 0.82); dc.lineTo(x + w * 0.18, y + h); dc.lineTo(x + w * 0.42, y + h * 0.82);
      } else if (type === 'star') {
        for (let i = 0; i < 10; i++) {
          const a = -Math.PI / 2 + (i * Math.PI) / 5, k = i % 2 === 0 ? 1 : 0.46;
          const px = cx + Math.cos(a) * (w / 2) * k, py = cy + Math.sin(a) * (h / 2) * k;
          if (i === 0) dc.moveTo(px, py); else dc.lineTo(px, py);
        }
        dc.closePath();
      } else if (type === 'cloud') {
        dc.moveTo(x + w * 0.24, y + h * 0.78);
        dc.bezierCurveTo(x + w * 0.02, y + h * 0.78, x + w * 0.02, y + h * 0.44, x + w * 0.22, y + h * 0.42);
        dc.bezierCurveTo(x + w * 0.24, y + h * 0.14, x + w * 0.52, y + h * 0.08, x + w * 0.62, y + h * 0.26);
        dc.bezierCurveTo(x + w * 0.80, y + h * 0.16, x + w * 0.96, y + h * 0.34, x + w * 0.88, y + h * 0.52);
        dc.bezierCurveTo(x + w * 0.98, y + h * 0.68, x + w * 0.88, y + h * 0.78, x + w * 0.74, y + h * 0.78);
        dc.closePath();
      } else if (type === 'cylinder') {
        const ry = Math.min(14, h * 0.18);
        dc.moveTo(x, y + ry); dc.lineTo(x, y + h - ry);
        dc.ellipse(cx, y + h - ry, w / 2, ry, 0, Math.PI, 0, true);
        dc.lineTo(x + w, y + ry);
        dc.ellipse(cx, y + ry, w / 2, ry, 0, 0, Math.PI, true);
        dc.closePath();
      }
    };

    const getConnPts = (c) => {
      const aObj = c.fromId ? objects.find((x) => x.id === c.fromId) : null;
      const bObj = c.toId ? objects.find((x) => x.id === c.toId) : null;
      return {
        p1: aObj ? portPos(aObj, c.fromPort || 'r') : { x: c.x1, y: c.y1 },
        p2: bObj ? portPos(bObj, c.toPort || 'l') : { x: c.x2, y: c.y2 }
      };
    };

    const drawArrowHead = (dc, tx, ty, fx, fy, sz = 10, color = '#334155') => {
      const ang = Math.atan2(ty - fy, tx - fx);
      dc.save(); dc.fillStyle = color; dc.beginPath();
      dc.moveTo(tx, ty);
      dc.lineTo(tx - sz * Math.cos(ang - 0.45), ty - sz * Math.sin(ang - 0.45));
      dc.lineTo(tx - sz * Math.cos(ang + 0.45), ty - sz * Math.sin(ang + 0.45));
      dc.closePath(); dc.fill(); dc.restore();
    };

    const drawWrappedText = (dc, text, x, y, w, h, color, align = 'center', font = '600 13px system-ui,sans-serif') => {
      if (!text) return;
      dc.save(); dc.fillStyle = color; dc.font = font; dc.textAlign = align; dc.textBaseline = 'middle';
      const maxW = Math.max(20, w - 16);
      const lines = [];
      for (const rl of String(text).split('\n')) {
        const words = rl.split(' ');
        let cur = '';
        for (const wd of words) {
          const test = cur ? cur + ' ' + wd : wd;
          if (dc.measureText(test).width > maxW && cur) { lines.push(cur); cur = wd; }
          else cur = test;
        }
        lines.push(cur);
      }
      const lh = 17;
      let sy = y + h / 2 - (lines.length * lh) / 2 + lh / 2;
      const tx = align === 'left' ? x + 10 : x + w / 2;
      lines.forEach((ln) => { dc.fillText(ln, tx, sy); sy += lh; });
      dc.restore();
    };

    const renderBg = (dc, bgOverride = null) => {
      const m = bgOverride || (overlayTransparent ? 'transparent' : activeBg);
      dc.clearRect(0, 0, cv.width, cv.height);
      if (m === 'transparent') return;
      const dark = isDarkHex(m);
      dc.fillStyle = m === 'blueprint' ? '#0f172a' : (m === 'chalkboard' ? '#1c2b22' : (m === 'plain' ? '#ffffff' : '#fdfcf9'));
      dc.fillRect(0, 0, cv.width, cv.height);
      if (m === 'dots' || m === 'grid' || m === 'blueprint' || m === 'lined' || m === 'chalkboard') {
        dc.save();
        const step = (m === 'lined' ? 28 : 20) * zoom;
        dc.translate(panX % step, panY % step);
        if (m === 'dots') {
          dc.fillStyle = 'rgba(15,23,42,0.16)';
          for (let x = 0; x <= cv.width + step; x += step)
            for (let y = 0; y <= cv.height + step; y += step) dc.fillRect(x - 1, y - 1, 2, 2);
        } else if (m === 'lined') {
          dc.strokeStyle = 'rgba(59,130,246,0.18)'; dc.lineWidth = 1;
          for (let y = 0; y <= cv.height + step; y += step) { dc.beginPath(); dc.moveTo(0, y); dc.lineTo(cv.width, y); dc.stroke(); }
        } else {
          dc.strokeStyle = dark ? 'rgba(226,232,240,0.12)' : 'rgba(15,23,42,0.065)'; dc.lineWidth = 1;
          for (let x = 0; x <= cv.width + step; x += step) { dc.beginPath(); dc.moveTo(x, 0); dc.lineTo(x, cv.height); dc.stroke(); }
          for (let y = 0; y <= cv.height + step; y += step) { dc.beginPath(); dc.moveTo(0, y); dc.lineTo(cv.width, y); dc.stroke(); }
        }
        dc.restore();
      }
    };

    const drawObject = (dc, o, idx) => {
      dc.save();
      dc.globalAlpha = o.op ?? 1;
      if (o.type === 'path') {
        if (!o.pts?.length) { dc.restore(); return; }
        dc.strokeStyle = o.stroke || '#3554f5'; dc.lineWidth = o.sw || 3;
        dc.lineCap = 'round'; dc.lineJoin = 'round';
        if (o.highlighter) dc.globalAlpha = 0.36;
        dc.beginPath(); dc.moveTo(o.pts[0].x, o.pts[0].y);
        for (let i = 1; i < o.pts.length; i++) dc.lineTo(o.pts[i].x, o.pts[i].y);
        dc.stroke();
      } else if (o.type === 'conn') {
        const { p1, p2 } = getConnPts(o);
        dc.strokeStyle = o.stroke || '#334155'; dc.lineWidth = o.sw || 2;
        applyDash(dc, o.dash || 'solid');
        const mx = (p1.x + p2.x) / 2, my = (p1.y + p2.y) / 2;
        let preX = p1.x, preY = p1.y, postX = p2.x, postY = p2.y;
        dc.beginPath();
        if (o.route === 'straight') {
          dc.moveTo(p1.x, p1.y); dc.lineTo(p2.x, p2.y);
        } else if (o.route === 'curve') {
          dc.moveTo(p1.x, p1.y); dc.bezierCurveTo(mx, p1.y, mx, p2.y, p2.x, p2.y);
          preX = mx; preY = p2.y; postX = mx; postY = p1.y;
        } else {
          const horiz = o.fromPort === 'l' || o.fromPort === 'r' || (!o.fromPort && Math.abs(p2.x - p1.x) >= Math.abs(p2.y - p1.y));
          if (horiz) {
            dc.moveTo(p1.x, p1.y); dc.lineTo(mx, p1.y); dc.lineTo(mx, p2.y); dc.lineTo(p2.x, p2.y);
            preX = mx; preY = p2.y; postX = mx; postY = p1.y;
          } else {
            dc.moveTo(p1.x, p1.y); dc.lineTo(p1.x, my); dc.lineTo(p2.x, my); dc.lineTo(p2.x, p2.y);
            preX = p2.x; preY = my; postX = p1.x; postY = my;
          }
        }
        dc.stroke(); dc.setLineDash([]);
        if (o.arrow === 'end' || o.arrow === 'both') drawArrowHead(dc, p2.x, p2.y, preX, preY, 10, o.stroke || '#334155');
        if (o.arrow === 'both') drawArrowHead(dc, p1.x, p1.y, postX, postY, 10, o.stroke || '#334155');
        if (o.text) {
          dc.fillStyle = '#fff'; dc.font = '700 11px system-ui,sans-serif';
          const tw = dc.measureText(o.text).width + 10;
          dc.fillRect(mx - tw / 2, my - 10, tw, 20);
          dc.fillStyle = o.stroke || '#334155'; dc.textAlign = 'center'; dc.textBaseline = 'middle';
          dc.fillText(o.text, mx, my);
        }
      } else if (o.type === 'text') {
        drawWrappedText(dc, o.text || 'Text', o.x, o.y, o.w, o.h, o.stroke || (isDarkHex(activeBg) ? '#f8fafc' : '#0f172a'), 'left', `700 ${Math.max(13, (o.sw || 3) * 4.5)}px system-ui,sans-serif`);
      } else if (o.type === 'sticker') {
        dc.font = `${Math.max(26, Math.round(o.h * 0.72))}px system-ui,"Apple Color Emoji","Segoe UI Emoji",sans-serif`;
        dc.textAlign = 'center'; dc.textBaseline = 'middle';
        dc.fillText(o.text || '⭐', o.x + o.w / 2, o.y + o.h / 2 + 2);
      } else if (o.type === 'image') {
        let im = imgCache.get(o.id);
        if (!im && o.src) { im = new Image(); im.onload = render; im.src = o.src; imgCache.set(o.id, im); }
        if (im?.complete && im.naturalWidth) dc.drawImage(im, o.x, o.y, o.w, o.h);
        else { dc.fillStyle = '#e2e8f0'; dc.fillRect(o.x, o.y, o.w, o.h); }
      } else if (o.type === 'actor') {
        const cx = o.x + o.w / 2, r = Math.min(14, o.w * 0.16), st = o.stroke || '#1d4ed8';
        dc.strokeStyle = st; dc.fillStyle = o.fill || '#dbeafe'; dc.lineWidth = o.sw || 2;
        dc.beginPath(); dc.arc(cx, o.y + r + 4, r, 0, Math.PI * 2); dc.fill(); dc.stroke();
        dc.beginPath();
        dc.moveTo(cx, o.y + r * 2 + 4); dc.lineTo(cx, o.y + o.h * 0.56);
        dc.moveTo(cx - 22, o.y + r * 2 + 16); dc.lineTo(cx + 22, o.y + r * 2 + 16);
        dc.moveTo(cx, o.y + o.h * 0.56); dc.lineTo(cx - 18, o.y + o.h * 0.76);
        dc.moveTo(cx, o.y + o.h * 0.56); dc.lineTo(cx + 18, o.y + o.h * 0.76);
        dc.stroke();
        drawWrappedText(dc, o.text, o.x - 10, o.y + o.h * 0.76, o.w + 20, o.h * 0.28, isDarkHex(activeBg) ? '#f8fafc' : '#0f172a', 'center', '700 11.5px system-ui,sans-serif');
      } else {
        if (o.type === 'sticky') { dc.shadowColor = 'rgba(0,0,0,0.16)'; dc.shadowBlur = 10; dc.shadowOffsetY = 5; }
        traceShapePath(dc, o);
        dc.fillStyle = o.fill || '#fef08a'; dc.fill();
        dc.shadowColor = 'transparent';
        if (o.type === 'cylinder') {
          const ry = Math.min(14, o.h * 0.18);
          dc.beginPath(); dc.ellipse(o.x + o.w / 2, o.y + ry, o.w / 2, ry, 0, 0, Math.PI * 2);
          dc.fillStyle = 'rgba(255,255,255,0.28)'; dc.fill();
        }
        dc.strokeStyle = o.stroke || '#334155'; dc.lineWidth = o.sw || 2;
        applyDash(dc, o.dash || 'solid');
        if (styleMode === 'sketchy' && o.type === 'rect') {
          drawSketchLine(dc, o.x, o.y, o.x + o.w, o.y, idx + 1);
          drawSketchLine(dc, o.x + o.w, o.y, o.x + o.w, o.y + o.h, idx + 2);
          drawSketchLine(dc, o.x + o.w, o.y + o.h, o.x, o.y + o.h, idx + 3);
          drawSketchLine(dc, o.x, o.y + o.h, o.x, o.y, idx + 4);
        } else dc.stroke();
        dc.setLineDash([]);
        if (o.type === 'cylinder') {
          const ry = Math.min(14, o.h * 0.18);
          dc.beginPath(); dc.ellipse(o.x + o.w / 2, o.y + ry, o.w / 2, ry, 0, 0, Math.PI * 2); dc.stroke();
        } else if (o.type === 'server') {
          dc.beginPath(); dc.moveTo(o.x, o.y + 18); dc.lineTo(o.x + o.w, o.y + 18); dc.strokeStyle = o.stroke || '#334155'; dc.lineWidth = 1.2; dc.stroke();
          dc.fillStyle = o.stroke || '#334155'; dc.beginPath(); dc.arc(o.x + 12, o.y + 9, 3, 0, Math.PI * 2); dc.fill();
          dc.fillStyle = '#16a34a'; dc.beginPath(); dc.arc(o.x + 22, o.y + 9, 3, 0, Math.PI * 2); dc.fill();
        } else if (o.type === 'queue') {
          const r = Math.min(14, o.w * 0.16);
          dc.beginPath(); dc.moveTo(o.x + r * 1.4, o.y); dc.lineTo(o.x + r * 1.4, o.y + o.h);
          dc.moveTo(o.x + o.w - r * 1.4, o.y); dc.lineTo(o.x + o.w - r * 1.4, o.y + o.h); dc.stroke();
        } else if (o.type === 'note') {
          const f = 18;
          dc.beginPath(); dc.moveTo(o.x + o.w - f, o.y); dc.lineTo(o.x + o.w - f, yOr(o) + f); dc.lineTo(o.x + o.w, o.y + f); dc.stroke();
        }
        if (o.type === 'frame') {
          dc.fillStyle = o.stroke || '#475569'; dc.font = '800 11px system-ui,sans-serif'; dc.textAlign = 'left'; dc.textBaseline = 'top';
          dc.fillText(String(o.text || 'FRAME').toUpperCase(), o.x + 10, o.y + 8);
        } else {
          const tc = o.tc || (['#1e293b', '#3554f5', '#0f766e'].includes(o.fill) ? '#ffffff' : '#0f172a');
          drawWrappedText(dc, o.text, o.x, o.y + (o.type === 'cylinder' ? 10 : o.type === 'server' ? 12 : o.type === 'cloud' ? 8 : 0), o.w, o.h - (o.type === 'bubble' ? 14 : (o.type === 'server' ? 10 : (o.type === 'cloud' ? 14 : 0))), tc, o.type === 'sticky' ? 'left' : 'center', o.type === 'sticky' ? '600 13px system-ui,sans-serif' : '700 12.5px system-ui,sans-serif');
        }
      }
      dc.restore();
    };
    const yOr = (o) => o.y;

    const drawSelection = (dc, o) => {
      if (!o || o.type === 'path') return;
      dc.save();
      if (o.type === 'conn') {
        const { p1, p2 } = getConnPts(o);
        dc.fillStyle = '#3554f5';
        [p1, p2].forEach((p) => { dc.beginPath(); dc.arc(p.x, p.y, 5 / zoom, 0, Math.PI * 2); dc.fill(); });
        dc.restore(); return;
      }
      dc.strokeStyle = o.locked ? '#d97706' : '#3554f5'; dc.lineWidth = 1.6 / zoom; dc.setLineDash([5 / zoom, 3 / zoom]);
      dc.strokeRect(o.x - 3, o.y - 3, o.w + 6, o.h + 6);
      dc.setLineDash([]);
      if (o.locked) {
        dc.fillStyle = '#d97706'; dc.font = '700 11px system-ui,sans-serif'; dc.fillText('🔒', o.x + o.w - 14, o.y - 6);
      } else {
        dc.fillStyle = '#ffffff'; dc.strokeStyle = '#3554f5'; dc.lineWidth = 2 / zoom;
        dc.fillRect(o.x + o.w - 4, o.y + o.h - 4, 10, 10);
        dc.strokeRect(o.x + o.w - 4, o.y + o.h - 4, 10, 10);
      }
      ['t', 'r', 'b', 'l'].forEach((pt) => {
        const p = portPos(o, pt);
        const off = pt === 't' ? [0, -10] : pt === 'b' ? [0, 10] : pt === 'l' ? [-10, 0] : [10, 0];
        dc.beginPath(); dc.fillStyle = '#3554f5'; dc.strokeStyle = '#fff'; dc.lineWidth = 1.5 / zoom;
        dc.arc(p.x + off[0], p.y + off[1], 5, 0, Math.PI * 2); dc.fill(); dc.stroke();
      });
      dc.restore();
    };

    const renderInspector = () => {
      const bar = $w('inspector'); if (!bar) return;
      const o = objects.find((x) => x.id === selectedId);
      if (!o || o.type === 'path' || compact) {
        bar.classList.add('wb-ins-idle');
        bar.innerHTML = `<span>Select any shape, sticky note, or connector to edit label, lock, layer order, duplicate, or delete.</span>`;
        return;
      }
      bar.classList.remove('wb-ins-idle');
      const isConn = o.type === 'conn';
      bar.innerHTML = `
        <span class="badge-pill mono" style="font-size:10px">${isConn ? 'CONNECTOR' : o.type.toUpperCase()}</span>
        ${o.type !== 'image' && o.type !== 'sticker' ? `<input class="input" id="${wbId}_insText" value="${ctx.esc(o.text || '')}" placeholder="Label text…" style="max-width:210px;padding:3px 7px;font-size:12px">` : ''}
        ${!isConn ? `<button type="button" class="wb-btn" id="${wbId}_insLock">${o.locked ? '🔓 Unlock' : '🔒 Lock'}</button>` : ''}
        <button type="button" class="wb-btn" id="${wbId}_insFront" title="Bring Forward">▲ Front</button>
        <button type="button" class="wb-btn" id="${wbId}_insBack" title="Send Backward">▼ Back</button>
        <button type="button" class="wb-btn" id="${wbId}_insDup" title="Duplicate">⧉ Dup</button>
        <button type="button" class="wb-btn wb-btn-danger" id="${wbId}_insDel" title="Delete">× Delete</button>`;
      const it = $w('insText');
      if (it) it.oninput = () => { o.text = it.value; render(false); scheduleAutoDraft(); };
      const il = $w('insLock'); if (il) il.onclick = () => { o.locked = !o.locked; render(); scheduleAutoDraft(); };
      $w('insFront').onclick = () => bringOrder(1);
      $w('insBack').onclick = () => bringOrder(-1);
      $w('insDup').onclick = () => duplicateSel();
      $w('insDel').onclick = () => deleteSel();
    };

    const render = (refreshIns = true) => {
      renderBg(g);
      g.save(); g.translate(panX, panY); g.scale(zoom, zoom);
      objects.forEach((o, i) => drawObject(g, o, i));
      if (selectedId) drawSelection(g, objects.find((x) => x.id === selectedId));
      if (dragState?.kind === 'conn' && dragState.cur) {
        g.strokeStyle = '#3554f5'; g.lineWidth = 2; g.setLineDash([5, 4]);
        g.beginPath(); g.moveTo(dragState.x1, dragState.y1); g.lineTo(dragState.cur.x, dragState.cur.y); g.stroke();
        g.setLineDash([]);
      }
      if (hoverPort) { g.fillStyle = '#16a34a'; g.beginPath(); g.arc(hoverPort.x, hoverPort.y, 7, 0, Math.PI * 2); g.fill(); }
      g.restore();
      $w('zv').textContent = `${Math.round(zoom * 100)}%`;
      $w('count').textContent = `${objects.length} object${objects.length === 1 ? '' : 's'}`;
      if (refreshIns) renderInspector();
      if (typeof opts.onChange === 'function') opts.onChange();
    };

    const hitTest = (x, y) => {
      for (let i = objects.length - 1; i >= 0; i--) {
        const o = objects[i];
        if (o.type === 'conn') {
          const { p1, p2 } = getConnPts(o);
          if (distToSeg(x, y, p1.x, p1.y, p2.x, p2.y) < 10) return o;
        } else if (o.type === 'path') {
          for (let j = 1; j < (o.pts?.length || 0); j++) {
            if (distToSeg(x, y, o.pts[j - 1].x, o.pts[j - 1].y, o.pts[j].x, o.pts[j].y) < Math.max(8, (o.sw || 3) + 4)) return o;
          }
        } else if (x >= o.x && x <= o.x + o.w && y >= o.y && y <= o.y + o.h) return o;
      }
      return null;
    };

    const hitAnchor = (x, y) => {
      const sel = objects.find((o) => o.id === selectedId);
      if (!sel || sel.type === 'conn' || sel.type === 'path') return null;
      for (const pt of ['t', 'r', 'b', 'l']) {
        const p = portPos(sel, pt);
        const off = pt === 't' ? [0, -10] : pt === 'b' ? [0, 10] : pt === 'l' ? [-10, 0] : [10, 0];
        if (Math.hypot(x - (p.x + off[0]), y - (p.y + off[1])) < 11) return { obj: sel, port: pt, x: p.x, y: p.y };
      }
      return null;
    };

    const openInlineEditor = (o) => {
      if (!o || o.type === 'path' || o.type === 'image' || o.type === 'sticker' || o.locked) return;
      const r = cv.getBoundingClientRect();
      const scX = r.width / cv.width, scY = r.height / cv.height;
      const bx = o.type === 'conn' ? ((getConnPts(o).p1.x + getConnPts(o).p2.x) / 2 - 55) : o.x;
      const by = o.type === 'conn' ? ((getConnPts(o).p1.y + getConnPts(o).p2.y) / 2 - 18) : o.y;
      const bw = o.type === 'conn' ? 110 : Math.max(90, o.w);
      const bh = o.type === 'conn' ? 36 : Math.max(36, o.h);
      editor.value = o.text || '';
      editor.style.left = `${(bx * zoom + panX) * scX}px`;
      editor.style.top = `${(by * zoom + panY) * scY}px`;
      editor.style.width = `${bw * zoom * scX}px`;
      editor.style.height = `${bh * zoom * scY}px`;
      editor.classList.remove('hidden'); editor.focus(); editor.select();
      const commit = () => {
        if (editor.classList.contains('hidden')) return;
        pushUndo(); o.text = editor.value; editor.classList.add('hidden');
        render(); scheduleAutoDraft();
      };
      editor.onblur = commit;
      editor.onkeydown = (e) => {
        if (e.key === 'Escape') editor.classList.add('hidden');
        if (e.key === 'Enter' && (e.ctrlKey || e.metaKey || o.type === 'conn')) { e.preventDefault(); commit(); }
      };
    };

    const nextDropPos = (w, h) => {
      spawnOffset = (spawnOffset + 26) % 130;
      const c = clampObjPos(
        snapVal((W / 2 - w / 2 - panX) / zoom + spawnOffset - 50),
        snapVal((H / 2 - h / 2 - panY) / zoom + spawnOffset - 50),
        w, h
      );
      return c;
    };

    const addShape = (type, x, y, custom = {}) => {
      pushUndo();
      const isFrame = type === 'frame';
      const w = custom.w || (isFrame ? 300 : type === 'sticky' ? 172 : type === 'actor' ? 96 : type === 'sticker' ? 56 : type === 'text' ? 190 : 160);
      const h = custom.h || (isFrame ? 200 : type === 'sticky' ? 124 : type === 'diamond' ? 96 : type === 'actor' ? 116 : type === 'cylinder' ? 86 : type === 'pill' ? 56 : type === 'sticker' ? 56 : type === 'text' ? 40 : 74);
      const pos = (x !== undefined && y !== undefined) ? clampObjPos(x, y, w, h) : nextDropPos(w, h);
      const obj = {
        id: uid(), type, x: pos.x, y: pos.y, w, h,
        text: custom.text !== undefined ? custom.text : (type === 'sticky' ? 'Double-click to edit' : type === 'text' ? 'Double-click text' : type === 'frame' ? 'GROUP / SWIMLANE' : (STENCILS.find((s) => s.id === type)?.label.replace(/^[^\w]+/, '') || 'Node')),
        fill: custom.fill || (type === 'sticky' ? STICKY_COLORS[stickyIdx++ % STICKY_COLORS.length] : type === 'text' || type === 'sticker' ? 'transparent' : type === 'frame' ? 'rgba(241,245,249,0.55)' : fillColor),
        stroke: custom.stroke || (type === 'sticky' ? '#a16207' : type === 'text' ? (isDarkHex(activeBg) ? '#f8fafc' : '#0f172a') : type === 'frame' ? '#64748b' : penColor),
        sw: custom.sw || (type === 'frame' ? 1.5 : type === 'sticky' ? 1 : type === 'text' ? 3 : sw),
        dash: custom.dash || (isFrame ? 'dashed' : dash),
        op: 1,
        ...(custom.tc ? { tc: custom.tc } : {})
      };
      if (isFrame) objects.unshift(obj); else objects.push(obj);
      selectedId = obj.id;
      setTool('select'); render(); scheduleAutoDraft();
      return obj;
    };

    const addChildBranch = () => {
      const parent = objects.find((x) => x.id === selectedId && x.type !== 'conn' && x.type !== 'path');
      if (!parent) return ctx.toast('Select a node first, then click + Add Child');
      pushUndo();
      if (mode === 'org') {
        const siblings = objects.filter((c) => c.type === 'conn' && c.fromId === parent.id).length;
        const pos = clampObjPos(snapVal(parent.x + (siblings - 0.5) * 185), snapVal(parent.y + parent.h + 62), 165, 58);
        const child = { id: uid(), type: 'round', x: pos.x, y: pos.y, w: 165, h: 58, text: 'New Role\nName / Title', fill: '#eff6ff', stroke: '#3b82f6', sw: 2, dash: 'solid', op: 1 };
        const conn = { id: uid(), type: 'conn', fromId: parent.id, fromPort: 'b', toId: child.id, toPort: 't', route: 'elbow', arrow: 'end', stroke: '#475569', sw: 2, dash: 'solid', text: '' };
        objects.push(child, conn); selectedId = child.id;
      } else {
        const siblings = objects.filter((c) => c.type === 'conn' && c.fromId === parent.id).length;
        const rightSide = parent.x < W / 2 || siblings % 2 === 0;
        const pos = clampObjPos(snapVal(parent.x + (rightSide ? parent.w + 90 : -250)), snapVal(parent.y + (Math.floor(siblings / 2) - 0.5) * 84), 165, 52);
        const col = STICKY_COLORS[(siblings + objects.length) % STICKY_COLORS.length];
        const child = { id: uid(), type: 'round', x: pos.x, y: pos.y, w: 165, h: 52, text: 'Sub-topic', fill: col, stroke: '#334155', sw: 2, dash: 'solid', op: 1 };
        const conn = { id: uid(), type: 'conn', fromId: parent.id, fromPort: rightSide ? 'r' : 'l', toId: child.id, toPort: rightSide ? 'l' : 'r', route: 'curve', arrow: 'none', stroke: '#475569', sw: 2.5, dash: 'solid', text: '' };
        objects.push(child, conn); selectedId = child.id;
      }
      render(); scheduleAutoDraft();
    };

    const deleteSel = () => {
      if (!selectedId) return;
      const o = objects.find((x) => x.id === selectedId);
      if (o?.locked) return ctx.toast('Unlock object first to delete');
      pushUndo(); objects = objects.filter((x) => x.id !== selectedId && x.fromId !== selectedId && x.toId !== selectedId);
      selectedId = null; render(); scheduleAutoDraft();
    };
    const duplicateSel = () => {
      const o = objects.find((x) => x.id === selectedId); if (!o || o.type === 'conn') return;
      pushUndo();
      const pos = clampObjPos((o.x || 0) + 24, (o.y || 0) + 24, o.w || 160, o.h || 74);
      const copy = { ...clone(o), id: uid(), locked: false, x: pos.x, y: pos.y };
      objects.push(copy); selectedId = copy.id; render(); scheduleAutoDraft();
    };
    const bringOrder = (dir) => {
      const i = objects.findIndex((x) => x.id === selectedId); if (i < 0) return;
      pushUndo(); const [o] = objects.splice(i, 1);
      if (dir > 0) objects.push(o); else objects.unshift(o);
      render(); scheduleAutoDraft();
    };

    // Export helpers
    const makeRasterBlob = (scale, bgHex, mime, cb) => {
      const tmp = document.createElement('canvas'); tmp.width = cv.width * scale; tmp.height = cv.height * scale;
      const tc = tmp.getContext('2d');
      if (bgHex) { tc.fillStyle = bgHex; tc.fillRect(0, 0, tmp.width, tmp.height); }
      tc.save(); tc.scale(scale, scale); tc.translate(panX, panY); tc.scale(zoom, zoom);
      objects.forEach((o, i) => drawObject(tc, o, i));
      tc.restore();
      tmp.toBlob(cb, mime, 0.92);
    };
    const safeSlug = () => (docTitle || mode).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || mode;
    const defaultExportBg = () => activeBg === 'blueprint' ? '#0f172a' : (activeBg === 'chalkboard' ? '#1c2b22' : '#ffffff');

    const renderPopPanels = () => {
      const pp = $w('popPanel'); if (!pp) return;
      if (draftsOpen) {
        pp.classList.remove('hidden');
        pp.innerHTML = `
          <div class="toolbar" style="justify-content:space-between;margin-bottom:8px">
            <div class="tabs">
              <button type="button" class="tab-btn${draftsTab === 'saved' ? ' active' : ''}" data-dtab="saved">Saved Boards (${savedDocs.length})</button>
              <button type="button" class="tab-btn${draftsTab === 'revisions' ? ' active' : ''}" data-dtab="revisions">Auto-Drafts &amp; Versions (${draftVersions.length})</button>
            </div>
            <div class="toolbar" style="gap:6px">
              <button type="button" class="btn btn-sm btn-yellow" id="${wbId}_snapNow">+ Save Snapshot</button>
              <button type="button" class="btn btn-sm" id="${wbId}_closePop">Close</button>
            </div>
          </div>
          ${draftsTab === 'saved' ? `
            <div class="wb-doc-list">
              ${savedDocs.map((d) => `
                <div class="wb-doc-row${d.id === activeDocId ? ' active' : ''}">
                  <div style="flex:1;min-width:0">
                    <strong>${ctx.esc(d.name)}</strong>
                    <div class="small muted">${(d.objects || []).length} objects · Saved ${fmtShortDate(d.savedAt || d.updatedAt)}</div>
                  </div>
                  <button type="button" class="wb-btn" data-open-doc="${d.id}">Open</button>
                  <button type="button" class="wb-btn" data-dup-doc="${d.id}">Dup</button>
                  <button type="button" class="wb-btn" data-exp-doc="${d.id}">JSON</button>
                  <button type="button" class="wb-btn wb-btn-danger" data-del-doc="${d.id}"${savedDocs.length <= 1 ? ' disabled' : ''}>×</button>
                </div>
              `).join('')}
            </div>` : `
            <div class="wb-doc-list">
              ${draftVersions.map((v) => `
                <div class="wb-doc-row">
                  <div style="flex:1;min-width:0">
                    <strong>${ctx.esc(v.docName)}</strong>
                    <div class="small muted">${(v.objects || []).length} objects · ${fmtShortDate(v.savedAt)}</div>
                  </div>
                  <button type="button" class="wb-btn" data-rest-ver="${v.id}">Restore</button>
                  <button type="button" class="wb-btn wb-btn-danger" data-del-ver="${v.id}">×</button>
                </div>
              `).join('') || '<div class="small muted">Working edits auto-save automatically. Click <strong>+ Save Snapshot</strong> to keep a restore checkpoint.</div>'}
            </div>`}`;
        pp.querySelectorAll('[data-dtab]').forEach((b) => b.onclick = () => { draftsTab = b.dataset.dtab; renderPopPanels(); });
        pp.querySelector(`#${wbId}_snapNow`).onclick = () => saveSnapshotDraft();
        pp.querySelector(`#${wbId}_closePop`).onclick = () => { draftsOpen = false; renderPopPanels(); };
        pp.querySelectorAll('[data-open-doc]').forEach((b) => b.onclick = () => {
          const found = savedDocs.find((d) => d.id === b.dataset.openDoc); if (!found) return;
          activeDocId = found.id; docTitle = found.name; activeBg = found.bg || cfg.defaultBg; styleMode = found.styleMode || cfg.defaultStyle;
          objects = clone(found.objects || []); rescueOffCanvas(); undoStack = []; redoStack = []; selectedId = null; dirty = false;
          $w('title').value = docTitle; $w('bg').value = activeBg; $w('style').value = styleMode;
          draftsOpen = false; persistStore(); updateSaveBadge(); renderPopPanels(); render();
        });
        pp.querySelectorAll('[data-dup-doc]').forEach((b) => b.onclick = () => {
          const f = savedDocs.find((d) => d.id === b.dataset.dupDoc); if (!f) return;
          savedDocs.unshift({ ...clone(f), id: uid(), name: f.name + ' (Copy)', savedAt: Date.now(), updatedAt: Date.now() });
          persistStore(); updateDraftCount(); renderPopPanels(); ctx.toast('Duplicated board');
        });
        pp.querySelectorAll('[data-exp-doc]').forEach((b) => b.onclick = () => {
          const f = savedDocs.find((d) => d.id === b.dataset.expDoc); if (!f) return;
          ctx.downloadText(JSON.stringify({ app: 'iSmartUtilityKit-Board', version: 3.1, mode, ...f }, null, 2), `${f.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.json`, 'application/json');
        });
        pp.querySelectorAll('[data-del-doc]').forEach((b) => b.onclick = () => {
          if (savedDocs.length <= 1) return;
          savedDocs = savedDocs.filter((d) => d.id !== b.dataset.delDoc);
          if (activeDocId === b.dataset.delDoc) { activeDocId = savedDocs[0].id; objects = clone(savedDocs[0].objects || []); rescueOffCanvas(); docTitle = savedDocs[0].name; $w('title').value = docTitle; }
          persistStore(); updateDraftCount(); renderPopPanels(); render();
        });
        pp.querySelectorAll('[data-rest-ver]').forEach((b) => b.onclick = () => {
          const v = draftVersions.find((x) => x.id === b.dataset.restVer); if (!v) return;
          pushUndo(); objects = clone(v.objects || []); rescueOffCanvas(); activeBg = v.bg || activeBg; styleMode = v.styleMode || styleMode;
          draftsOpen = false; renderPopPanels(); render(); scheduleAutoDraft(); ctx.toast('Restored snapshot (Undo available)');
        });
        pp.querySelectorAll('[data-del-ver]').forEach((b) => b.onclick = () => {
          draftVersions = draftVersions.filter((x) => x.id !== b.dataset.delVer); persistStore(); updateDraftCount(); renderPopPanels();
        });
      } else if (exportOpen) {
        pp.classList.remove('hidden');
        pp.innerHTML = `<div class="toolbar" style="justify-content:space-between;flex-wrap:wrap;gap:6px">
          <div class="toolbar" style="gap:6px">
            <strong class="small">Export:</strong>
            <button type="button" class="btn btn-sm btn-yellow" id="${wbId}_exPng1">PNG (1×)</button>
            <button type="button" class="btn btn-sm btn-yellow" id="${wbId}_exPng2">PNG HD (2×)</button>
            <button type="button" class="btn btn-sm" id="${wbId}_exPngTr">PNG Transparent</button>
            <button type="button" class="btn btn-sm" id="${wbId}_exJpg">JPG</button>
            <button type="button" class="btn btn-sm btn-dark" id="${wbId}_exSvg">SVG (Full Vector)</button>
            <button type="button" class="btn btn-sm btn-dark" id="${wbId}_exPdf">PDF</button>
            <button type="button" class="btn btn-sm" id="${wbId}_exClip">Copy PNG</button>
            <button type="button" class="btn btn-sm" id="${wbId}_exJson">JSON Project</button>
          </div>
          <button type="button" class="btn btn-sm" id="${wbId}_closePop">Close</button>
        </div>`;
        pp.querySelector(`#${wbId}_closePop`).onclick = () => { exportOpen = false; renderPopPanels(); };
        pp.querySelector(`#${wbId}_exPng1`).onclick = () => makeRasterBlob(1, defaultExportBg(), 'image/png', (b) => b && ctx.downloadBlob(b, `${safeSlug()}.png`));
        pp.querySelector(`#${wbId}_exPng2`).onclick = () => makeRasterBlob(2, defaultExportBg(), 'image/png', (b) => b && ctx.downloadBlob(b, `${safeSlug()}-2x.png`));
        pp.querySelector(`#${wbId}_exPngTr`).onclick = () => makeRasterBlob(2, null, 'image/png', (b) => b && ctx.downloadBlob(b, `${safeSlug()}-transparent.png`));
        pp.querySelector(`#${wbId}_exJpg`).onclick = () => makeRasterBlob(2, defaultExportBg(), 'image/jpeg', (b) => b && ctx.downloadBlob(b, `${safeSlug()}.jpg`));
        pp.querySelector(`#${wbId}_exSvg`).onclick = () => ctx.downloadText(exportSvgString(objects, cv.width, cv.height, activeBg), `${safeSlug()}.svg`, 'image/svg+xml');
        pp.querySelector(`#${wbId}_exJson`).onclick = () => ctx.downloadText(JSON.stringify({ app: 'iSmartUtilityKit-Board', version: 3.1, mode, name: docTitle, bg: activeBg, styleMode, objects }, null, 2), `${safeSlug()}.json`, 'application/json');
        pp.querySelector(`#${wbId}_exClip`).onclick = () => makeRasterBlob(2, defaultExportBg(), 'image/png', async (b) => {
          try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': b })]); ctx.toast('Copied HD PNG to clipboard'); }
          catch { ctx.toast('Clipboard image blocked in this browser — use PNG HD download'); }
        });
        pp.querySelector(`#${wbId}_exPdf`).onclick = () => makeRasterBlob(2, defaultExportBg(), 'image/png', async (b) => {
          try {
            const bytes = new Uint8Array(await b.arrayBuffer());
            const d = await window.PDFLib.PDFDocument.create();
            const p = d.addPage([cv.width, cv.height]);
            const im = await d.embedPng(bytes); p.drawImage(im, { x: 0, y: 0, width: cv.width, height: cv.height });
            ctx.downloadBlob(new Blob([await d.save()], { type: 'application/pdf' }), `${safeSlug()}.pdf`);
          } catch (e) { ctx.toast('PDF export failed: ' + e.message); }
        });
      } else if (importOpen) {
        pp.classList.remove('hidden');
        pp.innerHTML = `<div class="toolbar" style="justify-content:space-between;flex-wrap:wrap;gap:6px">
          <div class="toolbar" style="gap:6px">
            <strong class="small">Import:</strong>
            <label class="btn btn-sm btn-yellow" style="cursor:pointer">Open JSON Project<input type="file" accept=".json,application/json" id="${wbId}_imOpen" class="sr-only"></label>
            <label class="btn btn-sm" style="cursor:pointer">Merge JSON onto Canvas<input type="file" accept=".json,application/json" id="${wbId}_imMerge" class="sr-only"></label>
            <label class="btn btn-sm" style="cursor:pointer">Insert Image / SVG<input type="file" accept="image/*" id="${wbId}_imImg" class="sr-only"></label>
            <span class="small muted">Tip: you can also drag &amp; drop files onto the canvas.</span>
          </div>
          <button type="button" class="btn btn-sm" id="${wbId}_closePop">Close</button>
        </div>`;
        pp.querySelector(`#${wbId}_closePop`).onclick = () => { importOpen = false; renderPopPanels(); };
        const doJson = async (f, merge) => {
          if (!f) return;
          try {
            const data = JSON.parse(await f.text());
            const incoming = Array.isArray(data.objects) ? data.objects : (Array.isArray(data) ? data : null);
            if (!incoming) throw new Error('Expected objects array');
            pushUndo();
            if (merge) {
              const idMap = {};
              incoming.forEach((o) => { const nid = uid(); idMap[o.id] = nid; });
              const mapped = incoming.map((o) => ({ ...o, id: idMap[o.id] || uid(), fromId: o.fromId ? (idMap[o.fromId] || null) : null, toId: o.toId ? (idMap[o.toId] || null) : null, x: o.x !== undefined ? o.x + 28 : undefined, y: o.y !== undefined ? o.y + 28 : undefined }));
              objects = [...objects, ...mapped];
              ctx.toast(`Merged ${mapped.length} objects`);
            } else {
              objects = incoming;
              rescueOffCanvas();
              if (data.name) { docTitle = data.name; $w('title').value = docTitle; }
              if (data.bg) { activeBg = data.bg; $w('bg').value = activeBg; }
              if (data.styleMode) { styleMode = data.styleMode; $w('style').value = styleMode; }
              ctx.toast(`Imported ${incoming.length} objects`);
            }
            importOpen = false; renderPopPanels(); render(); scheduleAutoDraft();
          } catch (e) { ctx.toast('Import failed: ' + e.message); }
        };
        pp.querySelector(`#${wbId}_imOpen`).onchange = (e) => doJson(e.target.files?.[0], false);
        pp.querySelector(`#${wbId}_imMerge`).onchange = (e) => doJson(e.target.files?.[0], true);
        pp.querySelector(`#${wbId}_imImg`).onchange = (e) => { insertImageFile(e.target.files?.[0]); importOpen = false; renderPopPanels(); };
      } else {
        pp.classList.add('hidden');
      }
    };

    const insertImageFile = (f) => {
      if (!f) return;
      const fr = new FileReader();
      fr.onload = () => {
        const im = new Image();
        im.onload = () => {
          pushUndo();
          const sc = Math.min(1, 320 / Math.max(im.naturalWidth || 1, im.naturalHeight || 1));
          const obj = { id: uid(), type: 'image', x: 80, y: 80, w: Math.round((im.naturalWidth || 200) * sc), h: Math.round((im.naturalHeight || 200) * sc), src: fr.result, op: 1 };
          imgCache.set(obj.id, im); objects.push(obj); selectedId = obj.id; setTool('select'); render(); scheduleAutoDraft();
          ctx.toast('Inserted image');
        };
        im.src = fr.result;
      };
      fr.readAsDataURL(f);
    };

    // Canvas drag & drop files
    host.addEventListener('dragover', (e) => { if (e.dataTransfer?.types?.includes('Files')) e.preventDefault(); });
    host.addEventListener('drop', async (e) => {
      const f = e.dataTransfer?.files?.[0]; if (!f) return;
      e.preventDefault(); e.stopPropagation();
      if (f.name.toLowerCase().endsWith('.json')) {
        try {
          const data = JSON.parse(await f.text());
          const incoming = Array.isArray(data.objects) ? data.objects : [];
          pushUndo(); objects = incoming; render(); scheduleAutoDraft();
          ctx.toast(`Loaded ${incoming.length} objects from ${f.name}`);
        } catch { ctx.toast('Invalid JSON board file'); }
      } else if (f.type.startsWith('image/') || f.name.toLowerCase().endsWith('.svg')) {
        insertImageFile(f);
      }
    });

    // Pointer interactions (screen-delta drag + 4px threshold prevents click-jump even on tremor/resize)
    cv.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 && e.button !== 1) return;
      const r = cv.getBoundingClientRect();
      const scX = cv.width / Math.max(1, r.width);
      const scY = cv.height / Math.max(1, r.height);
      if (e.button === 1 || tool === 'pan') {
        dragState = { kind: 'pan', sx: e.clientX, sy: e.clientY, px: panX, py: panY, scX, scY };
        try { cv.setPointerCapture(e.pointerId); } catch {}
        return;
      }
      const p = toWorld(e);
      if (tool === 'pen' || tool === 'highlighter') {
        pushUndo();
        const pathObj = { id: uid(), type: 'path', stroke: penColor, sw: tool === 'highlighter' ? sw * 4.5 : sw, highlighter: tool === 'highlighter', pts: [p] };
        objects.push(pathObj); selectedId = null;
        dragState = { kind: 'draw', obj: pathObj, moved: true };
        try { cv.setPointerCapture(e.pointerId); } catch {}
        render(); return;
      }
      if (tool === 'eraser') {
        const hit = hitTest(p.x, p.y);
        if (hit && !hit.locked) { pushUndo(); objects = objects.filter((o) => o.id !== hit.id && o.fromId !== hit.id && o.toId !== hit.id); selectedId = null; render(); scheduleAutoDraft(); }
        dragState = { kind: 'erase', moved: !!hit }; return;
      }
      if (tool === 'sticky') { addShape('sticky', snapVal(p.x - 86), snapVal(p.y - 62)); return; }
      if (tool === 'text') { const t = addShape('text', snapVal(p.x), snapVal(p.y)); openInlineEditor(t); return; }
      if (tool === 'conn') {
        const h = hitTest(p.x, p.y);
        const fromId = h && h.type !== 'path' && h.type !== 'conn' ? h.id : null;
        const fromPort = fromId ? nearestPort(h, p.x, p.y) : '';
        const st = fromId ? portPos(h, fromPort) : p;
        dragState = { kind: 'conn', fromId, fromPort, x1: st.x, y1: st.y, cur: p, moved: true };
        try { cv.setPointerCapture(e.pointerId); } catch {}
        return;
      }
      const anc = hitAnchor(p.x, p.y);
      if (anc) {
        dragState = { kind: 'conn', fromId: anc.obj.id, fromPort: anc.port, x1: anc.x, y1: anc.y, cur: p, moved: true };
        try { cv.setPointerCapture(e.pointerId); } catch {}
        return;
      }
      const sel = objects.find((o) => o.id === selectedId);
      const rTol = Math.max(10, 12 / zoom);
      if (sel && !sel.locked && sel.type !== 'conn' && sel.type !== 'path' && Math.abs(p.x - (sel.x + sel.w)) < rTol && Math.abs(p.y - (sel.y + sel.h)) < rTol) {
        dragState = { kind: 'resize', obj: sel, sx: e.clientX, sy: e.clientY, ow: sel.w, oh: sel.h, scX, scY, moved: false };
        try { cv.setPointerCapture(e.pointerId); } catch {}
        return;
      }
      const hit = hitTest(p.x, p.y);
      if (hit) {
        selectedId = hit.id;
        if (!hit.locked && hit.type !== 'conn' && hit.type !== 'path') {
          dragState = { kind: 'move', obj: hit, sx: e.clientX, sy: e.clientY, startX: hit.x, startY: hit.y, scX, scY, moved: false };
          try { cv.setPointerCapture(e.pointerId); } catch {}
        } else if (hit.type === 'conn') {
          $w('route').value = hit.route || 'elbow'; $w('arrow').value = hit.arrow || 'end';
        }
        if (hit.stroke) $w('sc').value = hit.stroke;
        if (hit.fill && hit.fill.startsWith('#')) $w('fc').value = hit.fill;
        render();
      } else { selectedId = null; render(); }
    });

    cv.addEventListener('pointermove', (e) => {
      if (!dragState) return;
      if (dragState.kind === 'pan') {
        panX = dragState.px + (e.clientX - dragState.sx) * dragState.scX;
        panY = dragState.py + (e.clientY - dragState.sy) * dragState.scY;
        render(false);
        return;
      }
      if (dragState.kind === 'move') {
        const dxS = e.clientX - dragState.sx, dyS = e.clientY - dragState.sy;
        if (!dragState.moved) {
          if (Math.hypot(dxS, dyS) < 4) return;
          dragState.moved = true;
          pushUndo();
        }
        const rawX = snapVal(dragState.startX + (dxS * dragState.scX) / zoom);
        const rawY = snapVal(dragState.startY + (dyS * dragState.scY) / zoom);
        const clamped = clampObjPos(rawX, rawY, dragState.obj.w || 80, dragState.obj.h || 40);
        dragState.obj.x = clamped.x;
        dragState.obj.y = clamped.y;
        render(false);
        return;
      }
      if (dragState.kind === 'resize') {
        const dxS = e.clientX - dragState.sx, dyS = e.clientY - dragState.sy;
        if (!dragState.moved) {
          if (Math.hypot(dxS, dyS) < 4) return;
          dragState.moved = true;
          pushUndo();
        }
        const maxW = Math.max(40, W - dragState.obj.x - 8);
        const maxH = Math.max(30, H - dragState.obj.y - 8);
        dragState.obj.w = Math.min(maxW, Math.max(40, snapVal(dragState.ow + (dxS * dragState.scX) / zoom)));
        dragState.obj.h = Math.min(maxH, Math.max(30, snapVal(dragState.oh + (dyS * dragState.scY) / zoom)));
        render(false);
        return;
      }
      const p = toWorld(e);
      if (dragState.kind === 'draw') {
        dragState.obj.pts.push(p); render(false);
      } else if (dragState.kind === 'erase') {
        const hit = hitTest(p.x, p.y);
        if (hit && !hit.locked) { dragState.moved = true; objects = objects.filter((o) => o.id !== hit.id && o.fromId !== hit.id && o.toId !== hit.id); render(false); }
      } else if (dragState.kind === 'conn') {
        dragState.cur = p;
        const h = hitTest(p.x, p.y);
        if (h && h.type !== 'conn' && h.type !== 'path' && h.id !== dragState.fromId) {
          const tp = nearestPort(h, p.x, p.y); hoverPort = { obj: h, port: tp, ...portPos(h, tp) };
        } else hoverPort = null;
        render(false);
      }
    });

    const endPtr = () => {
      if (!dragState) return;
      const didChange = !!dragState.moved;
      if (dragState.kind === 'conn') {
        pushUndo();
        const conn = {
          id: uid(), type: 'conn', fromId: dragState.fromId || null, fromPort: dragState.fromPort || '',
          toId: hoverPort ? hoverPort.obj.id : null, toPort: hoverPort ? hoverPort.port : '',
          x1: dragState.x1, y1: dragState.y1, x2: hoverPort ? hoverPort.x : dragState.cur.x, y2: hoverPort ? hoverPort.y : dragState.cur.y,
          route: connRoute, arrow: connArrow, stroke: penColor, sw: Math.max(1.5, sw), dash, text: ''
        };
        objects.push(conn); selectedId = conn.id; hoverPort = null; setTool('select');
      }
      if (didChange && ['draw', 'erase', 'move', 'resize', 'conn'].includes(dragState.kind)) scheduleAutoDraft();
      dragState = null; render();
    };
    cv.addEventListener('pointerup', endPtr);
    cv.addEventListener('pointercancel', endPtr);
    cv.addEventListener('dblclick', (e) => { const p = toWorld(e); const h = hitTest(p.x, p.y); if (h) openInlineEditor(h); });
    cv.addEventListener('wheel', (e) => {
      if (e.ctrlKey || !compact) {
        e.preventDefault(); zoom = Math.max(0.3, Math.min(2.6, zoom * (e.deltaY < 0 ? 1.1 : 0.9))); render(false);
      }
    }, { passive: false });

    // Wire Toolbars
    root.querySelectorAll('[data-t]').forEach((b) => b.onclick = () => setTool(b.dataset.t));
    root.querySelectorAll('[data-add-shape]').forEach((b) => b.onclick = () => addShape(b.dataset.addShape));
    root.querySelectorAll('[data-add-sticky]').forEach((b) => b.onclick = () => addShape('sticky', undefined, undefined, { fill: b.dataset.addSticky }));
    root.querySelectorAll('[data-add-sticker]').forEach((b) => b.onclick = () => addShape('sticker', undefined, undefined, { text: b.dataset.addSticker }));
    root.querySelectorAll('[data-add-role]').forEach((b) => b.onclick = () => {
      const role = b.dataset.addRole;
      const map = {
        exec: { text: 'Executive / VP\nName', fill: '#1e293b', stroke: '#0f172a', tc: '#ffffff' },
        mgr: { text: 'Manager / Lead\nTeam', fill: '#dbeafe', stroke: '#1d4ed8' },
        ic: { text: 'Team Member\nRole', fill: '#bbf7d0', stroke: '#166534' },
        ext: { text: 'Advisor / Vendor\nExternal', fill: '#fef08a', stroke: '#a16207' }
      };
      addShape('round', undefined, undefined, { w: 180, h: 62, ...map[role] });
    });
    root.querySelectorAll('[data-add-mm]').forEach((b) => b.onclick = () => addShape('pill', undefined, undefined, { w: 195, h: 64, text: 'Central Topic', fill: '#3554f5', stroke: '#1e3a8a', tc: '#ffffff' }));
    root.querySelectorAll('[data-quick-fill]').forEach((b) => b.onclick = () => {
      fillColor = b.dataset.quickFill; $w('fc').value = fillColor;
      const s = objects.find((x) => x.id === selectedId);
      if (s && s.type !== 'conn' && s.type !== 'path') { pushUndo(); s.fill = fillColor; render(); scheduleAutoDraft(); }
    });
    const addChildBtn = $w('addChild'); if (addChildBtn) addChildBtn.onclick = addChildBranch;

    const undo = () => { if (!undoStack.length) return; redoStack.push(clone(objects)); objects = undoStack.pop(); selectedId = null; syncUndoBtns(); render(); scheduleAutoDraft(); };
    const redo = () => { if (!redoStack.length) return; undoStack.push(clone(objects)); objects = redoStack.pop(); selectedId = null; syncUndoBtns(); render(); scheduleAutoDraft(); };
    $w('undo').onclick = undo;
    $w('redo').onclick = redo;
    $w('dup').onclick = duplicateSel;
    $w('clr').onclick = () => { if (!objects.length) return; pushUndo(); objects = []; selectedId = null; render(); scheduleAutoDraft(); ctx.toast('Canvas cleared (Ctrl+Z to undo)'); };
    $w('tpl').onchange = (e) => {
      const v = e.target.value; if (!v) return;
      pushUndo(); objects = v === 'blank' ? [] : buildTemplate(v); rescueOffCanvas(); selectedId = null; panX = 0; panY = 0; zoom = 1;
      e.target.value = ''; render(); scheduleAutoDraft(); ctx.toast(`Loaded ${v} template`);
    };
    $w('bg').onchange = (e) => { activeBg = e.target.value; render(false); scheduleAutoDraft(); };
    $w('style').onchange = (e) => { styleMode = e.target.value; render(false); scheduleAutoDraft(); };
    $w('sc').oninput = (e) => { penColor = e.target.value; const s = objects.find((x) => x.id === selectedId); if (s) { s.stroke = penColor; render(false); scheduleAutoDraft(); } };
    $w('fc').oninput = (e) => { fillColor = e.target.value; const s = objects.find((x) => x.id === selectedId); if (s && s.type !== 'conn') { s.fill = fillColor; render(false); scheduleAutoDraft(); } };
    $w('sw').oninput = (e) => { sw = +e.target.value; const s = objects.find((x) => x.id === selectedId); if (s) { s.sw = sw; render(false); scheduleAutoDraft(); } };
    $w('dash').onchange = (e) => { dash = e.target.value; const s = objects.find((x) => x.id === selectedId); if (s) { s.dash = dash; render(false); scheduleAutoDraft(); } };
    $w('route').onchange = (e) => { connRoute = e.target.value; const s = objects.find((x) => x.id === selectedId && x.type === 'conn'); if (s) { s.route = connRoute; render(false); scheduleAutoDraft(); } };
    $w('arrow').onchange = (e) => { connArrow = e.target.value; const s = objects.find((x) => x.id === selectedId && x.type === 'conn'); if (s) { s.arrow = connArrow; render(false); scheduleAutoDraft(); } };
    $w('snap').onchange = (e) => { snap = e.target.checked; };
    $w('zm').onclick = () => { zoom = Math.max(0.3, zoom - 0.15); render(false); };
    $w('zp').onclick = () => { zoom = Math.min(2.6, zoom + 0.15); render(false); };
    $w('fit').onclick = () => {
      const n = rescueOffCanvas();
      zoom = 1; panX = 0; panY = 0;
      render(false);
      if (n) { scheduleAutoDraft(); ctx.toast(`Reset view & brought ${n} off-canvas object(s) back`); }
    };
    $w('alignC').onclick = () => {
      const boxObjs = objects.filter((o) => o.type !== 'conn' && o.type !== 'path');
      if (!boxObjs.length) return;
      pushUndo();
      const minX = Math.min(...boxObjs.map((o) => o.x)), maxX = Math.max(...boxObjs.map((o) => o.x + o.w));
      const minY = Math.min(...boxObjs.map((o) => o.y)), maxY = Math.max(...boxObjs.map((o) => o.y + o.h));
      const dx = Math.round((W - (maxX - minX)) / 2 - minX), dy = Math.round((H - (maxY - minY)) / 2 - minY);
      boxObjs.forEach((o) => {
        const c = clampObjPos(o.x + dx, o.y + dy, o.w || 80, o.h || 40);
        o.x = c.x; o.y = c.y;
      });
      panX = 0; panY = 0; zoom = 1; render(); scheduleAutoDraft(); ctx.toast('Centered diagram');
    };
    $w('snapAll').onclick = () => {
      pushUndo();
      objects.forEach((o) => {
        if (o.type !== 'conn' && o.type !== 'path' && o.x !== undefined && !o.locked) {
          const c = clampObjPos(Math.round(o.x / 20) * 20, Math.round(o.y / 20) * 20, o.w || 80, o.h || 40);
          o.x = c.x; o.y = c.y;
        }
      });
      render(); scheduleAutoDraft(); ctx.toast('Snapped all shapes to 20px grid');
    };
    $w('imgInp').onchange = (e) => { insertImageFile(e.target.files?.[0]); e.target.value = ''; };
    $w('kbBtn').onclick = () => { shortcutsOpen = !shortcutsOpen; $w('shortcuts').classList.toggle('hidden', !shortcutsOpen); };

    if (!compact) {
      $w('title').oninput = (e) => { docTitle = e.target.value; scheduleAutoDraft(); };
      $w('newDoc').onclick = () => {
        if (objects.length) saveSnapshotDraft(`${docTitle} (before new)`);
        const now = Date.now();
        const nd = { id: uid(), name: `Untitled ${cfg.label}`, bg: cfg.defaultBg, styleMode: cfg.defaultStyle, objects: [], updatedAt: now, savedAt: now };
        savedDocs.unshift(nd); activeDocId = nd.id; docTitle = nd.name; objects = []; undoStack = []; redoStack = []; selectedId = null; dirty = false;
        $w('title').value = docTitle; persistStore(); updateSaveBadge(); renderPopPanels(); render(); ctx.toast('Started new blank board');
      };
      $w('saveDoc').onclick = () => saveNamedDoc(false);
      $w('draftsBtn').onclick = () => { draftsOpen = !draftsOpen; exportOpen = false; importOpen = false; renderPopPanels(); };
      $w('exportBtn').onclick = () => { exportOpen = !exportOpen; draftsOpen = false; importOpen = false; renderPopPanels(); };
      $w('importBtn').onclick = () => { importOpen = !importOpen; draftsOpen = false; exportOpen = false; renderPopPanels(); };
      $w('recBtn').onclick = () => ctx.sendTo('media-recorder', { boardObjects: clone(objects), boardBg: activeBg }, `Loaded "${docTitle}" into Recorder`);
      $w('focusBtn').onclick = () => {
        focusMode = !focusMode;
        root.classList.toggle('wb-focus-mode', focusMode);
        $w('focusBtn').textContent = focusMode ? '✕ Exit' : '⛶';
      };
    }

    // Scoped keyboard shortcuts
    const onKey = (e) => {
      if (!root.isConnected) { document.removeEventListener('keydown', onKey); return; }
      const inField = /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || '');
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's' && !compact) { e.preventDefault(); saveNamedDoc(false); return; }
      if (inField) return;
      if (e.key === 'Escape' && focusMode) { focusMode = false; root.classList.remove('wb-focus-mode'); $w('focusBtn').textContent = '⛶'; return; }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); if (e.shiftKey) redo(); else undo(); return; }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') { e.preventDefault(); redo(); return; }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd') { e.preventDefault(); duplicateSel(); return; }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'c') {
        const o = objects.find((x) => x.id === selectedId);
        if (o && o.type !== 'conn') { clipboardObj = clone(o); ctx.toast('Copied shape'); }
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'v' && clipboardObj) {
        e.preventDefault(); pushUndo();
        const pos = clampObjPos((clipboardObj.x || 60) + 28, (clipboardObj.y || 60) + 28, clipboardObj.w || 160, clipboardObj.h || 74);
        const copy = { ...clone(clipboardObj), id: uid(), x: pos.x, y: pos.y, locked: false };
        objects.push(copy); selectedId = copy.id; render(); scheduleAutoDraft(); return;
      }
      if (e.key === 'Delete' || e.key === 'Backspace') { if (selectedId) { e.preventDefault(); deleteSel(); } return; }
      if (e.key === ']') { bringOrder(1); return; }
      if (e.key === '[') { bringOrder(-1); return; }
      const km = { v: 'select', p: 'pen', m: 'highlighter', e: 'eraser', n: 'sticky', t: 'text', l: 'conn', h: 'pan' };
      if (km[e.key.toLowerCase()] && !e.ctrlKey && !e.metaKey && !e.altKey) setTool(km[e.key.toLowerCase()]);
    };
    document.addEventListener('keydown', onKey);

    setTool(tool);
    syncUndoBtns();
    updateSaveBadge();
    render();

    return {
      canvas: cv,
      setOverlayTransparent(v) { overlayTransparent = !!v; cv.style.background = v ? 'transparent' : ''; render(false); },
      mountInto(elTarget, transparent = false) {
        overlayTransparent = !!transparent;
        if (transparent) {
          root.classList.add('wb-overlay-mode');
          Object.assign(cv.style, { position: 'absolute', inset: '0', width: '100%', height: '100%', background: 'transparent', borderRadius: '0' });
          elTarget.appendChild(cv);
        } else {
          root.classList.remove('wb-overlay-mode');
          Object.assign(cv.style, { position: '', inset: '', width: '', height: '', background: '', borderRadius: '' });
          host.insertBefore(cv, editor);
        }
        render(false);
      },
      clear() { pushUndo(); objects = []; selectedId = null; render(); },
      undo, redo, render,
      getObjectCount: () => objects.length
    };
  }

  window.ISK_BOARD = { mount, buildTemplate, exportSvgString };

  // ==================== SEPARATE FOCUSED STUDIOS ====================
  // 1. Freehand Whiteboard (WebWhiteboard / Excalidraw style)
  T['whiteboard-studio'] = (box, ctx) => {
    box.innerHTML = `<div class="studio-card" style="padding:12px"></div>`;
    mount(box.firstElementChild, ctx, { mode: 'whiteboard', compact: false, width: 1020, height: 560 });
  };

  // 2. Visio & Flowchart Studio (structured architecture, BPMN, swimlanes, ER)
  T['visio-studio'] = (box, ctx) => {
    box.innerHTML = `<div class="studio-card" style="padding:12px"></div>`;
    mount(box.firstElementChild, ctx, { mode: 'visio', compact: false, width: 1020, height: 560 });
  };

  // 3. Retro & Sticky Note Board (Miro / FigJam style SWOT, Retro, Eisenhower, Empathy)
  T['sticky-board'] = (box, ctx) => {
    box.innerHTML = `<div class="studio-card" style="padding:12px"></div>`;
    mount(box.firstElementChild, ctx, { mode: 'sticky', compact: false, width: 1020, height: 560 });
  };

  // 4. Org Chart & Hierarchy Builder
  T['org-chart-studio'] = (box, ctx) => {
    box.innerHTML = `<div class="studio-card" style="padding:12px"></div>`;
    mount(box.firstElementChild, ctx, { mode: 'org', compact: false, width: 1020, height: 540 });
  };

  // 5. Visual Drag-and-Drop Mind Map Canvas
  T['visual-mindmap'] = (box, ctx) => {
    box.innerHTML = `<div class="studio-card" style="padding:12px"></div>`;
    mount(box.firstElementChild, ctx, { mode: 'mindmap', compact: false, width: 1020, height: 540 });
  };
})();
