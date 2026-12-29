# Checklist Técnica RGPD, Lei n.º 58/2019 e CNPD (Portugal)

**Enquadramento Legal:** RGPD (Regulamento UE 2016/679), Lei n.º 58/2019, Lei n.º 41/2004 (Art. 5.º — alterada pela Lei n.º 46/2012) e orientações da CNPD  
**Mantido por:** [TAVARDT Portugal](https://ag.tavardt.com/pt/)

---

## Verificações Técnicas e Legais Obrigatórias

* **Lei n.º 41/2004 Art. 5.º e RGPD (Consentimento Prévio):** Manter `ad_storage`, `ad_user_data`, `ad_personalization` e `analytics_storage` em `denied` antes do carregamento do GTM.
* **Consentimento Livre, Específico e Inequívoco:** Garantir opção de rejeição equivalente à aceitação, sem caixas pré-selecionadas.
* **Bloqueio Declarativo de Píxeis:** Diferir píxeis de terceiros com `type="text/plain" data-tavardt-consent="..."` até autorização expressa.
* **Minimização e Revogação:** Ativar `ads_data_redaction` e disponibilizar revogação imediata (`tavardtResetConsent()`).

---

## Ferramentas de Diagnóstico Online

Valide a implementação das suas etiquetas com a suíte da TAVARDT:

* [Consent Mode v2 & RGPD & CNPD (Lei n.º 58/2019) Validator](https://tools.tavardt.com/pt/validador-consent-mode-v2-rgpd/)
* [TAVARDT Portugal Diagnostic Portal](https://tools.tavardt.com/pt/)

---

## Consultoria Especializada

Para auditoria RGPD e governação de etiquetas em Portugal, contacte a **[TAVARDT Portugal](https://ag.tavardt.com/pt/contacto/)**.
