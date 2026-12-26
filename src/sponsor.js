/* "Sponsor my work" (26 Dec 2026): a button on the home page only, never on slides or while
   presenting. It opens the sponsor page in the person's web browser; the app sends nothing and
   never sees any payment. */
export const SPONSOR_GITHUB = 'https://github.com/sponsors/ibrahimmejjadi';
/* The author's PayPal.Me address. Empty: the "Card or PayPal" choice does not show. */
export const SPONSOR_PAYPAL = '';

const HEART = '<svg width="18" height="18" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M8 13.5S2 10 2 6a3 3 0 0 1 6-1 3 3 0 0 1 6 1c0 4-6 7.5-6 7.5z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>';
export const SPONSOR_BTN = '<button type="button" class="btn btn-primary sponsor-btn" data-act="sponsor">' + HEART + 'Sponsor my work</button>';

function choice(act, title, text, go, kind){
  return '<div class="sp-card"><b>' + title + '</b><span>' + text + '</span><button type="button" class="btn ' + kind + ' sm" data-act="' + act + '">' + go + '</button></div>';
}
export function sponsorDialogHTML(){
  return '<h3 id="dlg-title">Sponsor my work</h3><p>Presentation Hub is free. If it helps you, you can support me.</p>' +
    '<div class="sp-cards">' + choice('sponsor-github', 'GitHub Sponsors', 'Monthly or one time. You need a GitHub account.', 'Open GitHub', 'btn-primary') +
    (SPONSOR_PAYPAL ? choice('sponsor-paypal', 'Card or PayPal', 'A single payment through PayPal.', 'Open PayPal', 'btn-ghost') : '') + '</div>' +
    '<p class="hint">The page opens in your web browser. This app never sees your payment details.</p>' +
    '<div class="actions"><button type="button" class="btn btn-ghost" data-act="dlg-close">Close</button></div>';
}
export function openSponsor(act){
  const u = act === 'sponsor-paypal' ? SPONSOR_PAYPAL : SPONSOR_GITHUB;
  if (u) window.open(u, '_blank', 'noopener,noreferrer');
}
