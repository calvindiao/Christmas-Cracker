// Saves or shares a picture. Used by the card and the sender page
/** Saves a picture. Returns 'saved' | 'declined' | 'manual'. manual means the user should long-press the picture */
export async function save(blob, filename) {
  const inClaude = !!window.claude?.use;
  if (inClaude) {
    const d = await Promise.race([window.claude.use('downloads').catch(() => null), new Promise(r => setTimeout(r, 2500, null))]);
    if (!d) return 'manual';
    try { await d.save({ filename, data: blob }); return 'saved'; } catch { return 'declined'; }
  }
  const file = new File([blob], filename, { type: blob.type });
  if (/iP(hone|ad|od)|Android/.test(navigator.userAgent) && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return 'saved'; } catch (e) { if (e.name === 'AbortError') return 'declined'; }
  }
  if (/MicroMessenger/i.test(navigator.userAgent)) return 'manual';
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = filename; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000); return 'saved';
}
