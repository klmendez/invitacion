const scenes = [...document.querySelectorAll('.scene')];
const progressBar = document.querySelector('#progressBar');
const targetDate = new Date('2026-09-03T14:00:00-05:00');
const mobileQuery = window.matchMedia('(max-width: 700px)');
let introductionTimer;
let experiencePaused = false;
const scheduledTasks = new Set();

function scheduleTask(callback, delay) {
  const task = {
    callback,
    remaining: delay,
    startedAt: 0,
    id: null,
    start() {
      if (experiencePaused || this.id !== null) return;
      this.startedAt = Date.now();
      this.id = window.setTimeout(() => {
        this.id = null;
        scheduledTasks.delete(this);
        this.callback();
      }, this.remaining);
    },
    pause() {
      if (this.id === null) return;
      window.clearTimeout(this.id);
      this.id = null;
      this.remaining = Math.max(0, this.remaining - (Date.now() - this.startedAt));
    },
    cancel() {
      if (this.id !== null) window.clearTimeout(this.id);
      this.id = null;
      scheduledTasks.delete(this);
    }
  };

  scheduledTasks.add(task);
  task.start();
  return task;
}

function cancelTask(task) {
  if (task) task.cancel();
}

if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

function resetToCover() {
  document.body.classList.remove('invitation-started');
  window.scrollTo(0, 0);
  document.querySelector('#invitation').scrollTo(0, 0);
}

window.addEventListener('pageshow', resetToCover);

const observer = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) entry.target.classList.add('active');
  });
}, { threshold: 0.55 });

scenes.forEach((scene) => observer.observe(scene));

const peopleScene = document.querySelector('#nosotras');
const peopleObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (!entry.isIntersecting) {
      peopleScene.classList.remove('people-running');
      return;
    }

    peopleScene.classList.remove('people-running');
    void peopleScene.offsetWidth;
    peopleScene.classList.add('people-running');
  });
}, { threshold: 0.65 });

peopleObserver.observe(peopleScene);

let titleWordIndex = 0;
document.querySelectorAll('#trabajo .model-word').forEach((word) => {
  word.classList.add('title-word');
  word.style.setProperty('--word-delay', `${titleWordIndex * 0.09}s`);
  titleWordIndex += 1;
});

document.querySelectorAll('#trabajo .topic, #trabajo .title-foot span').forEach((container) => {
  [...container.childNodes].forEach((node) => {
    if (node.nodeType !== Node.TEXT_NODE || !node.textContent.trim()) return;
    const fragment = document.createDocumentFragment();
    node.textContent.split(/(\s+)/).forEach((part) => {
      if (!part.trim()) {
        fragment.appendChild(document.createTextNode(part));
        return;
      }
      const word = document.createElement('span');
      word.className = 'title-word';
      word.textContent = part;
      word.style.setProperty('--word-delay', `${titleWordIndex * 0.045}s`);
      titleWordIndex += 1;
      fragment.appendChild(word);
    });
    node.replaceWith(fragment);
  });
});

const titleScene = document.querySelector('#trabajo');
const titleEntranceObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (!entry.isIntersecting) {
      titleScene.classList.remove('title-running', 'title-exiting');
      return;
    }

    titleScene.classList.remove('title-running', 'title-exiting');
    void titleScene.offsetWidth;
    titleScene.classList.add('title-running');
  });
}, { threshold: 0.65 });

titleEntranceObserver.observe(titleScene);

const introduction = document.querySelector('#introduccion');
const introductionObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    cancelTask(introductionTimer);

    if (!entry.isIntersecting) {
      introduction.classList.remove('sequence-running');
      return;
    }

    introduction.classList.remove('sequence-running');
    void introduction.offsetWidth;
    introduction.classList.add('sequence-running');

    introductionTimer = scheduleTask(() => {
      document.querySelector('#momento').scrollIntoView({
        behavior: 'smooth',
        block: 'start',
        inline: 'start'
      });
    }, 8500);
  });
}, { threshold: 0.75 });

introductionObserver.observe(introduction);

