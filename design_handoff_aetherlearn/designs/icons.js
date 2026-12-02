// <l-i n="star" s="20"> — Lucide icon (same set as the codebase's lucide-react), inline SVG tinted with currentColor.
(function () {
  const cache = {};
  const get = (n) => cache[n] || (cache[n] = fetch(`https://unpkg.com/lucide-static@0.300.0/icons/${n}.svg`).then((r) => (r.ok ? r.text() : '')).catch(() => ''));
  if (!customElements.get('l-i')) customElements.define('l-i', class extends HTMLElement {
    static get observedAttributes() { return ['n', 's']; }
    connectedCallback() { this.r(); }
    attributeChangedCallback() { if (this.isConnected) this.r(); }
    r() {
      const n = this.getAttribute('n') || 'circle', s = (this.getAttribute('s') || '18') + 'px';
      const st = this.style;
      st.display = 'inline-flex'; st.width = s; st.height = s; st.flex = 'none'; st.lineHeight = '0';
      this.setAttribute('aria-hidden', 'true');
      const key = n + s; this._k = key;
      get(n).then((svg) => {
        if (this._k !== key || !svg) return;
        this.innerHTML = svg.replace(/width="24"/, `width="${s}"`).replace(/height="24"/, `height="${s}"`);
      });
    }
  });
})();
