function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Glassmorphic detail modal for Projects, Skills, Focus, Redbecoz, Socials, and Contact.
 */
export class ModalController {
  constructor(callbacks = {}) {
    this.callbacks = callbacks; // { showToast }
    this.overlay = document.getElementById('modal-overlay');
    this.body = document.getElementById('modal-body');
    this.closeBtn = document.getElementById('modal-close');
    this.isOpen = false;

    this.closeBtn.addEventListener('click', () => this.close());
    this.overlay.addEventListener('click', (e) => {
      if (e.target === this.overlay) this.close();
    });
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.isOpen) {
        this.close();
      }
    });
  }

  open(type, data = null) {
    if (!data) return;
    let html = '';

    switch (type) {
      case 'project':
        html = this._renderProject(data);
        break;
      case 'skill':
        html = this._renderSkill(data);
        break;
      case 'focus':
        html = this._renderFocus(data);
        break;
      case 'redbecoz':
        html = this._renderRedbecoz(data);
        break;
      case 'social':
        html = this._renderSocial(data);
        break;
      case 'contact':
        html = this._renderContact(data);
        break;
      default:
        return;
    }

    this.body.innerHTML = html;
    this.overlay.classList.remove('hidden');
    this.isOpen = true;

    if (type === 'contact') {
      this._wireCopyButton(data.instagramDisplay);
    }
  }

  _wireCopyButton(handle) {
    const btn = document.getElementById('btn-copy-ig');
    if (!btn) return;
    btn.addEventListener('click', async () => {
      let copied = false;
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(handle);
          copied = true;
        }
      } catch {
        copied = false;
      }
      if (!copied) {
        const ta = document.createElement('textarea');
        ta.value = handle;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        try {
          document.execCommand('copy');
          copied = true;
        } catch {
          copied = false;
        }
        ta.remove();
      }

      if (copied) {
        btn.textContent = 'Copied!';
        btn.classList.add('is-copied');
        if (this.callbacks.showToast) {
          this.callbacks.showToast(`Copied ${handle}!`);
        }
        setTimeout(() => {
          btn.textContent = `Copy ${handle}`;
          btn.classList.remove('is-copied');
        }, 1800);
      }
    });
  }

  close() {
    this.overlay.classList.add('hidden');
    this.isOpen = false;
  }

  _renderProject(p) {
    const tagsHtml = p.tags
      .map((t) => `<span class="modal-tag">${escapeHtml(t)}</span>`)
      .join('');
    const listHtml = p.highlights
      .map((h) => `<li>${escapeHtml(h)}</li>`)
      .join('');

    return `
      <span class="modal-badge">${escapeHtml(p.badge)}</span>
      <h2 id="modal-title" class="modal-title">${escapeHtml(p.title)}</h2>
      <div class="modal-subtitle">${escapeHtml(p.subtitle)} · ${escapeHtml(p.repoLabel)}</div>
      <p class="modal-desc">${escapeHtml(p.summary)}</p>
      <div class="modal-tags">${tagsHtml}</div>
      <ul class="modal-list">${listHtml}</ul>
      <a class="modal-cta" href="${escapeHtml(p.url)}" target="_blank" rel="noopener noreferrer">
        Open on GitHub ↗
      </a>
    `;
  }

  _renderSkill(s) {
    const tagsHtml = s.items
      .map((item) => `<span class="modal-tag">${escapeHtml(item)}</span>`)
      .join('');

    return `
      <span class="modal-badge">CORE SKILLSET</span>
      <h2 id="modal-title" class="modal-title">${escapeHtml(s.title)}</h2>
      <p class="modal-desc">${escapeHtml(s.description)}</p>
      <div class="modal-tags">${tagsHtml}</div>
    `;
  }

  _renderFocus(f) {
    const bullets = f.bullets
      .map((b) => `<li>${escapeHtml(b)}</li>`)
      .join('');

    return `
      <span class="modal-badge">CURRENTLY ACTIVE</span>
      <h2 id="modal-title" class="modal-title">${escapeHtml(f.title)}</h2>
      <ul class="modal-list">${bullets}</ul>
    `;
  }

  _renderRedbecoz(profile) {
    return `
      <span class="modal-badge">YOUTUBE · SHORTS & REELS</span>
      <h2 id="modal-title" class="modal-title">${escapeHtml(profile.youtubeName)}</h2>
      <div class="modal-subtitle">Short-form Tech Creator · ${escapeHtml(profile.location)}</div>
      <p class="modal-desc">${escapeHtml(profile.youtubeDescription)}</p>
      <div class="modal-tags">
        <span class="modal-tag">Arch Linux</span>
        <span class="modal-tag">Rust</span>
        <span class="modal-tag">AI-Edited Shorts</span>
        <span class="modal-tag">30–40s Format</span>
        <span class="modal-tag">Automated Pipelines</span>
      </div>
      <a class="modal-cta" href="${escapeHtml(profile.youtubeUrl)}" target="_blank" rel="noopener noreferrer">
        Visit YouTube ↗
      </a>
    `;
  }

  _renderSocial(s) {
    return `
      <span class="modal-badge">CONNECT</span>
      <h2 id="modal-title" class="modal-title">${escapeHtml(s.title)}</h2>
      <div class="modal-subtitle">${escapeHtml(s.handle)}</div>
      <p class="modal-desc">${escapeHtml(s.description)}</p>
      <a class="modal-cta" href="${escapeHtml(s.url)}" target="_blank" rel="noopener noreferrer">
        Open ${escapeHtml(s.title)} ↗
      </a>
    `;
  }

  _renderContact(profile) {
    return `
      <span class="modal-badge ig-badge">LET'S CONNECT · INSTAGRAM</span>
      <h2 id="modal-title" class="modal-title">${escapeHtml(profile.name)}</h2>
      <div class="contact-handle-row">
        <span class="contact-ig-icon" aria-hidden="true"></span>
        <span class="contact-handle">${escapeHtml(profile.instagramDisplay)}</span>
      </div>
      <p class="modal-desc">${escapeHtml(profile.instagramSubtitle)} — always open to interesting Linux ricing ideas, open-source collabs, and tech creator projects.</p>
      <div class="modal-cta-row">
        <a class="modal-cta ig-cta" href="${escapeHtml(profile.instagramUrl)}" target="_blank" rel="noopener noreferrer">
          Open Instagram ↗
        </a>
        <button id="btn-copy-ig" class="modal-secondary-btn" type="button">
          Copy ${escapeHtml(profile.instagramDisplay)}
        </button>
      </div>
      <div class="contact-divider"></div>
      <div class="contact-quick-label">ALSO FIND ME ON</div>
      <div class="contact-links-grid">
        <a class="contact-link-pill" href="${escapeHtml(profile.githubUrl)}" target="_blank" rel="noopener noreferrer">
          <span class="pill-k">GitHub</span>
          <span class="pill-v">@${escapeHtml(profile.githubHandle)} ↗</span>
        </a>
        <a class="contact-link-pill" href="${escapeHtml(profile.youtubeUrl)}" target="_blank" rel="noopener noreferrer">
          <span class="pill-k">YouTube</span>
          <span class="pill-v">${escapeHtml(profile.youtubeName)} ↗</span>
        </a>
        <a class="contact-link-pill" href="${escapeHtml(profile.githubUrl)}" target="_blank" rel="noopener noreferrer">
          <span class="pill-k">Dev Handle</span>
          <span class="pill-v">${escapeHtml(profile.devHandle)} ↗</span>
        </a>
      </div>
    `;
  }
}
