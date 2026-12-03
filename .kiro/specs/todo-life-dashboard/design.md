# Design Document

## Overview

The Todo List Life Dashboard is a single-page personal productivity application implemented with plain HTML, CSS, and Vanilla JavaScript. There is no build step, no framework, and no server — the page is opened directly from the filesystem via the `file://` protocol. All state lives in memory during the session and is synchronised to `window.localStorage` on every mutation.

The page is divided into four widgets arranged in a responsive grid:

| Widget | Responsibility |
|--------|---------------|
| **Greeting** | Shows local time (HH:MM), full date, and a time-of-day greeting |
| **Focus Timer** | 25-minute Pomodoro countdown with start, stop, and reset |
| **To-Do List** | CRUD management of tasks with inline editing and completion toggling |
| **Quick Links** | Saves favourite URLs as one-click buttons |

The application is self-contained in three files:

```
index.html          ← single HTML entry point
css/style.css       ← all styling
js/app.js           ← all JavaScript
```

---

## Architecture

### Execution Model

Because there is no bundler, all JavaScript runs in one file and is structured as an IIFE (Immediately Invoked Function Expression) that fires on `DOMContentLoaded`. This keeps all names out of the global scope while still being trivially loadable with a plain `<script src="js/app.js" defer>` tag.

```
DOMContentLoaded
└── init()
    ├── Storage.init()          — test LocalStorage availability
    ├── Greeting.init()         — render + start clock interval
    ├── Timer.init()            — render initial state
    ├── Todos.init()            — load from storage, render list
    └── QuickLinks.init()       — load from storage, render list
```

### Module Pattern

The single JS file is split into logical namespaces (plain objects with methods) that communicate only through the shared `State` object and `Storage` helpers. No module imports are needed; every namespace is defined before the `init()` call that wires them together.

```
app.js
│
├── Storage          — read / write / availability-check for localStorage
├── State            — in-memory source of truth (tasks[], links[], timerState)
├── Greeting         — clock rendering and interval management
├── Timer            — countdown logic and DOM updates
├── Todos            — task CRUD, inline edit, completion toggle
├── QuickLinks       — link CRUD, button rendering
└── init()           — bootstraps all modules on DOMContentLoaded
```

There is no event bus. Each module registers its own DOM event listeners during `init()`.

### Data Flow

```
User Interaction
      │
      ▼
DOM Event Listener (in module)
      │
      ▼
Mutate State object
      │
      ├──► Storage.save(key, value)   — synchronous localStorage write
      │
      └──► Re-render affected DOM section
```

Re-renders are full section-level replacements using `innerHTML` for the task list and quick-links panel. This avoids maintaining fine-grained DOM references while keeping the code simple. Timer and greeting updates are targeted single-element writes because they fire on intervals.

---

## Components and Interfaces

### Greeting Module

**Responsibilities:** Display current time, full date string, and greeting.

**Public API:**
```js
Greeting.init()          // attach interval, render immediately
Greeting.update()        // called every 60 s by setInterval
```

**Internal logic:**
- `formatTime(date)` → `"HH:MM"` string using `padStart(2, '0')`
- `formatDate(date)` → full weekday + month + day + year string using `toLocaleDateString` options
- `getGreeting(hour)` → `"Good Morning"` | `"Good Afternoon"` | `"Good Evening"` based on hour boundaries (05–11, 12–17, 18–04)
- Interval registered with `setInterval(Greeting.update, 60_000)`

**DOM dependencies:**
```
#greeting-time      — time display
#greeting-date      — date display
#greeting-text      — greeting phrase
```

---

### Timer Module

**Responsibilities:** Manage 25-minute countdown; play alert on completion.

**Public API:**
```js
Timer.init()         // render 25:00; bind start/stop/reset buttons
Timer.start()        // begin or resume countdown
Timer.stop()         // pause countdown
Timer.reset()        // clear interval, restore to 1500 s
```

**Internal state (fields on Timer object):**
```js
Timer.secondsLeft    // number, starts at 1500
Timer.intervalId     // return value of setInterval, or null
Timer.running        // boolean
```

**Internal logic:**
- `formatDisplay(seconds)` → `"MM:SS"` using integer division and `padStart`
- `tick()` — decrements `secondsLeft`; writes `formatDisplay` to DOM; on zero: calls `Timer.stop()`, plays alert
- Alert strategy: `new Audio()` with a short base-64-encoded beep embedded inline, with a fallback `window.alert()` message if `AudioContext` is blocked

**DOM dependencies:**
```
#timer-display        — MM:SS text
#timer-start          — start button
#timer-stop           — stop button
#timer-reset          — reset button
```

