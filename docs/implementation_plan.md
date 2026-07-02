# Implementation Plan: CasePrep Pro Feature Upgrades

This plan details the step-by-step execution to upgrade CasePrep Pro with premium design features, a learning roadmap, canvas tree mapping, and voice-assisted simulations.

---

## Proposed Changes

### Component 1: Visual Design System (Liquid Glass Theme)
We will refine our layout tokens and stylesheets to introduce layered depth, cursor-tracking borders, and a noise grain texture.

#### [MODIFY] [index.css](file:///C:/Users/LENOVO/.gemini/antigravity/scratch/case-interview-prep/public/css/index.css)
- Add styling variables for grain texture, radial gradients, and animated hover glows.
- Implement the radial gradient backdrop overlay with a lightweight CSS-based noise generator.

#### [MODIFY] [components.css](file:///C:/Users/LENOVO/.gemini/antigravity/scratch/case-interview-prep/public/css/components.css)
- Implement proximity-based glowing border designs for buttons, cards, and modal sheets.
- Refine hover animations for cards using CSS `scale3d` transitions.

---

### Component 2: Curated Learning Roadmap UI
We will introduce a dedicated study section inside the SPA containing ordered prep guides, descriptions, and learning links.

#### [MODIFY] [index.html](file:///C:/Users/LENOVO/.gemini/antigravity/scratch/case-interview-prep/public/index.html)
- Add a new nav menu option for the **Learning Roadmap** in the sidebar and mobile bottom bars.
- Insert the template container `<section id="view-learning-roadmap" class="content-view">` with filter options.

#### [MODIFY] [api.js](file:///C:/Users/LENOVO/.gemini/antigravity/scratch/case-interview-prep/public/js/api.js)
- Add a helper to load static roadmap data or request it from the backend questions/tips endpoints.

#### [MODIFY] [study.js](file:///C:/Users/LENOVO/.gemini/antigravity/scratch/case-interview-prep/public/js/study.js)
- Implement `renderRoadmap()` to inject ordered lessons, category badges, and clickable reference links.

#### [MODIFY] [app.js](file:///C:/Users/LENOVO/.gemini/antigravity/scratch/case-interview-prep/public/js/app.js)
- Bind navigation routes for the `learning-roadmap` view state.

---

### Component 3: Canvas-Based Case Mapping Node Builder
We will implement an interactive whiteboard panel inside the study view. This allows candidates to visually map out issue trees (e.g. MECE structures, revenue/cost trees) by dragging and linkable node cards.

#### [NEW] [canvas.js](file:///C:/Users/LENOVO/.gemini/antigravity/scratch/case-interview-prep/public/js/canvas.js)
- Introduce a lightweight HTML5 Canvas or SVG connector script supporting:
  - Adding a node card with custom text.
  - Drag-and-drop movement of node cards.
  - Animate liquid metal SVG path connections between parent and child nodes.
  - Exporting the workspace layout as a PNG image.

---

### Component 4: Voice-First Mock Simulation
We will integrate voice recording capabilities inside the active mock interview view, utilizing browser-native Web Speech API APIs.

#### [MODIFY] [index.html](file:///C:/Users/LENOVO/.gemini/antigravity/scratch/case-interview-prep/public/index.html)
- Add a **Speech Mode** toggle checkbox in the Mock Interview setup.
- Add a recording visualizer element (pulse indicator) and a "Click to Speak / Pause" button inside the active session screen.

#### [MODIFY] [interview.js](file:///C:/Users/LENOVO/.gemini/antigravity/scratch/case-interview-prep/public/js/interview.js)
- Wire Speech Recognition (`webkitSpeechRecognition`) inside the active interview sequence.
- When Voice Mode is enabled, capture spoken input and feed it directly into the text area in real-time.
- Calculate filler words metrics ("uh", "like", "actually", "um") post-submission and display the counts in the self-evaluation feedback report.

---

## Verification Plan

### Automated Verification
- Run local server validation using `node server.js` to verify no server-side compilation crashes occur.

### Manual Verification
1. Open the app at `http://localhost:3000`.
2. Check the new **Learning Roadmap** view, verify that all external links open in a new tab.
3. Open **Mock Interview**, select **Voice Mode**, and verify the browser asks for microphone access and transcribes spoken speech into the answer panel.
4. Launch the **Canvas Tree Builder** inside the frameworks view and verify that node cards are draggable, connected with lines, and exportable.
