// Embeds a squishy toy in any page:
//   <script src="/squishy/squishy-embed.js" defer></script>
//   <squishy-toy toy="gingerbread"></squishy-toy>      toy can be gingerbread, sock or snowman
// Shows only the cover first and loads when tapped (about 9 MB per toy). Only one toy per page is open at a time. Opening another returns the first one to its cover, so phones do not run out of graphics memory.
(() => {
  const base = new URL('.', document.currentScript.src).href;
  const names = { gingerbread: '姜饼人捏捏乐', sock: '圣诞袜捏捏乐', snowman: '雪人捏捏乐' };
  const css = `
    :host{display:block;position:relative;width:100%;max-width:480px;aspect-ratio:4/5;border-radius:18px;overflow:hidden;background:#d9d2c6}
    :host([hidden]){display:none}
    iframe,button.cover{position:absolute;inset:0;width:100%;height:100%;border:0;padding:0;margin:0;display:block}
    button.cover{cursor:pointer;background:none}
    img{width:100%;height:100%;object-fit:cover;display:block}
    span{position:absolute;left:50%;bottom:22px;transform:translateX(-50%);padding:12px 26px;border-radius:99px;background:#c3202b;color:#fff;font:17px/1.3 "PingFang SC","Noto Sans SC","Microsoft YaHei",sans-serif;white-space:nowrap}
    button.cover:focus-visible{outline:3px solid #3b2116;outline-offset:-6px}`;
  let open = null;
  class SquishyToy extends HTMLElement {
    static observedAttributes = ['toy'];
    connectedCallback() { if (!this.shadowRoot) this.attachShadow({ mode: 'open' }); this.close(); }
    disconnectedCallback() { this.close(); }
    attributeChangedCallback() { if (this.shadowRoot) this.close(); }
    get toy() { const t = this.getAttribute('toy'); return names[t] ? t : 'gingerbread'; }
    shell(node) { const s = document.createElement('style'); s.textContent = css; this.shadowRoot.replaceChildren(s, node); }
    // Back to the cover. Removing the iframe releases graphics memory and sound
    close() {
      if (open === this) open = null;
      const b = document.createElement('button'), i = new Image(), t = document.createElement('span');
      b.type = 'button'; b.className = 'cover'; b.setAttribute('aria-label', '开始玩' + names[this.toy]);
      i.src = `${base}covers/${this.toy}.jpg`; i.alt = ''; i.loading = 'lazy'; t.textContent = '开始捏';
      b.append(i, t); b.addEventListener('click', () => this.play()); this.shell(b);
    }
    play() {
      if (open && open !== this) open.close();
      open = this;
      const f = document.createElement('iframe');
      f.src = `${base}${this.toy}/index.html`; f.title = names[this.toy]; f.allow = 'autoplay; fullscreen';
      this.shell(f); f.addEventListener('load', () => f.focus());
    }
  }
  if (!customElements.get('squishy-toy')) customElements.define('squishy-toy', SquishyToy);
})();