---

### Todos Module

**Responsibilities:** Add, edit, complete-toggle, delete tasks; persist on every mutation.

**Public API:**
```js
Todos.init()                  // load from storage, render, bind add-form
Todos.add(text)               // validate, create task, save, re-render
Todos.toggle(id)              // flip completion state, save, re-render
Todos.startEdit(id)           // replace task row with edit input
Todos.confirmEdit(id, text)   // validate, update text, save, re-render
Todos.cancelEdit(id)          // re-render without change
Todos.delete(id)              // remove task, save, re-render
Todos.render()                // build task list HTML from State.tasks
```

**Edit state:**
A module-level `editingId` variable (string | null) tracks which task is currently in edit mode. Only one task can be in edit mode at a time.

**DOM dependencies:**
```
#todo-input           — new task text field
#todo-add-btn         — submit button
#todo-list            — <ul> container for task rows
```

**Task row HTML structure (rendered per task):**
```html
<li data-id="{id}" class="task-item [complete]">
  <button class="task-toggle" aria-label="Toggle complete">✓</button>
  <span class="task-text">{text}</span>
  <button class="task-edit" aria-label="Edit task">✎</button>    <!-- hidden when complete -->
  <button class="task-delete" aria-label="Delete task">✕</button>
</li>
```

**Edit mode HTML (replaces task row content):**
```html
<li data-id="{id}" class="task-item editing">
  <input class="task-edit-input" value="{text}">
  <button class="task-confirm-btn">Save</button>
  <button class="task-cancel-btn">Cancel</button>
</li>
```

Event delegation is used on `#todo-list`: a single `click` listener reads `data-id` and the button's class to dispatch to the correct handler.

---

### QuickLinks Module

**Responsibilities:** Add, open, delete quick-link buttons; persist on every mutation.

**Public API:**
```js
QuickLinks.init()           // load from storage, render, bind add-form
QuickLinks.add(label, url)  // validate, normalise URL, create link, save, re-render
QuickLinks.delete(id)       // remove link, save, re-render
QuickLinks.render()         // build link buttons from State.links
QuickLinks.open(url)        // window.open(url, '_blank')
```

**URL normalisation:**
`normaliseUrl(raw)` — if the string does not start with `http://` or `https://`, prepend `https://`.

**DOM dependencies:**
```
#link-label-input     — label text field
#link-url-input       — URL text field
#link-add-btn         — submit button
#links-container      — container for link buttons
```

**Link button HTML structure:**
```html
<div class="link-item" data-id="{id}">
  <button class="link-open">{label}</button>
  <button class="link-delete" aria-label="Delete link">✕</button>
</div>
```

Event delegation on `#links-container`.

---

### Storage Module

**Responsibilities:** Wrap `localStorage` with error handling; notify the app if storage is unavailable.

**Public API:**
```js
Storage.available            // boolean, set during init()
Storage.init()               // probe localStorage with a test write/delete
Storage.save(key, value)     // JSON.stringify + setItem; silently no-ops if unavailable
Storage.load(key, fallback)  // getItem + JSON.parse; returns fallback on error/null
Storage.showWarning()        // inject warning banner into DOM
```

---

### State Object

A single plain object holds in-memory state:

```js
const State = {
  tasks: [],        // Task[]
  links: [],        // Link[]
};
```

Modules read from and write to `State` directly. This is intentional — the app is small enough that a centralised store with subscriptions would be over-engineering.

---

## Data Models

All data stored in LocalStorage is JSON-serialised. Two keys are used:

| Key | Type |
|-----|------|
| `tld_tasks` | `Task[]` |
| `tld_links` | `Link[]` |

The `tld_` prefix prevents collisions with other pages that might share the same origin when served from a web server.

### Task

```ts
interface Task {
  id: string;        // crypto.randomUUID() or Date.now().toString() fallback
  text: string;      // non-empty, non-whitespace-only description
  complete: boolean; // false = incomplete, true = complete
  createdAt: number; // Unix timestamp (ms) — Date.now()
}
```

Tasks are stored in insertion order. Completed tasks appear in-place (no reordering on completion).

### Link

```ts
interface Link {
  id: string;    // crypto.randomUUID() or Date.now().toString() fallback
  label: string; // non-empty, non-whitespace-only display text
  url: string;   // always starts with http:// or https:// after normalisation
}
```

### LocalStorage Schema Example

```json
// tld_tasks
[
  { "id": "a1b2c3", "text": "Write design doc", "complete": true,  "createdAt": 1700000000000 },
  { "id": "d4e5f6", "text": "Review PR",         "complete": false, "createdAt": 1700000060000 }
]

// tld_links
[
  { "id": "g7h8i9", "label": "GitHub", "url": "https://github.com" }
]
```

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Task addition grows the list by exactly one

