# Implementation Plan: Todo List Life Dashboard

## Overview

Build a standalone, single-page productivity dashboard using plain HTML, CSS, and Vanilla JavaScript. No build tools or frameworks are involved — the page opens directly from the filesystem via `file://`. Implementation proceeds in layers: file scaffold → HTML skeleton → CSS → JS modules (Storage → State → Greeting → Timer → Todos → QuickLinks) → IIFE wiring → integration tests.

## Tasks

- [x] 1. Create project file scaffold
  - Create `index.html` at the workspace root
  - Create `css/style.css`
  - Create `js/app.js`
  - Confirm the three-file structure matches Requirement 1.2
  - _Requirements: 1.2_

- [x] 2. Write the HTML skeleton
  - [x] 2.1 Add document head, viewport meta, and stylesheet/script links
    - Set `<meta charset="UTF-8">` and `<meta name="viewport" content="width=device-width, initial-scale=1.0">`
    - Link `css/style.css` in `<head>`
    - Add `<script src="js/app.js" defer>` before `</body>`
    - _Requirements: 1.1, 1.3_

  - [x] 2.2 Add Greeting widget markup
    - Create a `<section>` containing `#greeting-time`, `#greeting-date`, and `#greeting-text` elements
    - _Requirements: 4.1, 4.2, 4.3_

  - [x] 2.3 Add Focus Timer widget markup
    - Create a `<section>` containing `#timer-display`, `#timer-start`, `#timer-stop`, and `#timer-reset`
    - _Requirements: 5.1, 5.2, 5.4, 5.5_

  - [x] 2.4 Add To-Do List widget markup
    - Create a `<section>` with `#todo-input`, `#todo-add-btn`, and `#todo-list` (`<ul>`)
    - _Requirements: 6.1_

  - [x] 2.5 Add Quick Links widget markup
    - Create a `<section>` with `#link-label-input`, `#link-url-input`, `#link-add-btn`, and `#links-container`
    - _Requirements: 10.1_

- [x] 3. Write CSS — layout and base styles
  - [x] 3.1 Implement responsive grid layout for the four widget sections
    - Use CSS Grid; ensure no horizontal scroll from 320 px to 1920 px
    - Each widget must be a visually distinct section
    - _Requirements: 12.1, 12.4_

  - [x] 3.2 Apply typography, colour, and contrast styles
    - Set base `font-size` to at least 16 px on body text
    - Choose foreground/background colours that satisfy WCAG 2.1 AA (≥ 4.5:1 contrast ratio) for all primary text
    - _Requirements: 12.2, 12.3_

  - [x] 3.3 Style individual widgets
    - Greeting: prominent `#greeting-time` display, subdued date/greeting text
    - Timer: large `#timer-display`, clearly spaced Start/Stop/Reset buttons
    - Todos: form row for add, task rows with toggle/edit/delete affordances, strikethrough on `.complete` class
    - Quick Links: form row for add, link button grid with delete affordance
    - _Requirements: 8.2, 12.1_

- [x] 4. Implement Storage module
  - [x] 4.1 Write `Storage.init()`, `Storage.save()`, and `Storage.load()`
    - `Storage.init()`: probe `localStorage` with a test write/delete; set `Storage.available` boolean
    - `Storage.save(key, value)`: `JSON.stringify` + `setItem`; silently no-ops when `Storage.available` is false
    - `Storage.load(key, fallback)`: `getItem` + `JSON.parse`; returns `fallback` on error or null result
    - _Requirements: 3.1, 3.2, 3.3, 3.4_

  - [x] 4.2 Implement `Storage.showWarning()`
    - Inject a dismissible warning banner into the DOM when `Storage.available` is false
    - Call from `Storage.init()` when unavailable
    - _Requirements: 3.5_

  - [ ]* 4.3 Write property test for LocalStorage task round-trip
    - **Property 3: Task list round-trips through LocalStorage**
    - **Validates: Requirements 3.1, 3.3**
    - Use `fc.array(validTask)` as generator; assert deserialized list equals original (`id`, `text`, `complete`, `createdAt` in same order)

  - [x] 4.4 Write property test for LocalStorage link round-trip
    - **Property 11: Link list round-trips through LocalStorage**
    - **Validates: Requirements 3.2, 3.4**
    - Use `fc.array(validLink)` as generator; assert deserialized list equals original (`id`, `label`, `url` in same order)

- [x] 5. Implement State object and ID generation helper
  - Define `const State = { tasks: [], links: [] }` inside the IIFE
  - Implement ID helper: `crypto.randomUUID()` with fallback to `Date.now().toString() + Math.random().toString(36).slice(2)` for older Safari
  - _Requirements: 1.1_

