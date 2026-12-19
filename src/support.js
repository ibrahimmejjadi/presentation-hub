/* "Report a problem or ask for help" (19 Dec 2026). Built to be safe:
   - The app sends NOTHING by itself. The button opens a short Google Form in the user's own web
     browser; the user types the message there, and the form's answers reach the author's mailbox.
   - The author's e-mail address is not in the code, and no network request is made by the app, so the
     strict Content-Security-Policy of the page stays as it is.
   - The form is made by the author with text fields only (message, optional name, optional e-mail, and
     the version and system, which this file fills in). No file upload, so nothing but text can arrive.
   - Dormant by default: the button shows only when the app is built with the form's address, with
       VITE_SUPPORT_FORM=https://docs.google.com/forms/d/e/<ID>/viewform
       VITE_SUPPORT_ENTRIES={"version":"entry.111","system":"entry.222","language":"entry.333"}   (from "Get pre-filled link")
       VITE_SUPPORT_ISSUES=https://github.com/<owner>/<repo>/issues/new/choose   (optional, a public place)
   Only a Google Forms "viewform" address is accepted. */
import { version as APP_VERSION } from '../package.json';
import { esc } from './store.js';

const ENV = (import.meta && import.meta.env) || {};
const FORM = String(ENV.VITE_SUPPORT_FORM || '').trim();
let ENTRIES = {}; try { ENTRIES = JSON.parse(ENV.VITE_SUPPORT_ENTRIES || '{}') || {}; } catch (e) { ENTRIES = {}; }
const ISSUES = /^https:\/\/github\.com\/[A-Za-z0-9._-]+\/[A-Za-z0-9._-]+\/issues(\/new\/choose)?$/.test(String(ENV.VITE_SUPPORT_ISSUES || '')) ? String(ENV.VITE_SUPPORT_ISSUES) : '';
export const SUPPORT_ON = /^https:\/\/docs\.google\.com\/forms\/d\/e\/[A-Za-z0-9_-]{10,}\/viewform$/.test(FORM);

/* A short, harmless description: which app, which system. Nothing personal. */
export function systemText(){
  if (typeof window !== 'undefined' && window.desktop) return 'Windows app';
  const ua = typeof navigator !== 'undefined' ? String(navigator.userAgent || '') : '';
  const os = /Windows/.test(ua) ? 'Windows' : /Android/.test(ua) ? 'Android' : /iPhone|iPad/.test(ua) ? 'iOS' : /Mac OS/.test(ua) ? 'macOS' : /Linux/.test(ua) ? 'Linux' : 'unknown system';
  const br = /Edg\//.test(ua) ? 'Edge' : /Firefox\//.test(ua) ? 'Firefox' : /Chrome\//.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : 'a browser';
  return 'web page, ' + br + ' on ' + os;
}
/* The form's address with the version and system already filled in (and only those). */
export function supportURL(){
  if (!SUPPORT_ON) return '';
  const q = ['usp=pp_url'];
  if (/^entry\.\d+$/.test(ENTRIES.version || '')) q.push(ENTRIES.version + '=' + encodeURIComponent('Presentation Hub ' + APP_VERSION));
  if (/^entry\.\d+$/.test(ENTRIES.system || '')) q.push(ENTRIES.system + '=' + encodeURIComponent(systemText()));
  /* The form's language question starts on English (Google Forms has no default of its own); the visitor can pick another. */
  if (/^entry\.\d+$/.test(ENTRIES.language || '')) q.push(ENTRIES.language + '=English');
  return FORM + '?' + q.join('&');
}
export function supportDialogHTML(){
  return '<h3 id="dlg-title">Report a problem or ask for help</h3>' +
    '<p>Something does not work, or you have a question? This opens a short form in your web browser. You write your message there, and it reaches the author.</p>' +
    '<ul class="plain">' +
    '<li>Your name and e-mail are <b>optional</b>. Give an e-mail only if you want an answer.</li>' +
    '<li>The form already holds the app version and your system (<b>Presentation Hub ' + esc(APP_VERSION) + ', ' + esc(systemText()) + '</b>), and nothing else about you.</li>' +
    '<li>The app itself sends nothing. You can close the form without sending anything.</li>' +
    '<li>Please do not write passwords or private information in the message.</li></ul>' +
    (ISSUES ? '<p class="hint">Prefer a public place? <a href="' + esc(ISSUES) + '" target="_blank" rel="noopener noreferrer">Open an issue on GitHub</a> (everyone can read it).</p>' : '') +
    '<div class="actions"><button class="btn btn-ghost" data-act="dlg-close">Cancel</button><button class="btn btn-primary" data-act="support-open">Open the form</button></div>';
}
export function openSupportForm(){
  const u = supportURL(); if (!u) return false;
  window.open(u, '_blank', 'noopener,noreferrer'); return true;
}
