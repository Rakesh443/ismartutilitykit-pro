import type { ToolContext } from './types/globals';

declare global {
  interface Window {
    __ISK_MOUNT_PHOTO_STUDIO__?: (box: HTMLElement, ctx: ToolContext) => void;
    __ISK_PENDING_PHOTO_MOUNT__?: { box: HTMLElement; ctx: ToolContext } | null;
    __ISK_MOUNT_PDF_STUDIO__?: (box: HTMLElement, ctx: ToolContext) => void;
    __ISK_PENDING_PDF_MOUNT__?: { box: HTMLElement; ctx: ToolContext } | null;
    __ISK_MOUNT_DATA_STUDIO__?: (box: HTMLElement, ctx: ToolContext) => void;
    __ISK_PENDING_DATA_MOUNT__?: { box: HTMLElement; ctx: ToolContext } | null;
    __ISK_MOUNT_DEV_STUDIO__?: (box: HTMLElement, ctx: ToolContext) => void;
    __ISK_PENDING_DEV_MOUNT__?: { box: HTMLElement; ctx: ToolContext } | null;
    __ISK_MOUNT_AUDIO_STUDIO__?: (box: HTMLElement, ctx: ToolContext) => void;
    __ISK_PENDING_AUDIO_MOUNT__?: { box: HTMLElement; ctx: ToolContext } | null;
    __ISK_MOUNT_VIDEO_STUDIO__?: (box: HTMLElement, ctx: ToolContext) => void;
    __ISK_PENDING_VIDEO_MOUNT__?: { box: HTMLElement; ctx: ToolContext } | null;
    __ISK_MOUNT_DESIGN_STUDIO__?: (box: HTMLElement, ctx: ToolContext) => void;
    __ISK_PENDING_DESIGN_MOUNT__?: { box: HTMLElement; ctx: ToolContext } | null;
    __ISK_MOUNT_SECURITY_STUDIO__?: (box: HTMLElement, ctx: ToolContext) => void;
    __ISK_PENDING_SECURITY_MOUNT__?: { box: HTMLElement; ctx: ToolContext } | null;
  }
}

const mountPhotoStudio = async (box: HTMLElement, ctx: ToolContext): Promise<void> => {
  try {
    const mod = await import('./studios/photo/index');
    mod.mountPhotoStudioPro(box, ctx);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    box.innerHTML = `<div class="studio-card" style="padding:24px"><strong>Failed to load Photo Studio Pro</strong><p class="small muted">${ctx.esc(msg)}</p></div>`;
  }
};

const mountPdfStudio = async (box: HTMLElement, ctx: ToolContext): Promise<void> => {
  try {
    const mod = await import('./studios/pdf/index');
    mod.mountPdfStudioPro(box, ctx);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    box.innerHTML = `<div class="studio-card" style="padding:24px"><strong>Failed to load PDF Studio Pro</strong><p class="small muted">${ctx.esc(msg)}</p></div>`;
  }
};

const mountDataStudio = async (box: HTMLElement, ctx: ToolContext): Promise<void> => {
  try {
    const mod = await import('./studios/data/index');
    mod.mountDataStudioPro(box, ctx);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    box.innerHTML = `<div class="studio-card" style="padding:24px"><strong>Failed to load Data &amp; Spreadsheet Studio Pro</strong><p class="small muted">${ctx.esc(msg)}</p></div>`;
  }
};

const mountDevStudio = async (box: HTMLElement, ctx: ToolContext): Promise<void> => {
  try {
    const mod = await import('./studios/dev/index');
    mod.mountDevStudioPro(box, ctx);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    box.innerHTML = `<div class="studio-card" style="padding:24px"><strong>Failed to load Developer Workbench Pro</strong><p class="small muted">${ctx.esc(msg)}</p></div>`;
  }
};

const mountAudioStudio = async (box: HTMLElement, ctx: ToolContext): Promise<void> => {
  try {
    const mod = await import('./studios/audio/index');
    mod.mountAudioStudioPro(box, ctx);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    box.innerHTML = `<div class="studio-card" style="padding:24px"><strong>Failed to load Audio Studio Pro</strong><p class="small muted">${ctx.esc(msg)}</p></div>`;
  }
};

const mountVideoStudio = async (box: HTMLElement, ctx: ToolContext): Promise<void> => {
  try {
    const mod = await import('./studios/video/index');
    mod.mountVideoStudioPro(box, ctx);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    box.innerHTML = `<div class="studio-card" style="padding:24px"><strong>Failed to load Video &amp; GIF Studio Pro</strong><p class="small muted">${ctx.esc(msg)}</p></div>`;
  }
};

const mountDesignStudio = async (box: HTMLElement, ctx: ToolContext): Promise<void> => {
  try {
    const mod = await import('./studios/design/index');
    mod.mountDesignStudioPro(box, ctx);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    box.innerHTML = `<div class="studio-card" style="padding:24px"><strong>Failed to load Design &amp; CSS Studio Pro</strong><p class="small muted">${ctx.esc(msg)}</p></div>`;
  }
};

