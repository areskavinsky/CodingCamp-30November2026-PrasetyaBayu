# Requirements Document

## Introduction

The Todo List Life Dashboard is a standalone, frontend-only personal productivity web application built with HTML, CSS, and Vanilla JavaScript. It runs entirely in the browser with no server, build step, or framework. The app gives users a single page that shows the current time and date, a focus countdown timer, a persistent to-do list, and a set of customisable quick-link buttons. All data is stored in the browser's LocalStorage so it survives page refreshes without any backend.

## Glossary

- **Dashboard**: The single-page web application described in this document.
- **LocalStorage**: The browser's `window.localStorage` API used for client-side persistent storage.
- **Greeting_Widget**: The UI section that displays the current time, date, and time-of-day greeting.
- **Timer**: The focus countdown timer widget on the Dashboard.
- **Todo_Manager**: The UI section and associated logic that manages the to-do list.
- **Task**: A single to-do item consisting of a text description and a completion state.
- **QuickLinks_Manager**: The UI section and associated logic that manages quick-link buttons.
- **Link**: A quick-link entry consisting of a user-supplied label and URL.
- **User**: The person operating the Dashboard in a browser.

---

## Requirements

### Requirement 1: Technology Stack

**User Story:** As a developer, I want the Dashboard to use only HTML, CSS, and Vanilla JavaScript, so that it can run in any modern browser without installing dependencies or running a build process.

#### Acceptance Criteria

1. THE Dashboard SHALL be implemented using HTML, CSS, and Vanilla JavaScript only, with no third-party frameworks, libraries, or transpilers.
2. THE Dashboard SHALL consist of exactly one HTML file at the project root, exactly one CSS file inside the `css/` directory, and exactly one JavaScript file inside the `js/` directory.
3. WHEN the Dashboard HTML file is opened directly in a browser via the `file://` protocol, THE Dashboard SHALL load and operate fully without errors.

---

### Requirement 2: Browser Compatibility

**User Story:** As a user, I want the Dashboard to work in any modern browser, so that I am not restricted to a single browser.

#### Acceptance Criteria

1. THE Dashboard SHALL function correctly in the latest stable releases of Chrome, Firefox, Edge, and Safari.
2. WHEN the Dashboard is loaded in a supported browser, THE Dashboard SHALL render all widgets without layout breakage or JavaScript errors.

---

### Requirement 3: Data Persistence

**User Story:** As a user, I want my tasks and quick links to survive a page refresh, so that I do not have to re-enter them every time I open the Dashboard.

#### Acceptance Criteria

1. THE Todo_Manager SHALL read persisted Task data from LocalStorage on page load and restore all previously saved Tasks.
2. THE QuickLinks_Manager SHALL read persisted Link data from LocalStorage on page load and restore all previously saved Links.
3. WHEN the User creates, edits, marks complete, or deletes a Task, THE Todo_Manager SHALL write the updated Task list to LocalStorage before the operation returns.
4. WHEN the User adds or deletes a Link, THE QuickLinks_Manager SHALL write the updated Link list to LocalStorage before the operation returns.
5. IF LocalStorage is unavailable or throws an error, THEN THE Dashboard SHALL display a visible warning message informing the User that data will not be saved.

---

### Requirement 4: Greeting Widget

**User Story:** As a user, I want to see the current time, date, and a contextual greeting when I open the Dashboard, so that the page feels personal and time-aware.

#### Acceptance Criteria

1. THE Greeting_Widget SHALL display the current local time in HH:MM format, updating every 60 seconds.
2. THE Greeting_Widget SHALL display the current local date in a human-readable format that includes the full weekday name, full month name, day of month, and four-digit year (e.g. "Thursday, 4 December 2026").
3. WHEN the current local hour is between 05:00 and 11:59 inclusive, THE Greeting_Widget SHALL display the greeting text "Good Morning".
4. WHEN the current local hour is between 12:00 and 17:59 inclusive, THE Greeting_Widget SHALL display the greeting text "Good Afternoon".
5. WHEN the current local hour is between 18:00 and 04:59 (next day) inclusive, THE Greeting_Widget SHALL display the greeting text "Good Evening".

---

### Requirement 5: Focus Timer

**User Story:** As a user, I want a 25-minute countdown timer with start, stop, and reset controls, so that I can use the Pomodoro technique to manage focused work sessions.

#### Acceptance Criteria

1. THE Timer SHALL initialise to exactly 25 minutes (1500 seconds) when the Dashboard loads.
2. WHEN the User activates the Start control, THE Timer SHALL begin counting down in one-second intervals, decrementing the displayed time by one second per interval.
3. WHILE the Timer is counting down, THE Timer SHALL display the remaining time in MM:SS format (e.g. "24:59").
4. WHEN the User activates the Stop control while the Timer is counting down, THE Timer SHALL pause the countdown and retain the current remaining time.
5. WHEN the User activates the Reset control, THE Timer SHALL stop any active countdown and restore the displayed time to 25:00.
6. WHEN the Timer reaches 00:00, THE Timer SHALL stop counting down and display "00:00".
7. WHEN the Timer reaches 00:00, THE Timer SHALL notify the User by playing an audible alert or displaying a visible on-screen notification.