document.querySelectorAll('.moment-line').forEach((line, lineIndex) => {
  const icon = line.querySelector('.graduation-icon');
  if (icon) icon.remove();
  const text = line.textContent;
  line.textContent = '';
  [...text].forEach((character, characterIndex) => {
    const letter = document.createElement('span');
    const direction = characterIndex % 2 === 0 ? -1 : 1;
    letter.className = 'explosive-letter';
    letter.textContent = character === ' ' ? '\u00a0' : character;
    letter.style.setProperty('--burst-x', `${direction * (35 + characterIndex * 8)}px`);
    letter.style.setProperty('--burst-y', `${((characterIndex % 3) - 1) * 70 - lineIndex * 12}px`);
    letter.style.setProperty('--burst-rotate', `${direction * (18 + characterIndex * 5)}deg`);
    line.appendChild(letter);
  });
  if (icon) {
    icon.style.setProperty('--burst-x', '95px');
    icon.style.setProperty('--burst-y', '-90px');
    icon.style.setProperty('--burst-rotate', '110deg');
    line.appendChild(icon);
  }
});

function autoAdvance(sourceId, targetId, delay, beforeAdvance) {
  let timer;
  let effectTimer;
  const source = document.getElementById(sourceId);
  const target = document.getElementById(targetId);
  const autoObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      cancelTask(timer);
      cancelTask(effectTimer);
      if (!entry.isIntersecting) {
        source.classList.remove('is-exploding');
        source.classList.remove('title-exiting');
        return;
      }

      if (beforeAdvance) {
        effectTimer = scheduleTask(() => {
          source.classList.add('is-exploding');
          beforeAdvance();
        }, Math.max(0, delay - 900));
      }

      timer = scheduleTask(() => {
        target.scrollIntoView({ behavior: 'smooth', block: 'start', inline: 'start' });
      }, delay);
    });
  }, { threshold: 0.75 });

  autoObserver.observe(source);
}

autoAdvance('momento', 'trabajo', 5500, () => {});
autoAdvance('trabajo', 'nosotras', 8500, () => {
  document.querySelector('#trabajo').classList.add('title-exiting');
});
autoAdvance('nosotras', 'evaluadores', 8000);
autoAdvance('evaluadores', 'invitacion', 7000);
autoAdvance('invitacion', 'cuenta', 9000);
autoAdvance('cuenta', 'registro', 7000);

document.querySelectorAll('[data-scroll]').forEach((button) => {
  button.addEventListener('click', () => {
    if (button.classList.contains('enter-button')) {
      document.body.classList.add('invitation-started');
    }
    document.getElementById(button.dataset.scroll)?.scrollIntoView({ behavior: 'smooth' });
  });
});

const playbackControl = document.querySelector('#playbackControl');
playbackControl.addEventListener('click', () => {
  experiencePaused = !experiencePaused;
  document.body.classList.toggle('experience-paused', experiencePaused);
  playbackControl.classList.toggle('is-paused', experiencePaused);
  playbackControl.setAttribute('aria-pressed', String(experiencePaused));
  playbackControl.setAttribute('aria-label', experiencePaused ? 'Reanudar experiencia' : 'Pausar experiencia');

  scheduledTasks.forEach((task) => {
    if (experiencePaused) task.pause();
    else task.start();
  });
});

function goToNextScene() {
  if (!document.body.classList.contains('invitation-started') || experiencePaused) return;

  const horizontal = mobileQuery.matches;
  const viewportCenter = horizontal ? window.innerWidth / 2 : window.innerHeight / 2;
  const currentIndex = scenes.reduce((closestIndex, scene, index) => {
    const rect = scene.getBoundingClientRect();
    const sceneCenter = horizontal ? rect.left + rect.width / 2 : rect.top + rect.height / 2;
    const closestRect = scenes[closestIndex].getBoundingClientRect();
    const closestCenter = horizontal
      ? closestRect.left + closestRect.width / 2
      : closestRect.top + closestRect.height / 2;
    return Math.abs(sceneCenter - viewportCenter) < Math.abs(closestCenter - viewportCenter)
      ? index
      : closestIndex;
  }, 0);

  scenes[currentIndex + 1]?.scrollIntoView({
    behavior: 'smooth',
    block: 'start',
    inline: 'start'
  });
}