- [x] 6. Implement Greeting module
  - [x] 6.1 Write `formatTime(date)`, `formatDate(date)`, and `getGreeting(hour)`
    - `formatTime(date)` → `"HH:MM"` string using `padStart(2, '0')`
    - `formatDate(date)` → full weekday name + full month name + day of month + 4-digit year via `toLocaleDateString` options (e.g. "Thursday, 4 December 2026")
    - `getGreeting(hour)` → `"Good Morning"` for hours 5–11, `"Good Afternoon"` for 12–17, `"Good Evening"` for 18–4
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5_

  - [x] 6.2 Write `Greeting.init()` and `Greeting.update()`
    - `Greeting.update()` writes to `#greeting-time`, `#greeting-date`, and `#greeting-text`
    - `Greeting.init()` calls `update()` immediately then sets `setInterval(Greeting.update, 60_000)`
    - _Requirements: 4.1, 4.2_

  - [ ]* 6.3 Write property test for greeting hour coverage
    - **Property 13: Greeting covers all 24 hours with no gaps**
    - **Validates: Requirements 4.3, 4.4, 4.5**
    - Use `fc.integer({min:0, max:23})`; assert result is exactly one of `{"Good Morning", "Good Afternoon", "Good Evening"}`

- [x] 7. Implement Timer module
  - [x] 7.1 Write `formatDisplay(seconds)` and declare timer internal state
    - `formatDisplay(s)` → `"MM:SS"` via `Math.floor(s / 60)` and `s % 60`, both padded to 2 digits
    - Declare `Timer.secondsLeft = 1500`, `Timer.intervalId = null`, `Timer.running = false`
    - _Requirements: 5.1, 5.3_

  - [x] 7.2 Write `Timer.tick()`, `Timer.start()`, `Timer.stop()`, and `Timer.reset()`
    - `Timer.tick()`: decrement `secondsLeft`, write `formatDisplay` to `#timer-display`; at zero call `Timer.stop()` then fire completion alert
    - `Timer.start()`: no-op if already running; call `setInterval(Timer.tick, 1000)` and set `running = true`
    - `Timer.stop()`: clear interval, set `running = false`
    - `Timer.reset()`: call `Timer.stop()`, set `secondsLeft = 1500`, write `"25:00"` to `#timer-display`
    - _Requirements: 5.2, 5.4, 5.5, 5.6_

  - [x] 7.3 Implement timer completion alert
    - Try `new Audio(base64Beep).play()`; catch rejection and show a visible `"Time's up!"` banner instead
    - _Requirements: 5.7_

  - [x] 7.4 Write `Timer.init()`
    - Write `"25:00"` to `#timer-display` on load
    - Bind `Timer.start`, `Timer.stop`, `Timer.reset` to `#timer-start`, `#timer-stop`, `#timer-reset`
    - _Requirements: 5.1_

  - [ ]* 7.5 Write property test for timer display format
    - **Property 14: `formatDisplay` valid output for every representable second count**
    - **Validates: Requirements 5.3**
    - Use `fc.integer({min:0, max:1500})`; assert result matches `/^\d{2}:\d{2}$/` and minutes/seconds arithmetic is correct

- [x] 8. Checkpoint — Storage, Greeting, and Timer complete
  - Ensure all tests pass, ask the user if questions arise.

