// Main application script for Todo List Life Dashboard

(function () {
  'use strict';

  // ── Storage module ──────────────────────────────────────────────────────────
  const Storage = {
    available: false,

    init() {
      try {
        const TEST_KEY = '__tld_test__';
        localStorage.setItem(TEST_KEY, '1');
        localStorage.removeItem(TEST_KEY);
        Storage.available = true;
      } catch (e) {
        Storage.available = false;
        Storage.showWarning();
      }
    },

    save(key, value) {
      if (!Storage.available) return;
      try {
        localStorage.setItem(key, JSON.stringify(value));
      } catch (e) {
        // silently no-op (e.g. storage quota exceeded)
      }
    },

    load(key, fallback) {
      try {
        const raw = localStorage.getItem(key);
        if (raw === null) return fallback;
        return JSON.parse(raw);
      } catch (e) {
        return fallback;
      }
    },

    showWarning() {
      const banner = document.createElement('div');
      banner.id = 'storage-warning';
      banner.setAttribute('role', 'alert');
      banner.innerHTML = `
        <span>⚠️ Local storage is unavailable — your data will not be saved between sessions.</span>
        <button onclick="this.parentElement.remove()" aria-label="Dismiss warning">✕</button>
      `;
      document.body.prepend(banner);
    },
  };

  // ── State — in-memory source of truth ──────────────────────────────────────
  const State = {
    tasks: [],
    links: [],
  };

  // ── ID generation helper with Safari fallback ───────────────────────────────
  function generateId() {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
    return Date.now().toString() + Math.random().toString(36).slice(2);
  }

  // ── Greeting helpers ───────────────────────────────────────────────────────

  function formatTime(date) {
    const h = String(date.getHours()).padStart(2, '0');
    const m = String(date.getMinutes()).padStart(2, '0');
    return h + ':' + m;
  }

  function formatDate(date) {
    return date.toLocaleDateString('en-GB', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
    // e.g. "Thursday, 4 December 2026"
  }

  function getGreeting(hour) {
    if (hour >= 5 && hour <= 11) return 'Good Morning';
    if (hour >= 12 && hour <= 17) return 'Good Afternoon';
    return 'Good Evening'; // 18–4 (overnight)
  }

  // ── Greeting module ────────────────────────────────────────────────────────
  const Greeting = {
    // Challenge: custom name, persisted in Local Storage under 'tld_name'
    name: '',

    update() {
      const now = new Date();
      document.getElementById('greeting-time').textContent = formatTime(now);
      document.getElementById('greeting-date').textContent = formatDate(now);
      const base = getGreeting(now.getHours());
      document.getElementById('greeting-text').textContent =
        Greeting.name ? base + ', ' + Greeting.name + '!' : base;
    },

    init() {
      Greeting.name = Storage.load('tld_name', '');
      const nameInput = document.getElementById('name-input');
      if (nameInput) nameInput.value = Greeting.name;
      const saveBtn = document.getElementById('name-save-btn');
      if (saveBtn && nameInput) {
        saveBtn.addEventListener('click', () => {
          Greeting.name = nameInput.value.trim();
          Storage.save('tld_name', Greeting.name);
          Greeting.update();
        });
      }
      Greeting.update();
      setInterval(Greeting.update, 60_000);
    }
  };

  // ... other modules will follow

  // ── Pomodoro Timer helpers ──────────────────────────────────────────────────
  function formatDisplay(seconds) {
    const m = String(Math.floor(seconds / 60)).padStart(2, '0');
    const s = String(seconds % 60).padStart(2, '0');
    return m + ':' + s;
  }

  const Timer = {
    secondsLeft: 1500,
    intervalId: null,
    running: false,

    tick() {
      Timer.secondsLeft -= 1;
      document.getElementById('timer-display').textContent = formatDisplay(Timer.secondsLeft);
      if (Timer.secondsLeft <= 0) {
        Timer.stop();
        Timer.secondsLeft = 0;
        document.getElementById('timer-display').textContent = '00:00';
        Timer.onComplete(); // stub — implemented in task 7.3
      }
    },

    start() {
      if (Timer.running) return;
      Timer.running = true;
      Timer.intervalId = setInterval(Timer.tick, 1000);
    },

    stop() {
      clearInterval(Timer.intervalId);
      Timer.intervalId = null;
      Timer.running = false;
    },

    reset() {
      Timer.stop();
      Timer.secondsLeft = 1500;
      document.getElementById('timer-display').textContent = '25:00';
    },

    onComplete() {
      try {
        const ctx = new (window.AudioContext || window.webkitAudioContext)();
        const oscillator = ctx.createOscillator();
        const gainNode = ctx.createGain();
        oscillator.connect(gainNode);
        gainNode.connect(ctx.destination);
        oscillator.type = 'sine';
        oscillator.frequency.value = 440;
        gainNode.gain.setValueAtTime(0.5, ctx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);
        oscillator.start(ctx.currentTime);
        oscillator.stop(ctx.currentTime + 0.5);
      } catch (e) {
        // AudioContext blocked or unavailable — banner shown below
      }
      Timer.showAlert();
    },

    showAlert() {
      const existing = document.getElementById('timer-alert');
      if (existing) existing.remove();
      const alert = document.createElement('div');
      alert.id = 'timer-alert';
      alert.setAttribute('role', 'alert');
      alert.innerHTML = `<span>⏰ Time's up! Great work.</span><button onclick="this.parentElement.remove()" aria-label="Dismiss">✕</button>`;
      document.body.appendChild(alert);
      setTimeout(() => {
        const el = document.getElementById('timer-alert');
        if (el) el.remove();
      }, 10000);
    },

    init() {
      document.getElementById('timer-display').textContent = '25:00';
      document.getElementById('timer-start').addEventListener('click', Timer.start);
      document.getElementById('timer-stop').addEventListener('click', Timer.stop);
      document.getElementById('timer-reset').addEventListener('click', Timer.reset);
    },
  };

  // ── Todos module ───────────────────────────────────────────────────────────
  let editingId = null;

  const Todos = {
    // Challenge: prevent duplicate tasks (case-insensitive, trimmed)
    isDuplicate(text, excludeId) {
      const needle = text.trim().toLowerCase();
      return State.tasks.some(
        t => t.id !== excludeId && t.text.trim().toLowerCase() === needle
      );
    },

    showWarning(message) {
      const el = document.getElementById('todo-warning');
      if (!el) return;
      el.textContent = message;
      el.hidden = false;
      clearTimeout(Todos._warnTimer);
      Todos._warnTimer = setTimeout(() => { el.hidden = true; }, 3000);
    },

    // Challenge: sort tasks — unfinished first, then A–Z
    sort() {
      State.tasks.sort((a, b) => {
        if (a.complete !== b.complete) return a.complete ? 1 : -1;
        return a.text.toLowerCase().localeCompare(b.text.toLowerCase());
      });
      Storage.save('tld_tasks', State.tasks);
      Todos.render();
    },

    add(text) {
      if (text.trim() === '') return;
      if (Todos.isDuplicate(text, null)) {
        Todos.showWarning('That task is already on your list.');
        return;
      }
      const task = {
        id: generateId(),
        text: text.trim(),
        complete: false,
        createdAt: Date.now()
      };
      State.tasks.push(task);
      Storage.save('tld_tasks', State.tasks);
      Todos.render();
      document.getElementById('todo-input').value = '';
    },

    toggle(id) {
      const task = State.tasks.find(t => t.id === id);
      if (!task) return;
      task.complete = !task.complete;
      Storage.save('tld_tasks', State.tasks);
      Todos.render();
    },

    startEdit(id) {
      editingId = id;
      Todos.render();
    },

    confirmEdit(id, text) {
      if (text.trim() === '') return;
      if (Todos.isDuplicate(text, id)) {
        Todos.showWarning('That task is already on your list.');
        return;
      }
      const task = State.tasks.find(t => t.id === id);
      if (!task) return;
      task.text = text.trim();
      editingId = null;
      Storage.save('tld_tasks', State.tasks);
      Todos.render();
    },

    cancelEdit(id) {
      editingId = null;
      Todos.render();
    },

    delete(id) {
      State.tasks = State.tasks.filter(t => t.id !== id);
      Storage.save('tld_tasks', State.tasks);
      Todos.render();
    },

    render() {
      const list = document.getElementById('todo-list');
      if (!list) return;
      list.innerHTML = State.tasks.map(task => {
        if (task.id === editingId) {
          // Edit-mode row
          return `<li data-id="${task.id}" class="task-item editing">
        <input class="task-edit-input" value="${task.text.replace(/"/g, '&quot;')}">
        <button class="task-save-btn">Save</button>
        <button class="task-cancel-btn">Cancel</button>
      </li>`;
        }
        // Standard row
        return `<li data-id="${task.id}" class="task-item${task.complete ? ' complete' : ''}">
      <button class="task-toggle" aria-label="Toggle complete">✓</button>
      <span class="task-text">${task.text}</span>
      ${task.complete ? '' : '<button class="task-edit" aria-label="Edit task">✎</button>'}
      <button class="task-delete" aria-label="Delete task">✕</button>
    </li>`;
      }).join('');
    },

    init() {
      // Load persisted tasks
      State.tasks = Storage.load('tld_tasks', []);
      Todos.render();

      // Bind add-form: button click
      document.getElementById('todo-add-btn').addEventListener('click', () => {
        Todos.add(document.getElementById('todo-input').value);
      });

      // Bind sort button (challenge)
      document.getElementById('todo-sort-btn').addEventListener('click', () => {
        Todos.sort();
      });

      // Bind add-form: Enter key on input
      document.getElementById('todo-input').addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          Todos.add(e.target.value);
        }
      });

      // Event delegation on #todo-list
      document.getElementById('todo-list').addEventListener('click', (e) => {
        const li = e.target.closest('[data-id]');
        if (!li) return;
        const id = li.dataset.id;

        if (e.target.classList.contains('task-toggle')) {
          Todos.toggle(id);
        } else if (e.target.classList.contains('task-edit')) {
          Todos.startEdit(id);
        } else if (e.target.classList.contains('task-save-btn')) {
          const input = li.querySelector('.task-edit-input');
          Todos.confirmEdit(id, input ? input.value : '');
        } else if (e.target.classList.contains('task-cancel-btn')) {
          Todos.cancelEdit(id);
        } else if (e.target.classList.contains('task-delete')) {
          Todos.delete(id);
        }
      });
    }
  };

  // ── URL normalisation helper ───────────────────────────────────────────────
  function normaliseUrl(raw) {
    if (raw.startsWith('http://') || raw.startsWith('https://')) {
      return raw;
    }
    return 'https://' + raw;
  }

  // ── Quick Links module ─────────────────────────────────────────────────────
  const QuickLinks = {
    add(label, url) {
      if (label.trim() === '' || url.trim() === '') return;
      const link = {
        id: generateId(),
        label: label.trim(),
        url: normaliseUrl(url.trim())
      };
      State.links.push(link);
      Storage.save('tld_links', State.links);
      QuickLinks.render();
    },

    delete(id) {
      State.links = State.links.filter(l => l.id !== id);
      Storage.save('tld_links', State.links);
      QuickLinks.render();
    },

    open(url) {
      window.open(url, '_blank');
    },

    render() {
      const container = document.getElementById('links-container');
      if (!container) return;
      container.innerHTML = State.links.map(link => `
        <div class="link-item" data-id="${link.id}">
          <button class="link-open">${link.label}</button>
          <button class="link-delete" aria-label="Delete link">✕</button>
        </div>
      `).join('');
    },

    init() {
      // Load persisted links
      State.links = Storage.load('tld_links', []);
      QuickLinks.render();

      // Bind add-form submission
      document.getElementById('link-add-btn').addEventListener('click', () => {
        const label = document.getElementById('link-label-input').value;
        const url = document.getElementById('link-url-input').value;
        QuickLinks.add(label, url);
        // Clear inputs after successful add
        if (label.trim() !== '' && url.trim() !== '') {
          document.getElementById('link-label-input').value = '';
          document.getElementById('link-url-input').value = '';
        }
      });

      // Event delegation on #links-container
      document.getElementById('links-container').addEventListener('click', (e) => {
        const item = e.target.closest('[data-id]');
        if (!item) return;
        const id = item.dataset.id;
        const link = State.links.find(l => l.id === id);

        if (e.target.classList.contains('link-open') && link) {
          QuickLinks.open(link.url);
        } else if (e.target.classList.contains('link-delete')) {
          QuickLinks.delete(id);
        }
      });
    }
  };

  function init() {
    Storage.init();
    Greeting.init();
    Timer.init();
    Todos.init();
    QuickLinks.init();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