*For any* task list and any valid (non-empty, non-whitespace-only) task description string, calling `Todos.add(text)` must increase `State.tasks.length` by exactly one, and the new entry must carry the supplied text with `complete: false`.

**Validates: Requirements 6.2**

---

### Property 2: Whitespace-only task descriptions are always rejected

*For any* string composed entirely of whitespace characters (spaces, tabs, newlines), calling `Todos.add(text)` must leave `State.tasks` unchanged in both length and content.

**Validates: Requirements 6.4**

---

### Property 3: Task list round-trips through LocalStorage

*For any* array of valid task objects, serialising `State.tasks` via `Storage.save` and then reloading via `Storage.load` must produce a list where every entry has the same `id`, `text`, `complete`, and `createdAt` values in the same order.

**Validates: Requirements 3.1, 3.3**

---

### Property 4: Completion toggle is an involution

*For any* task list and any task id present in that list, applying `Todos.toggle(id)` twice must leave the task's `complete` field equal to its value before either toggle was applied.

**Validates: Requirements 8.2, 8.3**

---

### Property 5: Task deletion removes exactly the target

*For any* task list with at least one task, calling `Todos.delete(id)` must produce a list that does not contain a task with that `id` and contains every other task with identical field values in their original relative order.

**Validates: Requirements 9.2**

---

### Property 6: Valid edit confirmation updates task text

*For any* task and any valid (non-empty, non-whitespace-only) new text string, calling `Todos.confirmEdit(id, newText)` must update that task's `text` to `newText` while leaving all other fields and all other tasks unchanged.

**Validates: Requirements 7.3**

---

### Property 7: Whitespace-only edit confirmation preserves original text

*For any* task with text T and any string composed entirely of whitespace, calling `Todos.confirmEdit(id, s)` must leave that task's `text` equal to T.

**Validates: Requirements 7.4**

---

### Property 8: Valid link addition grows the list by exactly one

*For any* link list and any combination of a valid non-empty label and a valid non-empty URL, calling `QuickLinks.add(label, url)` must increase `State.links.length` by exactly one, and the new entry must carry the supplied label and a normalised URL.

**Validates: Requirements 10.2**

---

### Property 9: Link addition is rejected when either field is empty or whitespace-only

*For any* link list and any combination of label and URL inputs where at least one is empty or whitespace-only, calling `QuickLinks.add(label, url)` must leave `State.links` unchanged in both length and content.

**Validates: Requirements 10.4**

---

### Property 10: URL normalisation is idempotent and always produces an absolute URL

*For any* string, calling `normaliseUrl` twice must produce the same result as calling it once. Additionally, the result must always begin with `http://` or `https://`.

**Validates: Requirements 10.5**

---

### Property 11: Link list round-trips through LocalStorage

*For any* array of valid link objects, serialising `State.links` via `Storage.save` and then reloading via `Storage.load` must produce a list where every entry has the same `id`, `label`, and `url` values in the same order.

**Validates: Requirements 3.2, 3.4**

---

### Property 12: Link deletion removes exactly the target

*For any* link list with at least one link, calling `QuickLinks.delete(id)` must produce a list that does not contain a link with that `id` and contains every other link with identical field values in their original relative order.

**Validates: Requirements 10.6**

---

### Property 13: Greeting covers all 24 hours with no gaps

*For any* integer hour in [0, 23], `getGreeting(hour)` must return exactly one of `"Good Morning"`, `"Good Afternoon"`, or `"Good Evening"` — the three strings are mutually exclusive and collectively exhaustive across the full range.

**Validates: Requirements 4.3, 4.4, 4.5**

---

### Property 14: Timer display is a valid MM:SS string for every representable second count

*For any* integer seconds in [0, 1500], `formatDisplay(seconds)` must return a string matching the regular expression `/^\d{2}:\d{2}$/` where the minutes component equals `Math.floor(seconds / 60)` (zero-padded to two digits) and the seconds component equals `seconds % 60` (zero-padded to two digits).

**Validates: Requirements 5.3**

---

## Error Handling

