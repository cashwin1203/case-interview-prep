# CasePrep Pro

CasePrep Pro is an interactive prep platform designed to help product management and management consulting candidates prepare for case interviews. It features a complete study curriculum, timed mock interview simulations, and AI-driven coaching feedback.

## Features

### Dashboard and Analytics
- Day-Streak Tracker: Monitors practice consistency.
- Performance Metrics: Aggregates evaluation scores across multiple dimensions.
- Practice History: Lists completed sessions and scores.

### Study Mode
- Framework Library: Detailed structures for cases (e.g. MECE, CIRCLES, Market Entry).
- Question Bank: Curated database of consulting and PM cases.
- Tips and Methods: Strategy sheets and guides for typical case interviews.

### Prep Roadmap
- Step-by-Step Curriculum: 10 structured lessons ordered sequentially.
- Integrated Study Material: Quick references and external reading links.

### Case Canvas Whiteboard
- Node-Based Workspace: Draggable cards to map MECE structures and issue trees.
- Liquid Connectors: SVG-drawn paths connecting parent and child nodes dynamically.
- Image Export: Converts the canvas design to a PNG file for download.

### Mock Interview Simulator
- Active Session Timer: Countdown ring that pulses when time is running low.
- Voice-First Simulation: Real-time speech transcription inside the browser.
- Speech Telemetry: Automated parsing of filler words (e.g. "like", "um", "actually") in responses.
- AI Interview Coach: Integrates with Gemini 2.0 Flash to evaluate answers across structure, analysis, communication, and creativity.

### Admin CMS Dashboard
- Content Management: Complete create, read, update, and deactivation controls for questions and frameworks.
- User Management: Lists registered accounts and supports admin assignment.

## Architecture and Stack

CasePrep Pro is built using a clean, native JavaScript and Node.js setup to minimize dependencies:

- Frontend: Single Page Application (SPA) built with Vanilla HTML5, CSS3, and JavaScript. No external build processes or bundlers are required.
- Backend: Node.js with Express.
- Database: Built-in Node v24 SQLite database module (`node:sqlite`) using a single `DatabaseSync` instance. This completely avoids native Node-GYP compilers on Windows and ensures a simple setup.

## Setup Instructions

### Prerequisites
- Node.js version 24.x or higher.

### Installation

1. Install package dependencies:
   ```bash
   npm install
   ```

2. Configure environment variables. Duplicate the `.env.example` file and save it as `.env`:
   ```bash
   copy .env.example .env
   ```
   Modify the variables inside `.env` if necessary (e.g., set your Gemini API key under `GEMINI_API_KEY`).

3. Seed the database with default frameworks, questions, and admin user credentials:
   ```bash
   npm run seed
   ```

4. Start the local server:
   ```bash
   npm run dev
   ```

5. Access the application in your browser:
   ```
   http://localhost:3000
   ```

### Default Credentials
To log in and test CMS features, use the default admin user:
- Email: admin@caseprep.com
- Password: changeme123
