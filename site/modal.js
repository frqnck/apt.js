// The site's modal: shows the README, the changelog or the test pages without leaving the page.
// Nothing here loads up front: the first click on a [data-m] link loads this file with
// $.src() (see the head script), then M(link) opens the dialog. Documents are fetched with
// $.ajax() and pages are framed. The link's href stays the fallback (new tab, no JS).
(() => {
  let dlg;
  const css = `
#md { border: 1px solid var(--line); border-radius: 16px; padding: 0; width: min(920px, 94vw); height: min(86vh, 900px); max-height: none; background: var(--bg); color: var(--fg); box-shadow: 0 30px 80px #0009 }
#md[open] { display: flex; flex-direction: column; animation: mdin .25s ease }
#md::backdrop { background: #05061099; backdrop-filter: blur(4px) }
@keyframes mdin { from { opacity: 0; transform: translateY(14px) scale(.98) } }
.mh { display: flex; gap: 14px; align-items: center; padding: 10px 12px 10px 20px; border-bottom: 1px solid var(--line) }
.mh b { flex: 1 }
.mh a { color: var(--mute); font-size: .85rem }
.mh button { font: inherit; font-size: 1.1rem; line-height: 1; padding: 7px 10px; border: 1px solid var(--line); border-radius: 8px; background: var(--card); color: var(--fg); cursor: pointer }
.mb { flex: 1; overflow: auto; -webkit-overflow-scrolling: touch }
.mb iframe { display: block; border: 0; width: 100%; height: 100%; background: #fff }
.md { padding: 6px 28px 28px; line-height: 1.65 }
.md h1 { font-size: 1.8rem; letter-spacing: -.02em; view-transition-name: none }
.md h2 { margin-top: 1.8em; border-bottom: 1px solid var(--line); padding-bottom: .3em }
.md pre { background: var(--card); border: 1px solid var(--line); border-radius: 10px; padding: 14px; overflow: auto; font-size: .85rem }
.md code { color: var(--code); font-size: .9em }
.md pre code { color: inherit }
.md table { border-collapse: collapse; display: block; overflow: auto }
.md td, .md th { border: 1px solid var(--line); padding: 6px 10px; text-align: left; vertical-align: top }
.md blockquote { margin: 0; padding: 2px 16px; border-left: 3px solid var(--a); color: var(--mute) }
.md details { margin: 10px 0 }
.md img { max-width: 100% }`;

  window.M = (a) => {
    if (!dlg) {
      document.head.insertAdjacentHTML('beforeend', '<style>' + css + '</style>');
      dlg = $('<dialog id="md" aria-labelledby="mt"><div class="mh"><b id="mt"></b>' +
        '<a target="_blank" rel="noopener">Open in a new tab ↗</a>' +
        '<button aria-label="Close">✕</button></div><div class="mb"></div></dialog>')[0];
      document.body.append(dlg);
      // Close on the ✕ or a click on the backdrop; Esc is native. Empty it once closed.
      $(dlg).on('click', (e) => { if (e.target == dlg || e.target.closest('.mh button')) dlg.close(); })
        .on('close', () => $('.mb', dlg).html(''));
    }
    const src = a.dataset.m, body = $('.mb', dlg);
    $('#mt').html(a.textContent);
    $('.mh a', dlg)[0].href = a.href;

    if (/\.html$/.test(src) && !/^test\//.test(src)) {
      // A document fragment rendered at build time from the repository's Markdown
      body.html('<p class="md">Loading…</p>');
      $.ajax(src).then((html) => body.html('<article class="md">' + html + '</article>'),
        () => body.html('<p class="md">Could not load it. <a href="' + a.href + '">Open it on GitHub</a>.</p>'));
    } else {
      body.html('<iframe title="' + (a.textContent) + '"></iframe>');
      $('iframe', dlg)[0].src = src;
    }
    dlg.showModal();
    body[0].scrollTop = 0;
  };
})();
