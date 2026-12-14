const SELECTORS = {
  FEED_HEADER: '.feed-header',
  FEED_UI: '.feed-ui',
  FEATURE_FEED: '.feature-feed',
  FEED_FORM: 'form',
  FEED_ENTRY: "[data-testid='web-feed-entry']",
  ENTRY_HEADER: "[data-testid='entry-header']",
  OWNER_LINK: "a[data-testid='owners-name']",
  KUDOS_BUTTON: "[data-testid='kudos_button']",
  UNFILLED_KUDOS: "svg[data-testid='unfilled_kudos']",
  AVATAR: "a[data-testid='avatar-wrapper']",
  TRAINING_LINK: 'a[href*="/athletes/"][href*="/training"]',
};

const ATHLETE_ID_SCRIPT_PATTERN = /\bathlete_id\s*:\s*['"]?(\d+)|\bvar athleteId\s*=\s*(\d+)/;

export function getLoggedInAthleteId() {
  // The nav's training link always points at the logged-in athlete, on React and legacy pages alike.
  const trainingLink = document.querySelector(SELECTORS.TRAINING_LINK);
  const trainingMatch = trainingLink?.href.match(/\/athletes\/(\d+)/);
  if (trainingMatch) return Number.parseInt(trainingMatch[1], 10);

  // Legacy pages (e.g. club recent activity) expose the id in an inline script.
  for (const script of document.querySelectorAll('script:not([src])')) {
    const match = script.textContent.match(ATHLETE_ID_SCRIPT_PATTERN);
    if (match) return Number.parseInt(match[1] || match[2], 10);
  }

  // Last resort: on some pages the first avatar belongs to another athlete.
  const avatar = document.querySelector(SELECTORS.AVATAR);
  if (avatar?.href) {
    const id = Number.parseInt(avatar.href.split('/').pop(), 10);
    if (!Number.isNaN(id)) return id;
  }

  return null;
}

function animateCount(el, total) {
  const btn = el.closest('button');
  if (btn) btn.disabled = true;

  let current = 0;
  el.textContent = `0 / ${total}`;

  const tick = () => {
    current++;
    el.textContent = `${current} / ${total}`;
    if (current < total) {
      setTimeout(tick, 60);
    } else {
      setTimeout(() => {
        el.textContent = 'Kudo All';
        if (btn) btn.disabled = false;
      }, 2000);
    }
  };

  setTimeout(tick, 60);
}

export function createButton() {
  const wrapper = document.createElement('div');
  wrapper.classList.add('ka-button');
  Object.assign(wrapper.style, {
    position: 'fixed',
    bottom: '24px',
    right: '24px',
    zIndex: '9999',
  });
  wrapper.innerHTML = `
    <button type="button" style="background:#fc5200;color:#fff;border:none;font:inherit;font-size:14px;font-weight:600;line-height:1;border-radius:24px;padding:10px 18px;display:flex;align-items:center;gap:8px;box-shadow:0 4px 14px rgba(0,0,0,0.25);cursor:pointer;">
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 10v11H3V10z"/><path d="M7 10l4-8a2.5 2.5 0 0 1 2.5 2.5V9h5.3a2 2 0 0 1 2 2.4l-1.4 7a2 2 0 0 1-2 1.6H7"/></svg>
      <span class="ka-progress">Kudo All</span>
    </button>
  `.trim();
  wrapper.addEventListener('click', (event) => {
    const count = kudoAllHandler(event);
    const progress = wrapper.querySelector('.ka-progress');
    if (count > 0 && progress) animateCount(progress, count);
  });
  return wrapper;
}

export function kudoAllHandler(event) {
  event?.preventDefault();

  const athleteId = getLoggedInAthleteId();
  let count = 0;

  document.querySelectorAll(SELECTORS.FEED_ENTRY).forEach((entry) => {
    entry.querySelectorAll(SELECTORS.ENTRY_HEADER).forEach((entryHeader) => {
      const activity = entryHeader.parentElement;
      if (!activity) return;

      activity.querySelectorAll(SELECTORS.OWNER_LINK).forEach((link) => {
        if (!link?.href) return;

        const feedAthleteId = Number.parseInt(link.href.split('/').pop(), 10);
        if (feedAthleteId === athleteId) return;

        const btn = activity.querySelector(SELECTORS.KUDOS_BUTTON);
        if (!btn) return;

        if (!btn.querySelector(SELECTORS.UNFILLED_KUDOS)) return;

        btn.click();
        count++;
      });
    });
  });

  return count;
}

export function buttonAlreadyInjected() {
  return !!document.querySelector('.ka-button');
}

export function init() {
  const tryInject = () => {
    if (buttonAlreadyInjected()) return;
    document.body.append(createButton());
  };

  tryInject();

  const observer = new MutationObserver(tryInject);
  observer.observe(document.body, { childList: true, subtree: true });
}
