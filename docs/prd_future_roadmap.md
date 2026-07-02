# Product Requirement Document (PRD) & Curated Learning Roadmap
**Author**: Principal Product Manager & Design Lead, CasePrep Pro  
**Status**: Proposal (Draft for Review)  

---

## 1. Executive Summary & Design Vision

### The Problem
Most AI-generated SaaS platforms look identical: a dark dashboard, standard grid cards with 1px borders, indigo primary buttons, clean but sterile Inter typography, and absolute predictability. To stand out, CasePrep Pro must break away from this "generic AI-generated template" feel and shift toward a **tactile, premium, and highly responsive interactive workspace**.

### The Solution: "Liquid Glass" & Tactile Skeuomorphism
We will refine CasePrep Pro's interface into a design system that feels **organic and alive**:
- **Layered Transparency**: Moving from flat background cards to overlapping, depth-mapped glass layers.
- **Fluid Micro-interactions**: Hover events that warp gradients, borders that animate like liquid mercury, and buttons that respond to cursor speed.
- **Physical Feedback**: High-fidelity sound effects for interview transitions, page shifts, and timer completions, plus tactile card transitions.

---

## 2. Product Requirements (Future Developments)

### Feature 1: Canvas-Based Case Mapping (Tactile Workspace)
Candidates do not solve cases in text boxes; they draw on whiteboards. We must introduce an interactive canvas for mapping issue trees and MECE structures.
- **Interactive Tree Node Builder**: Users drag, drop, and link cards to draw issue trees directly in the app.
- **Liquid Connector Lines**: Connectors that bend and glow when nodes are moved, mimicking liquid metal.
- **Canvas Export**: Allow exporting the whiteboard diagram as a high-res PNG to share with coaches.

### Feature 2: Voice-First Mock Simulation
Consulting and PM interviews are highly conversational. The text-area input must be upgraded to a real-time voice modal.
- **Streaming Voice Interface**: Real-time speech-to-text (using browser Web Speech API or Whisper) allowing candidates to speak their answers.
- **AI Coach Voice Prompts**: The AI Coach speaks follow-up questions dynamically in a natural conversation loop.
- **Speech Analytics**: Post-interview analysis reporting filler words (e.g., "uh", "like", "actually"), tone variation, and pace (words per minute).

### Feature 3: Interactive Dynamic Case Generators
Move from static questions to live, branching simulations where the user's choices affect the business case outcome.
- **Choose-Your-Own-Adventure Cases**: Users choose which data to request, steering the case down different pathways.
- **API-Driven Graphing**: Inject interactive tables and live chart tools where users must calculate margins or plot break-even thresholds.

---

## 3. UI/UX Design System Specification

| Component | Current Implementation | Liquid Glass Upgrade Specification |
| :--- | :--- | :--- |
| **Theme Backdrop** | Dark solid background | Deep dark radial gradient with a fixed, subtle 3% grain noise texture overlay. |
| **Grid Cards** | Flat glassmorphic panels | Nested cards with glowing borders (`border-image` gradient) and subtle 3D hover scale transforms (`scale3d(1.02, 1.02, 1)`). |
| **Buttons** | Solid glass background | Translucent buttons with glowing inset shadows, shifting gradient highlights, and hover-warp expansions. |
| **Select Inputs** | Standard input boxes | Dropdowns that open inline blur flyouts with active color indicators and custom check animations. |
| **Scrollbars** | Standard thin gray bar | Glow-in-the-dark scrollbar thumb that expands slightly on hover. |

### Micro-Interactions Spec
- **Cursor Tracking Border Glow**: Cards track the cursor's proximity and cast a soft, radial highlight on their borders.
- **Star Evaluation Springs**: Rating stars bounce using physics-based spring models when clicked.
- **Timer Pulse**: The countdown timer rings expand and pulse red during the final 10 seconds of a round.

---

## 4. Curated Learning Roadmap & Preparation Materials

An ordered study curriculum containing selected external resources and step-by-step guides for PM and consulting case prep.

### Phase 1: Foundational Frameworks & Case Structuring
Learn how to break down complex business problems logically and cleanly.

1.  **Crafting MECE Frameworks**  
    - **Resource**: [Victor Cheng's MECE Guide](https://www.caseinterview.com/mece)  
    - **Target**: Master the principle of Mutually Exclusive, Collectively Exhaustive grouping.
2.  **The McKinsey Way (Structure & Problem Decomposition)**  
    - **Resource**: *The McKinsey Way* (Ethan Rasiel) — [Book Reference](https://www.amazon.com/McKinsey-Way-Ethan-M-Rasiel/dp/0070534571)  
    - **Target**: Understand hypothesis-driven structuring and issue trees.
3.  **Product Design Frameworks (CIRCLES Method)**  
    - **Resource**: *Decode and Conquer* (Lewis C. Lin) — [CIRCLES Method Guide](https://www.lewis-lin.com/blog/circles-method-product-design-framework)  
    - **Target**: Learn PM product design structuring: Clarify, Identify, Relate, Cut, Est. Metrics, Solve.

### Phase 2: Quantitative Estimation & Market Sizing
Develop the mental math models needed to estimate unknown figures under pressure.

4.  **Fermi Estimation Framework**  
    - **Resource**: [Brilliant.org Fermi Problems Guide](https://brilliant.org/wiki/fermi-paradox/)  
    - **Target**: Learn how to make order-of-magnitude estimations from base assumptions.
5.  **Market Sizing Practice Guide**  
    - **Resource**: [Crafting Cases Market Sizing Guide](https://www.craftingcases.com/market-sizing-cases/)  
    - **Target**: Practice top-down and bottom-up sizing cases (e.g., US EV market, gas stations count).

### Phase 3: Strategy & Product Metrics
Master strategic positioning models and key business growth metrics.

6.  **Product Metric Framework (AARRR Funnel)**  
    - **Resource**: [Dave McClure's Startup Metrics for Pirates](https://www.slideshare.net/slideshow/startup-metrics-for-pirates-long-version/250005)  
    - **Target**: Learn how to evaluate customer lifecycles: Acquisition, Activation, Retention, Referral, Revenue.
7.  **Industry Strategy (Porter's Five Forces)**  
    - **Resource**: [Harvard Business Review Porter's Five Forces](https://hbr.org/2008/01/the-five-competitive-forces-that-shape-strategy)  
    - **Target**: Evaluate market attractiveness and competitive dynamics.
8.  **The North Star Metric Framework**  
    - **Resource**: [Amplitude North Star Playbook](https://amplitude.com/north-star)  
    - **Target**: Define the key indicator of product-market fit and customer value.

### Phase 4: Mock Interviewing & Case Execution
Put the frameworks into practice under timed, interactive conditions.

9.  **Live Case Practice Sessions**  
    - **Resource**: [Case In Point by Marc Cosentino](https://www.caseinpoint.com/)  
    - **Target**: Study complete transcripts of actual consulting interviews.
10. **Product Manager Interview Preparation**  
    - **Resource**: [Exponent PM Interview Course](https://www.tryexponent.com/courses/pm)  
    - **Target**: Watch interactive mock interview recordings showing top-tier candidate answers.