function isInteractiveTarget(target) {
  return Boolean(target.closest('button, a, input, select, textarea, label, form'));
}

let lastTap = { time: 0, x: 0, y: 0 };
let lastManualAdvance = 0;
const invitation = document.querySelector('#invitation');

invitation.addEventListener('pointerup', (event) => {
  if (event.pointerType !== 'touch' || isInteractiveTarget(event.target)) return;

  const now = Date.now();
  const closeInTime = now - lastTap.time < 350;
  const closeInSpace = Math.hypot(event.clientX - lastTap.x, event.clientY - lastTap.y) < 32;

  if (closeInTime && closeInSpace) {
    event.preventDefault();
    lastManualAdvance = now;
    lastTap.time = 0;
    goToNextScene();
    return;
  }

  lastTap = { time: now, x: event.clientX, y: event.clientY };
});

invitation.addEventListener('dblclick', (event) => {
  if (isInteractiveTarget(event.target) || Date.now() - lastManualAdvance < 500) return;
  goToNextScene();
});

function pad(value) {
  return String(value).padStart(2, '0');
}

function updateCountdown() {
  const difference = Math.max(0, targetDate.getTime() - Date.now());
  const totalSeconds = Math.floor(difference / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  document.querySelector('#days').textContent = pad(days);
  document.querySelector('#hours').textContent = pad(hours);
  document.querySelector('#minutes').textContent = pad(minutes);
  document.querySelector('#seconds').textContent = pad(seconds);
  document.querySelector('#formDays').textContent = pad(days);
  document.querySelector('#formHours').textContent = pad(hours);
  document.querySelector('#formMinutes').textContent = pad(minutes);
  document.querySelector('#formSeconds').textContent = pad(seconds);
}

updateCountdown();
setInterval(updateCountdown, 1000);

function updateProgress() {
  const invitation = document.querySelector('#invitation');
  const isMobile = mobileQuery.matches;
  const scrollableDistance = isMobile
    ? invitation.scrollWidth - invitation.clientWidth
    : document.documentElement.scrollHeight - window.innerHeight;
  const currentPosition = isMobile ? invitation.scrollLeft : window.scrollY;
  const progress = scrollableDistance > 0 ? (currentPosition / scrollableDistance) * 100 : 0;
  progressBar.style.width = `${progress}%`;
}

window.addEventListener('scroll', updateProgress, { passive: true });
document.querySelector('#invitation').addEventListener('scroll', updateProgress, { passive: true });
mobileQuery.addEventListener('change', updateProgress);
updateProgress();

const form = document.querySelector('#rsvpForm');
const success = document.querySelector('#success');

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const submitButton = form.querySelector('button[type="submit"]');
  const originalLabel = submitButton.innerHTML;

  submitButton.disabled = true;
  submitButton.textContent = 'Guardando…';

  try {
    const requestData = new FormData(form);
    const response = await fetch('/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams(requestData).toString()
    });

    if (!response.ok) throw new Error('No fue posible registrar la asistencia.');

    const confirmationName = String(requestData.get('name') || 'Invitado/a').trim();
    const randomValues = new Uint32Array(1);
    crypto.getRandomValues(randomValues);
    const confirmationCode = `INV-${randomValues[0].toString(36).slice(-6).toUpperCase().padStart(6, '0')}`;
    document.querySelector('#guestName').textContent = confirmationName;
    document.querySelector('#passCode').textContent = confirmationCode;

    form.hidden = true;
    success.hidden = false;
    success.animate([
      { opacity: 0, transform: 'translateY(15px)' },
      { opacity: 1, transform: 'translateY(0)' }
    ], { duration: 600, easing: 'ease-out', fill: 'forwards' });
    scheduleTask(() => {
      document.querySelector('#final').scrollIntoView({
        behavior: 'smooth',
        block: 'start',
        inline: 'start'
      });
    }, 3500);
  } catch (error) {
    submitButton.disabled = false;
    submitButton.innerHTML = originalLabel;
    window.alert(error.message);
  }
});