const mountSecurityStudio = async (box: HTMLElement, ctx: ToolContext): Promise<void> => {
  try {
    const mod = await import('./studios/security/index');
    mod.mountSecurityStudioPro(box, ctx);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    box.innerHTML = `<div class="studio-card" style="padding:24px"><strong>Failed to load Security &amp; File Lab Pro</strong><p class="small muted">${ctx.esc(msg)}</p></div>`;
  }
};

window.PK_TOOLS = window.PK_TOOLS || {};
window.__ISK_MOUNT_PHOTO_STUDIO__ = (box, ctx) => {
  void mountPhotoStudio(box, ctx);
};
window.PK_TOOLS['photo-studio-pro'] = window.__ISK_MOUNT_PHOTO_STUDIO__;

window.__ISK_MOUNT_PDF_STUDIO__ = (box, ctx) => {
  void mountPdfStudio(box, ctx);
};
window.PK_TOOLS['pdf-editor'] = window.__ISK_MOUNT_PDF_STUDIO__;
window.PK_TOOLS['pdf-studio-pro'] = window.__ISK_MOUNT_PDF_STUDIO__;

window.__ISK_MOUNT_DATA_STUDIO__ = (box, ctx) => {
  void mountDataStudio(box, ctx);
};
window.PK_TOOLS['data-studio-pro'] = window.__ISK_MOUNT_DATA_STUDIO__;

window.__ISK_MOUNT_DEV_STUDIO__ = (box, ctx) => {
  void mountDevStudio(box, ctx);
};
window.PK_TOOLS['dev-studio-pro'] = window.__ISK_MOUNT_DEV_STUDIO__;

window.__ISK_MOUNT_AUDIO_STUDIO__ = (box, ctx) => {
  void mountAudioStudio(box, ctx);
};
window.PK_TOOLS['audio-studio-pro'] = window.__ISK_MOUNT_AUDIO_STUDIO__;

window.__ISK_MOUNT_VIDEO_STUDIO__ = (box, ctx) => {
  void mountVideoStudio(box, ctx);
};
window.PK_TOOLS['media-video-pro'] = window.__ISK_MOUNT_VIDEO_STUDIO__;

window.__ISK_MOUNT_DESIGN_STUDIO__ = (box, ctx) => {
  void mountDesignStudio(box, ctx);
};
window.PK_TOOLS['design-css-pro'] = window.__ISK_MOUNT_DESIGN_STUDIO__;

window.__ISK_MOUNT_SECURITY_STUDIO__ = (box, ctx) => {
  void mountSecurityStudio(box, ctx);
};
window.PK_TOOLS['security-files-pro'] = window.__ISK_MOUNT_SECURITY_STUDIO__;

// Flush any route visit that fired before this ES module finished evaluating
if (window.__ISK_PENDING_PHOTO_MOUNT__) {
  const { box, ctx } = window.__ISK_PENDING_PHOTO_MOUNT__;
  window.__ISK_PENDING_PHOTO_MOUNT__ = null;
  void mountPhotoStudio(box, ctx);
}
if (window.__ISK_PENDING_PDF_MOUNT__) {
  const { box, ctx } = window.__ISK_PENDING_PDF_MOUNT__;
  window.__ISK_PENDING_PDF_MOUNT__ = null;
  void mountPdfStudio(box, ctx);
}
if (window.__ISK_PENDING_DATA_MOUNT__) {
  const { box, ctx } = window.__ISK_PENDING_DATA_MOUNT__;
  window.__ISK_PENDING_DATA_MOUNT__ = null;
  void mountDataStudio(box, ctx);
}
if (window.__ISK_PENDING_DEV_MOUNT__) {
  const { box, ctx } = window.__ISK_PENDING_DEV_MOUNT__;
  window.__ISK_PENDING_DEV_MOUNT__ = null;
  void mountDevStudio(box, ctx);
}
if (window.__ISK_PENDING_AUDIO_MOUNT__) {
  const { box, ctx } = window.__ISK_PENDING_AUDIO_MOUNT__;
  window.__ISK_PENDING_AUDIO_MOUNT__ = null;
  void mountAudioStudio(box, ctx);
}
if (window.__ISK_PENDING_VIDEO_MOUNT__) {
  const { box, ctx } = window.__ISK_PENDING_VIDEO_MOUNT__;
  window.__ISK_PENDING_VIDEO_MOUNT__ = null;
  void mountVideoStudio(box, ctx);
}
if (window.__ISK_PENDING_DESIGN_MOUNT__) {
  const { box, ctx } = window.__ISK_PENDING_DESIGN_MOUNT__;
  window.__ISK_PENDING_DESIGN_MOUNT__ = null;
  void mountDesignStudio(box, ctx);
}
if (window.__ISK_PENDING_SECURITY_MOUNT__) {
  const { box, ctx } = window.__ISK_PENDING_SECURITY_MOUNT__;
  window.__ISK_PENDING_SECURITY_MOUNT__ = null;
  void mountSecurityStudio(box, ctx);
}

// Register selective offline Service Worker (HTTPS or localhost/loopback only)
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js', { scope: './' }).catch(() => undefined);
  });
}

// Capture PWA install prompt for optional UI trigger
window.addEventListener('beforeinstallprompt', (e) => {
  (window as unknown as { __ISK_INSTALL_PROMPT__?: Event }).__ISK_INSTALL_PROMPT__ = e;
});
