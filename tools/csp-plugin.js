/* Adds a strict Content-Security-Policy to the built page (security audit, 19 Dec 2026).
   The page has exactly one script that runs (the app, inlined by vite-plugin-singlefile); the plugin
   computes its SHA-256 and allows only that, so no other script (for example one injected through a
   hostile deck file) can run. Also: nothing may load from or talk to the internet (but the online quiz room, if set), no plugins, no
   forms, no <base>. Styles stay "unsafe-inline" because the slides are positioned with style attributes.
   Put it AFTER viteSingleFile() in the plugin list. */
import { createHash } from 'node:crypto';

export function cspPlugin(){
  let relay = '';
  return {
    name: 'ph-csp',
    enforce: 'post',
    /* The one address the page may talk to: the online quiz room, when the build has one. */
    configResolved(c){ const u = c.env && c.env.VITE_QUIZ_RELAY; if (u) relay = ' ' + new URL(u).origin.replace(/^http/, 'ws');
      /* The website loads the quiz music as a file beside the page. */
      if (c.env && c.env.VITE_MUSIC_URL) relay += " 'self'"; },
    generateBundle(_, bundle){
      Object.keys(bundle).forEach(function(name){
        const f = bundle[name];
        if (f.type !== 'asset' || !/\.html$/.test(f.fileName)) return;
        let html = String(f.source), hashes = [];
        html.replace(/<script\b([^>]*)>([\s\S]*?)<\/script>/g, function(all, attrs, code){
          if (/type\s*=\s*["']?application\/json/i.test(attrs) || /\bsrc\s*=/.test(attrs)) return all;
          hashes.push("'sha256-" + createHash('sha256').update(code, 'utf8').digest('base64') + "'");
          return all;
        });
        if (!hashes.length) throw new Error('csp plugin: no inline script found, the build changed');
        const policy = [
          "default-src 'none'",
          'script-src ' + hashes.join(' '),
          "style-src 'unsafe-inline'",
          "img-src 'self' data: blob:",
          'media-src data: blob:',
          'font-src data:',
          'connect-src data: blob:' + relay,
          "object-src 'none'",
          "base-uri 'none'",
          "form-action 'none'"
        ].join('; ');
        if (!/<head>/i.test(html)) throw new Error('csp plugin: no <head> in the page');
        html = html.replace(/<head>/i, '<head>\n<meta http-equiv="Content-Security-Policy" content="' + policy + '">\n<meta name="referrer" content="no-referrer">');
        f.source = html;
      });
    }
  };
}
