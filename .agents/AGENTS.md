# Project Rules & Guidelines: CasePrep Pro

These rules apply to the CasePrep Pro project workspace. All agents working on this project must adhere to these guidelines.

---

## 1. Tech Stack & Database Architecture
- **Runtime**: Node.js (v22.5.0+ or v24+)
- **Database**: Native SQLite via Node's built-in `node:sqlite` module (using `DatabaseSync`).
- **No Native Addons**: DO NOT install or use `better-sqlite3` or any other native binary drivers. This prevents build failures during installation on developer machines lacking native compilation tools (Visual Studio Build Tools / GCC).
- **Transactions**: For bulk inserts or operations requiring transaction safety, use explicit SQL transactions:
  ```javascript
  db.exec('BEGIN TRANSACTION');
  try {
    // queries...
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
  ```

---

## 2. API Routing Conventions
- All backend routes are located in `server/routes/` and mounted in `server.js`.
- **Security**: Never return password hashes in response payloads.
- **REST Endpoints**:
  - Session complete: `POST /api/sessions/:id/complete` (updates statistics and aggregates average scores).
  - Session history: `GET /api/sessions` (returns the user's completed sessions list).
  - Question bookmarks: `GET /api/questions/bookmarks` (returns the user's active bookmark ID array).
  - Tips: `GET /api/questions/tips` (serves the static learning tips content).

---

## 3. UI/CSS Coding Style
- Standard Inter font from Google Fonts.
- Premium dark glassmorphism theme using CSS variables (`index.css` and `components.css`).
- Zero UI placeholders: use dynamic mock generators or AI services for text and details.
- Avoid third-party JS packages where simple native vanilla code suffices (e.g., SVG-based progress rings and custom CSS bar charts).

---

## 4. Frontend Script Structure
- Define global namespaces on `window` (e.g., `window.App`, `window.API`, `window.Study`, `window.Interview`, `window.Timer`, `window.Scoring`, `window.Admin`).
- Maintain the strict load order inside `index.html`:
  1. `storage.js`
  2. `api.js`
  3. `timer.js`
  4. `scoring.js`
  5. `auth.js`
  6. `study.js`
  7. `interview.js`
  8. `admin.js`
  9. `app.js` (loaded last to bootstrap the application)
