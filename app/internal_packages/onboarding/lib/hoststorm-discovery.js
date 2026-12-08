/* HOSTSTORM Mail additions, 2026. GPL-3.0-or-later. */
const https = require('https');
const dns = require('dns');
const { domainToASCII } = require('url');
const HOST = 'mail.hoststorm.com.br';
const ENDPOINT = 'https://painel.hoststorm.com.br/api/mail/config';
const cache = new Map();

function settingsFor(email) {
  return {
    imap_host: HOST, imap_port: 993, imap_username: email,
    imap_security: 'SSL / TLS', imap_allow_insecure_ssl: false,
    smtp_host: HOST, smtp_port: 587, smtp_username: email,
    smtp_security: 'STARTTLS', smtp_allow_insecure_ssl: false,
    smtp_verification: 'login', container_folder: 'HOSTSTORM',
  };
}

function deadline(promise, milliseconds, fallback) {
  let timer;
  return Promise.race([promise, new Promise(resolve => {
    timer = setTimeout(() => resolve(fallback), milliseconds);
  })]).finally(() => clearTimeout(timer));
}

function readConfiguration(domain) {
  return new Promise(resolve => {
    let finished = false, timer, request;
    const finish = value => {
      if (finished) return;
      finished = true; clearTimeout(timer); resolve(value);
    };
    timer = setTimeout(() => { finish(null); if (request) request.destroy(); }, 3000);
    request = https.get(ENDPOINT + '?domain=' + encodeURIComponent(domain), {
      headers: {Accept: 'application/json', 'User-Agent': 'HOSTSTORM-Mail/1.0'},
      rejectUnauthorized: true,
    }, response => {
      if (response.statusCode !== 200) { response.resume(); finish(null); return; }
      let body = '', length = 0;
      response.on('data', chunk => {
        length += chunk.length;
        if (length > 8192) { finish(null); response.destroy(); return; }
        body += chunk.toString('utf8');
      });
      response.on('end', () => {
        try { finish(JSON.parse(body)); } catch (_) { finish(null); }
      });
      response.on('error', () => finish(null));
    });
    request.on('error', () => finish(null));
  });
}

function trustedConfiguration(value, domain) {
  return value && value.version === 1 && value.provider === 'hoststorm' && value.domain === domain &&
    value.imap && value.imap.host === HOST && value.imap.port === 993 && value.imap.security === 'tls' &&
    value.smtp && value.smtp.host === HOST && value.smtp.port === 587 && value.smtp.security === 'starttls';
}

async function discoverHoststormSettings(email, options = {}) {
  if (typeof email !== 'string') return null;
  email = email.trim();
  const parts = email.split('@');
  if (parts.length !== 2 || !parts[0] || /\s/.test(email)) return null;
  const domain = domainToASCII(parts[1].toLowerCase().replace(/\.$/, ''));
  if (!domain || domain.length > 253 || !domain.includes('.') || !/^[a-z0-9.-]+$/.test(domain)) return null;
  const now = Date.now();
  if (!options.resolveMx && !options.readConfiguration) {
    const entry = cache.get(domain);
    if (entry && entry.until > now) return entry.hoststorm ? settingsFor(email) : null;
  }
  const resolver = options.resolveMx || (d => new dns.promises.Resolver({timeout: 1000, tries: 1}).resolveMx(d));
  let records = [];
  try { records = await deadline(Promise.resolve().then(() => resolver(domain)), 1800, []); } catch (_) { /* manual setup remains available */ }
  let detected = records.some(r => String(r.exchange || '').toLowerCase().replace(/\.$/, '') === HOST);
  if (!detected) {
    try { detected = !!trustedConfiguration(await (options.readConfiguration || readConfiguration)(domain), domain); } catch (_) { /* offline */ }
  }
  if (!options.resolveMx && !options.readConfiguration) {
    if (cache.size >= 512) cache.delete(cache.keys().next().value);
    cache.set(domain, {until: now + (detected ? 300000 : 30000), hoststorm: detected});
  }
  return detected ? settingsFor(email) : null;
}

module.exports = {discoverHoststormSettings, trustedConfiguration};
