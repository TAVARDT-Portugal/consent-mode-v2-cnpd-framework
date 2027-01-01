<p align="center">
  <a href="https://ag.tavardt.com/pt/">
    <img src="https://ag.tavardt.com/assets/img/tavardt-banner.png" alt="TAVARDT" width="1024" />
  </a>
</p>

# Framework Consent Mode v2 & RGPD & CNPD (Lei n.º 58/2019) (`@tavardt-pt/consent-mode-v2-framework`)

[![CI](https://github.com/TAVARDT-Portugal/consent-mode-v2-cnpd-framework/actions/workflows/ci.yml/badge.svg)](https://github.com/TAVARDT-Portugal/consent-mode-v2-cnpd-framework/actions/workflows/ci.yml)
[![TAVARDT Validador Web](https://img.shields.io/badge/TAVARDT-Validador%20Web-1e00ff.svg)](https://tools.tavardt.com/pt/validador-consent-mode-v2-rgpd/)
[![Zero Dependencies](https://img.shields.io/badge/dependencies-0-brightgreen.svg)](package.json)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

RGPD (Regulamento UE 2016/679), Lei n.º 58/2019, Lei n.º 41/2004 (Art. 5.º: alterada pela Lei n.º 46/2012) e orientações da CNPD: runtime em JavaScript sem dependências + **Auditor CLI via `npx`** + **GitHub Action**.

## Requisitos Legais Locais

" + "
".join(f"* {it}" for it in r['checklist_items']) + "

***

## 1. Audite o seu site em 5 segundos (CLI)

Sem clonar repositórios nem instalar dependências:

```bash
npx @tavardt-pt/consent-mode-v2-framework https://ag.tavardt.com/pt/
```

### Exemplo real de saída no terminal

```text
==============================================================
  TAVARDT: Auditor Consent Mode v2 & RGPD & CNPD (Lei n.º 58/2019)
==============================================================
  Alvo:  https://ag.tavardt.com/pt/
  Pontuação:   [####################] 100/100 (Nota A+)
  Estado:  CONFORME (>= 80)
--------------------------------------------------------------
  [OK]    Declaração consent default presente (+25 pts)
  [OK]    Ordem de execução antes do GTM / gtag.js (+20 pts)
  [OK]    4 sinais obrigatórios v2 em "denied" (+25 pts)
  [OK]    ads_data_redaction & url_passthrough ativos (+10 pts)
  [OK]    Sem píxeis de terceiros a disparar antes do consentimento (+15 pts)
  [OK]    Referência de Privacidade / RGPD & CNPD (Lei n.º 58/2019) detetada (+5 pts)
--------------------------------------------------------------
  Validador web: https://tools.tavardt.com/pt/validador-consent-mode-v2-rgpd/
==============================================================
```

### Opções do CLI (pronto para CI/CD e relatórios)

* `--markdown`: gera tabela pronta para Pull Requests, Notion ou relatórios de cliente.
* `--json`: saída estruturada para automações e monitorização.
* `--strict`: devolve código `1` se a pontuação for inferior a `80`.

***

## 2. Automação no GitHub Actions

Adicione a `.github/workflows/consent-audit.yml`:

```yaml
name: Consent Mode v2 Audit
on: [push, pull_request]

jobs:
  consent-audit:
    runs-on: ubuntu-latest
    steps:
      - uses: TAVARDT-Portugal/consent-mode-v2-cnpd-framework@v1
        with:
          target: https://ag.tavardt.com/pt/
          strict: 'true'
          format: 'markdown'
```

***

## 3. Implementação do Runtime no `<head>`

Insira `consent-mode-v2.js` estritamente **antes** do Google Tag Manager ou `gtag.js`:

```html
<script src="consent-mode-v2.js"></script>
```

### Bloqueio declarativo de píxeis de terceiros (`Meta`, `TikTok`, `Hotjar`, etc.)

Píxeis sem suporte nativo de Consent Mode devem usar `type="text/plain"` e `data-tavardt-consent`:

```html
<script type="text/plain" data-tavardt-consent="marketing">
  fbq('init', 'O_SEU_PIXEL_ID');
  fbq('track', 'PageView');
</script>
```

### API no navegador / npm (persistência automática e TypeScript)

```javascript
window.tavardtUpdateConsent({
  marketing: true,
  analytics: true,
  preferences: false
});

const current = window.tavardtGetConsent();
window.tavardtResetConsent();
```

Ou via npm / bundler (inclui `index.d.ts`):

```bash
npm install @tavardt-pt/consent-mode-v2-framework
```

```ts
import TAVARDTConsent from '@tavardt-pt/consent-mode-v2-framework';

TAVARDTConsent.updateConsent({ marketing: true, analytics: true, preferences: false });
```

***

## 4. Testes Automatizados

```bash
npm test
```

***

## 5. Perguntas Frequentes (FAQ Legal e Técnico em Portugal)

### 1. O que exigem a Lei n.º 41/2004 (Art. 5.º) e a CNPD antes de carregar o GTM?

Exigem consentimento prévio, livre, específico e inequívoco antes de armazenar ou aceder a informação no equipamento terminal do utilizador para fins não estritamente necessários. O estado `denied` antes do GTM assegura esse bloqueio inicial.

### 2. O RGPD e a Lei n.º 58/2019 permitem caixas pré-selecionadas no banner de cookies?

Não. O silêncio ou caixas pré-validadas não constituem consentimento válido. O runtime apenas ativa os sinais após chamada explícita a `window.tavardtUpdateConsent(...)` resultante de ação afirmativa.

### 3. Como impedir o disparo precoce de píxeis Meta, TikTok ou Hotjar?

Utilize `type="text/plain" data-tavardt-consent="marketing"` nesses scripts. O auditor CLI também deteta automaticamente qualquer píxel exposto sem bloqueio no HTML inicial.

### 4. Como garantir a facilidade de revogação prevista no Art. 7.º, n.º 3 do RGPD?

Associe o botão de gestão de cookies a `window.tavardtResetConsent()`, que apaga o registo em `localStorage` e repõe imediatamente todos os sinais não essenciais para `denied`.

### 5. Como auditar um site português no terminal ou em CI/CD?

Execute `npx @tavardt-pt/consent-mode-v2-framework https://o-seu-site.pt --strict` ou configure a GitHub Action para bloquear Pull Requests fora de conformidade.

***

## Ligações Úteis

* **Validador Web Gratuito (Navegador):** https://tools.tavardt.com/pt/validador-consent-mode-v2-rgpd/
* **Portal Corporativo:** https://ag.tavardt.com/pt/
* **Checklist Técnica:** [checklist.md](checklist.md)
* **Contacto Técnico:** https://ag.tavardt.com/pt/contacto/

***

## Licença

Distribuído sob a Licença MIT. Consulte [LICENSE](LICENSE).

© 2027 TAVARDT. Todos os direitos reservados.