| Scenario | Handling |
|----------|----------|
| `localStorage` unavailable or throws | `Storage.init()` sets `Storage.available = false`; `Storage.showWarning()` injects a dismissible banner; all save operations no-op silently |
| `JSON.parse` failure on stored data | `Storage.load` catches the error, returns the provided `fallback` value (empty array), and the app starts fresh |
| `crypto.randomUUID` absent (older Safari) | ID generation falls back to `Date.now().toString() + Math.random().toString(36).slice(2)` |
| Timer audio blocked by browser autoplay policy | `Audio.play()` promise rejection is caught; a visible `"Time's up!"` banner is shown instead |
| Invalid URL supplied for a quick link | `normaliseUrl` prepends `https://`; no additional URL validation is performed (the browser will handle a malformed URL when `window.open` is called) |
| `window.open` blocked by popup blocker | No additional handling; browsers display their own blocked-popup indicator |

---

## Testing Strategy

### Unit Tests (example-based)

Unit tests verify specific deterministic behaviours using a test runner such as [Vitest](https://vitest.dev/) with JSDOM, configured with `--run` for single execution.

**Suggested examples:**
- `formatTime` with midnight (00:00), noon (12:00), single-digit minutes (09:05)
- `formatDate` with a known date, confirming full weekday and month names
- `getGreeting` at boundary hours: 5, 12, 18, 4 (next-day evening)
- `formatDisplay` at 0 s, 1500 s, 90 s (01:30)
- `Todos.add` with a normal string — task appears in list with `complete: false`
- `Todos.add` with `"  "` — list unchanged
- `Todos.toggle` on incomplete → complete; then complete → incomplete
- `Todos.confirmEdit` with whitespace — original text preserved
- `Todos.delete` — target removed, others intact
- `QuickLinks.add` with valid inputs — link appears
- `QuickLinks.add` with empty label — rejected
- `normaliseUrl` with `"github.com"` → `"https://github.com"`; with `"https://example.com"` → unchanged
- `Storage.load` when key absent → returns fallback; when JSON is corrupt → returns fallback

**Integration examples:**
- Full add → persist → reload cycle for tasks
- Full add → persist → reload cycle for links

### Property-Based Tests

Property tests are run with [fast-check](https://github.com/dubzzz/fast-check) (100+ iterations each). Each test is tagged with the property it validates.

| Property | Input Generator | Invariant checked |
|----------|----------------|-------------------|
| P1: Task addition grows list | `fc.array(validTask)` × `fc.string().filter(isNonBlank)` | length increases by 1; new entry has supplied text and `complete: false` |
| P2: Whitespace rejection | `fc.string().filter(isAllWhitespace)` | list length and content unchanged |
| P3: Task LocalStorage round-trip | `fc.array(validTask)` | deserialized list equals original (all fields, same order) |
| P4: Completion toggle involution | `fc.array(validTask, {minLength:1})` × random index | double-toggle restores original `complete` value |
| P5: Task deletion removes exactly one | `fc.array(validTask, {minLength:1})` × random index | target absent; all others present and unchanged |
| P6: Valid edit confirmation | `fc.array(validTask, {minLength:1})` × random index × `fc.string().filter(isNonBlank)` | target task's `text` updated; others unchanged |
| P7: Whitespace edit rejected | `fc.string().filter(isAllWhitespace)` | task text unchanged |
| P8: Valid link addition grows list | `fc.array(validLink)` × `fc.string().filter(isNonBlank)` × `fc.string().filter(isNonBlank)` | length increases by 1; new entry has supplied label |
| P9: Link addition — both fields required | `fc.oneof(emptyLabel, emptyUrl, bothEmpty)` | list unchanged |
| P10: URL normalisation idempotence | `fc.string()` | `normaliseUrl(normaliseUrl(x)) === normaliseUrl(x)` and result starts with `http://` or `https://` |
| P11: Link LocalStorage round-trip | `fc.array(validLink)` | deserialized list equals original (all fields, same order) |
| P12: Link deletion removes exactly one | `fc.array(validLink, {minLength:1})` × random index | target absent; all others present and unchanged |
| P13: Greeting covers all hours | `fc.integer({min:0, max:23})` | result ∈ `{"Good Morning","Good Afternoon","Good Evening"}` |
| P14: `formatDisplay` valid output | `fc.integer({min:0, max:1500})` | matches `/^\d{2}:\d{2}$/`; minutes = `⌊s/60⌋`; seconds = `s % 60` |

**Tag format per test file comment:**
```js
// Feature: todo-life-dashboard, Property 1: Task addition grows the list by exactly one
```

Each property test runs at minimum 100 iterations (fast-check default is 100; set `numRuns: 100` explicitly in `fc.assert` options).

### Manual Browser Checks

A short manual checklist covers what automated tests cannot:
- Greeting updates live in the browser (observe at minute boundary)
- Timer audio fires at 00:00
- `file://` load with no network
- Responsive layout at 320 px and 1920 px viewport widths
- Contrast ratio spot-check with browser DevTools accessibility panel
