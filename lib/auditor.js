'use strict';

/**
 * TAVARDT Portugal — Google Consent Mode v2 & RGPD & CNPD (Lei n.º 58/2019) Auditor
 * Zero external dependencies (Node.js >= 18).
 */

const V2_SIGNALS = [
  'ad_storage',
  'ad_user_data',
  'ad_personalization',
  'analytics_storage'
];

const UNBLOCKED_TRACKERS = [
  { name: 'Meta Pixel', pattern: /connect\.facebook\.net\/[^"'\s]+\/fbevents\.js|fbq\s*\(\s*['"]init['"]/i },
  { name: 'TikTok Pixel', pattern: /analytics\.tiktok\.com\/i18n\/pixel/i },
  { name: 'LinkedIn Insight', pattern: /snap\.licdn\.com\/li\.lms-analytics\/insight\.min\.js/i },
  { name: 'Hotjar', pattern: /static\.hotjar\.com\/c\/hotjar-/i },
  { name: 'Microsoft Clarity', pattern: /www\.clarity\.ms\/tag\//i }
];

function gradeFromScore(score) {
  if (score >= 95) return 'A+';
  if (score >= 85) return 'A';
  if (score >= 70) return 'B';
  if (score >= 50) return 'C';
  if (score >= 30) return 'D';
  return 'F';
}

/**
 * Extracts balanced object literal from gtag('consent', 'default', Ellipsis).
 */
function extractConsentDefaultCall(source) {
  const callRe = /gtag\s*\(\s*['"]consent['"]\s*,\s*['"]default['"]\s*,\s*\{/ig;
  const m = callRe.exec(source);
  if (!m) return null;
  const braceStart = m.index + m[0].length - 1;
  let depth = 0;
  let inSingle = false;
  let inDouble = false;
  let escaped = false;
  for (let i = braceStart; i < source.length; i++) {
    const ch = source[i];
    if (escaped) {
      escaped = false;
      continue;
    }
    if (ch === '\\') {
      escaped = true;
      continue;
    }
    if (ch === "'" && !inDouble) inSingle = !inSingle;
    else if (ch === '"' && !inSingle) inDouble = !inDouble;
    else if (!inSingle && !inDouble) {
      if (ch === '{') depth++;
      else if (ch === '}') {
        depth--;
        if (depth === 0) {
          return {
            index: m.index,
            body: source.slice(braceStart + 1, i)
          };
        }
      }
    }
  }
  return null;
}

function stripDeferredScripts(html) {
  return html.replace(/<script\b[^>]*type=["']text\/plain["'][^>]*data-tavardt-consent[^>]*>[\s\S]*?<\/script>/gi, '');
}

function auditHtml(html, url = 'local-html') {
  // Strip HTML comments so commented-out tags never trigger false positives
  const source = String(html || '').replace(/<!--[\s\S]*?-->/g, '');
  const checks = [];
  let score = 0;

  const consentDefault = extractConsentDefaultCall(source);
  const tavardtScriptRe = /consent-mode-v2(?:\.min)?\.js/i;
  const hasDefaultDecl = Boolean(consentDefault) || tavardtScriptRe.test(source);

  if (hasDefaultDecl) {
    score += 25;
    checks.push({
      id: 'consent_default',
      label: "Declaração consent default presente",
      passed: true,
      points: 25,
      detail: consentDefault
        ? "Bloco inline gtag(\"consent\", \"default\", ...) detetado."
        : "Script consent-mode-v2.js detetado."
    });
  } else {
    checks.push({
      id: 'consent_default',
      label: "Declaração consent default presente",
      passed: false,
      points: 0,
      detail: "Nenhuma declaração gtag(\"consent\", \"default\", ...) encontrada no HTML inicial."
    });
  }

  const gtmRe = /googletagmanager\.com\/(?:gtm|gtag\/js)/i;
  const gtmMatch = source.match(gtmRe);
  const defaultIdx = consentDefault
    ? consentDefault.index
    : source.search(tavardtScriptRe);

  if (!gtmMatch) {
    score += 20;
    checks.push({
      id: 'execution_order',
      label: "Ordem de execução antes do GTM / gtag.js",
      passed: true,
      points: 20,
      detail: "Nenhuma tag Google (GTM/gtag.js) exposta sem bloqueio prévio."
    });
  } else if (defaultIdx !== -1 && defaultIdx < gtmMatch.index) {
    score += 20;
    checks.push({
      id: 'execution_order',
      label: "Ordem de execução antes do GTM / gtag.js",
      passed: true,
      points: 20,
      detail: "Consent default declarado antes do carregamento de googletagmanager.com."
    });
  } else {
    checks.push({
      id: 'execution_order',
      label: "Ordem de execução antes do GTM / gtag.js",
      passed: false,
      points: 0,
      detail: "RISCO RGPD: GTM/gtag.js carrega antes de consent default."
    });
  }

  const blockToInspect = consentDefault ? consentDefault.body : '';
  const missingSignals = [];
  const nonDeniedSignals = [];

  if (tavardtScriptRe.test(source) && !consentDefault) {
    // TAVARDT runtime guarantees all 4 signals denied
  } else {
    const scriptContext = consentDefault
      ? source.slice(Math.max(0, consentDefault.index - 600), consentDefault.index)
      : '';

    for (const sig of V2_SIGNALS) {
      const literalRe = new RegExp(`['"]?${sig}['"]?\\s*:\\s*['"](granted|denied)['"]`, 'i');
      const mLit = blockToInspect.match(literalRe);
      if (mLit) {
        if (mLit[1].toLowerCase() !== 'denied') nonDeniedSignals.push(sig);
        continue;
      }

      const varRe = new RegExp(`['"]?${sig}['"]?\\s*:\\s*([a-zA-Z_$][\\w$]*)`, 'i');
      const mVar = blockToInspect.match(varRe);
      if (mVar) {
        const varName = mVar[1];
        const varDefRe = new RegExp(`${varName}\\s*=[^;\n]*['"]denied['"]`, 'i');
        if (!varDefRe.test(scriptContext)) {
          nonDeniedSignals.push(sig);
        }
      } else {
        missingSignals.push(sig);
      }
    }
  }

  if (missingSignals.length === 0 && nonDeniedSignals.length === 0 && hasDefaultDecl) {
    score += 25;
    checks.push({
      id: 'v2_signals_denied',
      label: "4 sinais obrigatórios v2 em \"denied\"",
      passed: true,
      points: 25,
      detail: "ad_storage, ad_user_data, ad_personalization e analytics_storage iniciam bloqueados."
    });
  } else {
    const reasons = [];
    if (missingSignals.length) reasons.push("em falta: {list}".replace('{list}', missingSignals.join(', ')));
    if (nonDeniedSignals.length) reasons.push("não negados: {list}".replace('{list}', nonDeniedSignals.join(', ')));
    if (!hasDefaultDecl) reasons.push("bloco default em falta");
    checks.push({
      id: 'v2_signals_denied',
      label: "4 sinais obrigatórios v2 em \"denied\"",
      passed: false,
      points: 0,
      detail: "Falha nos sinais v2 ({reasons}).".replace('{reasons}', reasons.join('; '))
    });
  }

  const hasRedaction = /ads_data_redaction['"]?\s*(?:,|\:)\s*true/i.test(source) || tavardtScriptRe.test(source);
  const hasPassthrough = /url_passthrough['"]?\s*(?:,|\:)\s*true/i.test(source) || tavardtScriptRe.test(source);

  if (hasRedaction && hasPassthrough) {
    score += 10;
    checks.push({
      id: 'redaction_passthrough',
      label: "ads_data_redaction & url_passthrough ativos",
      passed: true,
      points: 10,
      detail: "Redação de GCLID/DCLID e atribuição cookieless ativadas."
    });
  } else {
    checks.push({
      id: 'redaction_passthrough',
      label: "ads_data_redaction & url_passthrough ativos",
      passed: false,
      points: 0,
      detail: "Configuração incompleta (ads_data_redaction={r}, url_passthrough={p}).".replace('{r}', String(hasRedaction)).replace('{p}', String(hasPassthrough))
    });
  }

  // Properly deferred scripts (type="text/plain" data-tavardt-consent) must NOT be flagged as leaks
  const activeHtml = stripDeferredScripts(source);
  const leakedTrackers = UNBLOCKED_TRACKERS
    .filter((t) => t.pattern.test(activeHtml))
    .map((t) => t.name);

  if (leakedTrackers.length === 0) {
    score += 15;
    checks.push({
      id: 'no_unblocked_pixels',
      label: "Sem píxeis de terceiros a disparar antes do consentimento",
      passed: true,
      points: 15,
      detail: "Nenhum píxel direto (Meta, TikTok, LinkedIn, Hotjar, Clarity) exposto no HTML inicial."
    });
  } else {
    checks.push({
      id: 'no_unblocked_pixels',
      label: "Sem píxeis de terceiros a disparar antes do consentimento",
      passed: false,
      points: 0,
      detail: "Píxeis expostos no HTML inicial: {list}.".replace('{list}', leakedTrackers.join(', '))
    });
  }

  const hasPrivacyRef = /privacidade|cookies|rgpd|cnpd|58\/2019|41\/2004/i.test(source);
  if (hasPrivacyRef) {
    score += 5;
    checks.push({
      id: 'jurisdiction_privacy_notice',
      label: "Referência de Privacidade / RGPD & CNPD (Lei n.º 58/2019) detetada",
      passed: true,
      points: 5,
      detail: "Menção a política de privacidade, cookies ou RGPD & CNPD (Lei n.º 58/2019) detetada."
    });
  } else {
    checks.push({
      id: 'jurisdiction_privacy_notice',
      label: "Referência de Privacidade / RGPD & CNPD (Lei n.º 58/2019) detetada",
      passed: false,
      points: 0,
      detail: "Nenhuma referência visível a privacidade / cookies / RGPD & CNPD (Lei n.º 58/2019) encontrada."
    });
  }

  return {
    url,
    score,
    grade: gradeFromScore(score),
    compliant: score >= 80,
    checks,
    timestamp: new Date().toISOString()
  };
}

async function auditUrl(targetUrl, timeoutMs = 15000) {
  let normalized = String(targetUrl || '').trim();
  if (!/^https?:\/\//i.test(normalized)) {
    normalized = `https://${normalized}`;
  }

  const res = await fetch(normalized, {
    redirect: 'follow',
    signal: AbortSignal.timeout(timeoutMs),
    headers: {
      'User-Agent': 'TAVARDT-ConsentMode-Auditor/1.1 (+https://github.com/TAVARDT-Portugal/consent-mode-v2-cnpd-framework)'
    }
  });

  if (!res.ok) {
    throw new Error("HTTP {status} ao aceder a {url}".replace('{status}', String(res.status)).replace('{url}', normalized));
  }

  const ctype = (res.headers.get('content-type') || '').toLowerCase();
  if (ctype && !ctype.includes('text/html') && !ctype.includes('application/xhtml+xml')) {
    throw new Error("Content-Type inválido ({ctype}) para auditoria HTML em {url}".replace('{ctype}', ctype).replace('{url}', normalized));
  }

  const html = await res.text();
  return auditHtml(html, res.url || normalized);
}

function formatMarkdown(report) {
  const statusIcon = report.compliant ? 'PASS' : 'NEEDS WORK';
  const lines = [
    `### Auditoria Consent Mode v2 & RGPD & CNPD (Lei n.º 58/2019) — ${report.url}`,
    ``,
    `**Pontuação:** \`${report.score}/100\` (**Nota ${report.grade}**) | **Estado:** \`${statusIcon}\``,
    ``,
    `| Critério | Estado | Pontos | Detalhe |`,
    `| :--- | :---: | :---: | :--- |`
  ];
  for (const c of report.checks) {
    lines.push(`| ${c.label} | ${c.passed ? 'OK' : 'FAIL'} | ${c.points} | ${c.detail} |`);
  }
  lines.push(``);
  lines.push(`> Gerado por \`@tavardt-pt/consent-mode-v2-framework\` · Validador web: https://tools.tavardt.com/pt/validador-consent-mode-v2-rgpd/`);
  return lines.join('\n');
}

module.exports = {
  auditHtml,
  auditUrl,
  formatMarkdown,
  gradeFromScore
};
