import '../site.js';

// Le formulaire ouvre la messagerie du visiteur avec un e-mail prérempli (comportement d'origine conservé).
const form = document.getElementById('contact-form');
const note = document.getElementById('contact-form-note');
const TOPICS = { services: 'Creatix Services', tools: 'Creatix Tools', lab: 'Creatix Lab', infinityplay: 'InfinityPlay' };

const pre = new URLSearchParams(location.search).get('sujet');
if (TOPICS[pre]) {
  const radio = form.querySelector(`input[name="topic"][value="${TOPICS[pre]}"]`);
  if (radio) radio.checked = true;
  if (pre === 'services') form.elements.subject.value = 'Creatix Services — être informé de l\'ouverture';
}

form.addEventListener('submit', e => {
  e.preventDefault();
  form.classList.add('was-validated');
  if (!form.checkValidity()) {
    form.querySelector(':invalid')?.focus();
    note.textContent = 'Merci de compléter les champs indiqués.';
    note.classList.add('is-error');
    return;
  }
  note.classList.remove('is-error');
  const f = form.elements;
  const topic = form.querySelector('input[name="topic"]:checked')?.value || 'Question générale';
  const subject = `[${topic}] ${f.subject.value.trim()}`;
  const body = `Nom : ${f.name.value.trim()}\nE-mail : ${f.email.value.trim()}\nSujet : ${topic}\n\n${f.message.value.trim()}`;
  note.textContent = "Votre messagerie va s'ouvrir. Vérifiez le message puis envoyez-le.";
  location.href = `mailto:ronaapages@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
});
