document.addEventListener('DOMContentLoaded', () => {
  const toggle = document.querySelector('.menu-toggle');
  const nav = document.querySelector('.main-nav');
  if (toggle && nav) {
    toggle.addEventListener('click', () => {
      const open = nav.classList.toggle('open');
      toggle.setAttribute('aria-expanded', String(open));
    });
    nav.querySelectorAll('a').forEach(link => link.addEventListener('click', () => {
      nav.classList.remove('open');
      toggle.setAttribute('aria-expanded', 'false');
    }));
  }

  const year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();

  const normalizePhoneNumber = (rawValue, callingCode) => {
    const raw = String(rawValue || '').trim();
    if (!raw) return '';

    // On retire les séparateurs usuels, sans modifier les chiffres ni le +.
    const compact = raw.replace(/[\s().\/-]/g, '');
    let normalized;

    if (compact.startsWith('+')) {
      // Un indicatif international saisi par le visiteur est prioritaire.
      normalized = compact;
    } else if (compact.startsWith('00')) {
      normalized = '+' + compact.slice(2);
    } else {
      const digits = compact.replace(/\D/g, '');
      // Le zéro initial est le préfixe national, absent du format E.164.
      normalized = String(callingCode || '+33') + digits.replace(/^0+/, '');
    }

    if (!/^\+[1-9]\d{6,14}$/.test(normalized)) {
      throw new Error('Veuillez vérifier le numéro de téléphone et son indicatif.');
    }
    return normalized;
  };

  const phoneInput = document.getElementById('telephone');
  const phoneError = document.getElementById('telephone-error');
  if (phoneInput && phoneError) {
    phoneInput.addEventListener('input', () => {
      phoneInput.setCustomValidity('');
      phoneError.textContent = '';
    });
  }

  const form = document.getElementById('contact-form');
  const feedback = document.getElementById('form-feedback');
  if (!form || !feedback) return;

  // Préremplir le message lorsque le visiteur arrive depuis la fiche d'un agent.
  const selectedAgent = new URLSearchParams(window.location.search).get('agent');
  const knownAgents = ['Delya', 'Darius', 'Zyra', 'Kael', 'Sora', 'Tarek'];
  const messageField = form.querySelector('[name="message"]');
  if (messageField && knownAgents.includes(selectedAgent)) {
    messageField.value = 'Je souhaite étudier la mise en place de l’agent ' + selectedAgent + ' pour mon activité.';
  }

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (!form.reportValidity()) return;

    const data = new FormData(form);
    const turnstileToken = String(data.get('cf-turnstile-response') || '').trim();
    if (!turnstileToken) {
      feedback.textContent = 'Veuillez valider la vérification anti-robot avant d’envoyer votre demande.';
      return;
    }
    try {
      normalizePhoneNumber(String(data.get('telephone') || ''), String(data.get('indicatif') || '+33'));
      if (phoneError) phoneError.textContent = '';
      if (phoneInput) phoneInput.setCustomValidity('');
    } catch (phoneValidationError) {
      if (phoneInput) {
        phoneInput.setCustomValidity(phoneValidationError.message);
        phoneInput.reportValidity();
      }
      if (phoneError) phoneError.textContent = phoneValidationError.message;
      // Le jeton ne doit pas rester actif après une tentative de soumission invalide.
      if (window.turnstile && typeof window.turnstile.reset === 'function') {
        window.turnstile.reset();
      }
      return;
    }
    const payload = {
      nom: String(data.get('nom') || '').trim(),
      prenom: String(data.get('prenom') || '').trim(),
      entreprise: String(data.get('entreprise') || '').trim(),
      email: String(data.get('email') || '').trim(),
      telephone: normalizePhoneNumber(String(data.get('telephone') || ''), String(data.get('indicatif') || '+33')),
      type_demande: String(data.get('type_demande') || ''),
      message: String(data.get('message') || '').trim(),
      consentement_rgpd: data.get('consentement_rgpd') === 'oui',
      date_soumission: new Date().toISOString(),
      source: 'Site NexProcessIA',
      website: String(data.get('website') || ''),
      turnstile_token: turnstileToken
    };

    const button = form.querySelector('button[type="submit"]');
    const originalButtonText = button ? button.innerHTML : '';
    if (button) {
      button.disabled = true;
      button.textContent = 'Envoi en cours…';
    }
    feedback.classList.remove('success');
    feedback.textContent = '';

    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || !result.success) {
        throw new Error(result.error || 'Impossible de transmettre votre demande.');
      }
      form.reset();
      feedback.classList.add('success');
      feedback.textContent = 'Merci, votre demande a bien été transmise. Nous reviendrons vers vous prochainement.';
    } catch (error) {
      feedback.textContent = 'Votre demande n’a pas pu être envoyée. Vous pouvez nous contacter à contact@nexprocessia.fr.';
    } finally {
      // Les jetons Turnstile sont à usage unique : réinitialiser le widget après chaque tentative.
      if (window.turnstile && typeof window.turnstile.reset === 'function') {
        window.turnstile.reset();
      }
      if (button) {
        button.disabled = false;
        button.innerHTML = originalButtonText;
      }
    }
  });
});