- [x] 9. Implement Todos module
  - [x] 9.1 Write `Todos.add(text)`
    - Reject if `text.trim() === ""`; otherwise create a Task object `{ id, text: text.trim(), complete: false, createdAt: Date.now() }`
    - Push to `State.tasks`, call `Storage.save('tld_tasks', State.tasks)`, call `Todos.render()`
    - Clear `#todo-input` after a successful add
    - _Requirements: 6.2, 6.3, 6.4_

  - [ ]* 9.2 Write property test for task addition grows list
    - **Property 1: Task addition grows the list by exactly one**
    - **Validates: Requirements 6.2**
    - Use `fc.array(validTask)` × `fc.string().filter(isNonBlank)`; assert `State.tasks.length` increases by 1 and new entry has supplied text with `complete: false`

  - [ ]* 9.3 Write property test for whitespace task rejection
    - **Property 2: Whitespace-only task descriptions are always rejected**
    - **Validates: Requirements 6.4**
    - Use `fc.string().filter(isAllWhitespace)`; assert `State.tasks` is unchanged in length and content

  - [x] 9.4 Write `Todos.toggle(id)`
    - Find task by `id` in `State.tasks`; flip `complete` boolean
    - Call `Storage.save('tld_tasks', State.tasks)` and `Todos.render()`
    - _Requirements: 8.1, 8.2, 8.3_

  - [ ]* 9.5 Write property test for completion toggle involution
    - **Property 4: Completion toggle is an involution**
    - **Validates: Requirements 8.2, 8.3**
    - Use `fc.array(validTask, {minLength:1})` × random index; assert double-toggle restores original `complete` value

  - [x] 9.6 Write `Todos.startEdit(id)`, `Todos.confirmEdit(id, text)`, and `Todos.cancelEdit(id)`
    - `startEdit(id)`: set module-level `editingId = id`, call `Todos.render()` to show edit-mode HTML for that task row; only one task editable at a time
    - `confirmEdit(id, text)`: reject if `text.trim() === ""`; otherwise update `State.tasks` text, clear `editingId`, save, re-render
    - `cancelEdit(id)`: clear `editingId`, re-render without mutation
    - Edit control is hidden when task `complete` is true
    - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5_

  - [ ]* 9.7 Write property test for valid edit confirmation updates text
    - **Property 6: Valid edit confirmation updates task text**
    - **Validates: Requirements 7.3**
    - Use `fc.array(validTask, {minLength:1})` × random index × `fc.string().filter(isNonBlank)`; assert target task `text` updated, all other fields and other tasks unchanged

  - [ ]* 9.8 Write property test for whitespace edit rejection
    - **Property 7: Whitespace-only edit confirmation preserves original text**
    - **Validates: Requirements 7.4**
    - Use `fc.string().filter(isAllWhitespace)`; assert task `text` unchanged after `confirmEdit`

  - [x] 9.9 Write `Todos.delete(id)`
    - Filter `State.tasks` to remove the task with matching `id`; call `Storage.save` and `Todos.render()`
    - _Requirements: 9.1, 9.2_

  - [ ]* 9.10 Write property test for task deletion removes exactly the target
    - **Property 5: Task deletion removes exactly the target**
    - **Validates: Requirements 9.2**
    - Use `fc.array(validTask, {minLength:1})` × random index; assert target absent and all others present with identical fields in original order

  - [x] 9.11 Write `Todos.render()`
    - Build the full `#todo-list` innerHTML from `State.tasks`
    - Standard row: `<li data-id="{id}" class="task-item [complete]">` with toggle button, text `<span>`, edit button (hidden when complete), delete button
    - Edit-mode row (when `id === editingId`): replace row content with `<input class="task-edit-input">`, Save button, Cancel button
    - _Requirements: 7.1, 7.2, 8.2_

  - [x] 9.12 Write `Todos.init()`
    - Load `State.tasks` from `Storage.load('tld_tasks', [])`; call `Todos.render()`
    - Bind add-form submission (button click and Enter key on `#todo-input`) to `Todos.add`
    - Attach a single event-delegation `click` listener on `#todo-list` that reads `data-id` and button class to dispatch to toggle / startEdit / confirmEdit / cancelEdit / delete
    - _Requirements: 3.1, 6.1_

- [x] 10. Checkpoint — Todos module complete
  - Ensure all tests pass, ask the user if questions arise.