---

### Requirement 6: To-Do List — Add Tasks

**User Story:** As a user, I want to add new tasks to my to-do list, so that I can track things I need to do.

#### Acceptance Criteria

1. THE Todo_Manager SHALL provide a text input field and a submit control for adding a new Task.
2. WHEN the User enters text in the input field and activates the submit control, THE Todo_Manager SHALL add a new Task with the entered text and an initial completion state of incomplete.
3. WHEN the User activates the submit control, THE Todo_Manager SHALL clear the text input field.
4. IF the User activates the submit control while the input field is empty or contains only whitespace, THEN THE Todo_Manager SHALL reject the submission and SHALL NOT add a Task.

---

### Requirement 7: To-Do List — Edit Tasks

**User Story:** As a user, I want to edit the text of an existing task, so that I can correct mistakes or update task descriptions.

#### Acceptance Criteria

1. THE Todo_Manager SHALL provide an edit control on each Task that is in the incomplete state.
2. WHEN the User activates the edit control on a Task, THE Todo_Manager SHALL replace the Task's display text with an editable text input pre-populated with the Task's current text.
3. WHEN the User confirms the edit, THE Todo_Manager SHALL update the Task's text to the new value and restore the Task to its standard display.
4. IF the User confirms the edit with an empty or whitespace-only value, THEN THE Todo_Manager SHALL reject the update and retain the Task's previous text.
5. WHEN the User cancels the edit, THE Todo_Manager SHALL discard all changes and restore the Task to its standard display without modifying the Task's text.

---

### Requirement 8: To-Do List — Mark Tasks as Done

**User Story:** As a user, I want to mark tasks as complete, so that I can distinguish finished work from outstanding work.

#### Acceptance Criteria

1. THE Todo_Manager SHALL provide a toggle control on each Task for marking completion.
2. WHEN the User activates the toggle control on an incomplete Task, THE Todo_Manager SHALL set the Task's completion state to complete and apply a visual distinction (such as a strikethrough style) to the Task text.
3. WHEN the User activates the toggle control on a complete Task, THE Todo_Manager SHALL set the Task's completion state to incomplete and remove the visual distinction from the Task text.

---

### Requirement 9: To-Do List — Delete Tasks

**User Story:** As a user, I want to delete tasks from the list, so that I can remove items I no longer need.

#### Acceptance Criteria

1. THE Todo_Manager SHALL provide a delete control on each Task.
2. WHEN the User activates the delete control on a Task, THE Todo_Manager SHALL remove that Task from the list permanently.

---

### Requirement 10: Quick Links

**User Story:** As a user, I want to save and open favourite website links from the Dashboard, so that I can reach my most-used sites with one click.

#### Acceptance Criteria

1. THE QuickLinks_Manager SHALL provide input fields for a link label and a URL, plus a submit control for adding a new Link.
2. WHEN the User fills in both the label and URL fields and activates the submit control, THE QuickLinks_Manager SHALL add a new Link button labelled with the supplied label.
3. WHEN the User activates a Link button, THE QuickLinks_Manager SHALL open the associated URL in a new browser tab.
4. IF the User activates the submit control while the label field is empty, whitespace-only, the URL field is empty, or whitespace-only, THEN THE QuickLinks_Manager SHALL reject the submission and SHALL NOT add a Link.
5. IF the supplied URL does not begin with `http://` or `https://`, THEN THE QuickLinks_Manager SHALL prepend `https://` to the URL before saving the Link.
6. THE QuickLinks_Manager SHALL provide a delete control on each Link button that, when activated, removes the Link permanently.

---

### Requirement 11: Performance

**User Story:** As a user, I want the Dashboard to load quickly and respond immediately to interactions, so that it does not interrupt my focus.

#### Acceptance Criteria

1. WHEN the Dashboard HTML file is opened in a supported browser on a standard desktop machine, THE Dashboard SHALL complete initial render and display all widgets within 2 seconds.
2. WHILE the User is interacting with the Dashboard, THE Dashboard SHALL reflect each interaction (button press, input change, timer tick) within 100 milliseconds.

---

### Requirement 12: Visual Design and Readability

**User Story:** As a user, I want the Dashboard to have a clean, readable layout, so that I can find and use each widget without confusion.

#### Acceptance Criteria

1. THE Dashboard SHALL apply a consistent visual hierarchy so that the Greeting_Widget, Timer, Todo_Manager, and QuickLinks_Manager are each visually distinct sections.
2. THE Dashboard SHALL use a base font size of at least 16px for all body text to ensure readability.
3. THE Dashboard SHALL maintain a legible contrast ratio of at least 4.5:1 between text and its background colour for all primary text elements, in accordance with WCAG 2.1 Level AA.
4. THE Dashboard SHALL be responsive and display without horizontal scrolling on viewport widths from 320px to 1920px.