- [x] 11. Implement QuickLinks module
  - [x] 11.1 Write `normaliseUrl(raw)` and `QuickLinks.add(label, url)`
    - `normaliseUrl(raw)`: if string does not start with `http://` or `https://`, prepend `https://`
    - `QuickLinks.add(label, url)`: reject if `label.trim() === ""` or `url.trim() === ""`; otherwise create Link object `{ id, label: label.trim(), url: normaliseUrl(url.trim()) }`, push to `State.links`, save, re-render
    - _Requirements: 10.2, 10.4, 10.5_

  - [ ]* 11.2 Write property test for URL normalisation idempotence
    - **Property 10: URL normalisation is idempotent and always produces an absolute URL**
    - **Validates: Requirements 10.5**
    - Use `fc.string()`; assert `normaliseUrl(normaliseUrl(x)) === normaliseUrl(x)` and result starts with `http://` or `https://`

  - [ ]* 11.3 Write property test for valid link addition grows list
    - **Property 8: Valid link addition grows the list by exactly one**
    - **Validates: Requirements 10.2**
    - Use `fc.array(validLink)` × `fc.string().filter(isNonBlank)` × `fc.string().filter(isNonBlank)`; assert `State.links.length` increases by 1 and new entry carries supplied label

  - [ ]* 11.4 Write property test for link addition field validation
    - **Property 9: Link addition is rejected when either field is empty or whitespace-only**
    - **Validates: Requirements 10.4**
    - Use generators for empty label, empty URL, and both empty; assert `State.links` unchanged in length and content

  - [x] 11.5 Write `QuickLinks.delete(id)`
    - Filter `State.links` to remove the link with matching `id`; call `Storage.save('tld_links', State.links)` and `QuickLinks.render()`
    - _Requirements: 10.6_

  - [ ]* 11.6 Write property test for link deletion removes exactly the target
    - **Property 12: Link deletion removes exactly the target**
    - **Validates: Requirements 10.6**
    - Use `fc.array(validLink, {minLength:1})` × random index; assert target absent and all others present with identical fields in original order

  - [x] 11.7 Write `QuickLinks.render()`
    - Build `#links-container` innerHTML from `State.links`
    - Each entry: `<div class="link-item" data-id="{id}">` containing a `<button class="link-open">{label}</button>` and a `<button class="link-delete">✕</button>`
    - _Requirements: 10.2, 10.3_

  - [x] 11.8 Write `QuickLinks.open(url)` and `QuickLinks.init()`
    - `QuickLinks.open(url)`: call `window.open(url, '_blank')`
    - `QuickLinks.init()`: load `State.links` from `Storage.load('tld_links', [])`, call `QuickLinks.render()`, bind add-form submission to `QuickLinks.add`, attach event-delegation `click` listener on `#links-container` to dispatch open/delete
    - _Requirements: 3.2, 10.3_

- [ ] 12. Checkpoint — QuickLinks module complete
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 13. Wire everything together in `init()`
  - [~] 13.1 Write the top-level IIFE and `init()` bootstrap function
    - Wrap all module definitions and `init()` in an IIFE that fires on `DOMContentLoaded`
    - `init()` calls in order: `Storage.init()`, `Greeting.init()`, `Timer.init()`, `Todos.init()`, `QuickLinks.init()`
    - _Requirements: 1.1, 1.3_

  - [~] 13.2 Write integration test for full task add → persist → reload cycle
    - Add tasks, serialise to a `localStorage` mock, reload state from mock, assert task list is identical (all fields, same order)
    - _Requirements: 3.1, 3.3_

  - [ ]* 13.3 Write integration test for full link add → persist → reload cycle
    - Add links, serialise to a `localStorage` mock, reload, assert link list is identical (all fields, same order)
    - _Requirements: 3.2, 3.4_

- [~] 14. Final checkpoint — full test suite green
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for a faster MVP
- Each task references specific requirements for traceability
- Property tests use [fast-check](https://github.com/dubzzz/fast-check) with `numRuns: 100`; unit tests use [Vitest](https://vitest.dev/) with `--run` flag for single execution
- All JS runs inside a single IIFE — no ES module imports, no bundler
- The `tld_` key prefix on localStorage keys prevents collisions if the page is ever served from a shared origin
- `crypto.randomUUID()` fallback ensures compatibility with older Safari (Requirement 1.1)

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1"] },
    { "id": 1, "tasks": ["2.1"] },
    { "id": 2, "tasks": ["2.2", "2.3", "2.4", "2.5"] },
    { "id": 3, "tasks": ["3.1", "3.2"] },
    { "id": 4, "tasks": ["3.3", "4.1"] },
    { "id": 5, "tasks": ["4.2", "4.3", "4.4", "5"] },
    { "id": 6, "tasks": ["6.1", "7.1"] },
    { "id": 7, "tasks": ["6.2", "6.3", "7.2"] },
    { "id": 8, "tasks": ["7.3", "7.4", "7.5"] },
    { "id": 9, "tasks": ["8"] },
    { "id": 10, "tasks": ["9.1"] },
    { "id": 11, "tasks": ["9.2", "9.3", "9.4"] },
    { "id": 12, "tasks": ["9.5", "9.6"] },
    { "id": 13, "tasks": ["9.7", "9.8", "9.9"] },
    { "id": 14, "tasks": ["9.10", "9.11"] },
    { "id": 15, "tasks": ["9.12"] },
    { "id": 16, "tasks": ["10"] },
    { "id": 17, "tasks": ["11.1"] },
    { "id": 18, "tasks": ["11.2", "11.3", "11.4", "11.5"] },
    { "id": 19, "tasks": ["11.6", "11.7"] },
    { "id": 20, "tasks": ["11.8"] },
    { "id": 21, "tasks": ["12"] },
    { "id": 22, "tasks": ["13.1"] },
    { "id": 23, "tasks": ["13.2", "13.3"] },
    { "id": 24, "tasks": ["14"] }
  ]
}
```
