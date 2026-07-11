# 🎓 Exchange Buddy - Agentic AI NUS Exchange Planner

Exchange Buddy is a premium, client-side Single Page Application (SPA) designed to help National University of Singapore (NUS) students manage, plan, and execute their Student Exchange Programme (SEP) pre-departure tasks, course mappings, and visa timelines. 

---

## 🛠️ Technology Stack
*   **Frontend Structure & Layout:** HTML5 (Semantic Structure)
*   **Styling & Design System:** Vanilla CSS3 (Custom grid layouts, neon glow variables, responsive media queries, and glassmorphic designs)
*   **Application Logic:** Vanilla Modern JavaScript (ES6+ asynchronous modules, Fetch API, DOM manipulation)
*   **API Integrations:** NUSMods REST API, Google Gemini Developer API (Generate Content), OpenAI API
*   **Client Database:** LocalStorage (Persists student configurations, custom checklists, and mapping worksheets)

---

## 🚀 Key Features & Implementation Logic

### 1. Academic Course Mapping & Similarity Checker
**Description:**  
Enables students to map host university modules to equivalent NUS courses. It performs a semantic syllabus comparison and verifies if the match meets official department requirements (e.g., a **70% syllabus overlap** for Core modules and **50%** for Unrestricted Electives).

*   **Logic Implementation:**
    *   **Auto-Fetch NUS Modules:** Integrates with the [NUSMods API](https://api.nusmods.com/v2) to fetch the full list of offered modules. The `Auto-Fetch` button triggers `NUSModsAPI.getModuleDetails(moduleCode)`, which queries the API, retrieves JSON data, and automatically populates the module title, credits (MCs / CUs), and official syllabus description.
    *   **AI-Powered Similarity Analysis:** Sends a system-guided semantic evaluation request to either Gemini (`gemini-2.5-flash`) or OpenAI (`gpt-4o-mini`) based on the API keys configured in the Settings modal. It forces a structured JSON response containing a match percentage, Suggested Mapping Category (Core/Elective/UE/GE), and a detailed breakdown of curriculum overlap.
    *   **Offline Fallback:** If API keys are not connected, the analyzer falls back to a local **Cosine Similarity algorithm** in [mapper.js](file:///home/maxwell-guico/Exchange%20Buddy/mapper.js#L4-L53). This tokenizes both syllabi, filters out short stop-words, tallies token frequencies, and computes the dot product of their frequency vectors to calculate the cosine angle representing similarity.
*   **Tech Stack:** Fetch API, [NUSMods API](https://api.nusmods.com/v2), Gemini API, OpenAI API, Cosine Vector Math, and LocalStorage.

---

### 2. Visa Milestone Planner & Visual Gantt Chart
**Description:**  
Automatically generates target deadlines and provides a responsive, color-coded Gantt chart to track pre-departure visa checklist requirements (Acceptance, Fees, Bookings, Interview, Collection) for the USA, UK, South Korea, Japan, Germany, and Taiwan.

*   **Logic Implementation:**
    *   **Lead-Time Math:** Calculates deadlines dynamically relative to the user's **Target Departure Date** ($D$) using three distinct phase buffers:
        *   **Phase 1 (Acceptance & initial docs):** Target is **5.0 months** before departure ($D - 5.0$).
        *   **Phase 2 (Fees, forms & bookings):** Target is **3.5 months** before departure ($D - 3.5$).
        *   **Phase 3 (Interview & visa collection):** Target is **2.0 months** before departure ($D - 2.0$).
    *   **Precise Date Offsets:** To avoid JavaScript's native `.setMonth()` float truncation bug (e.g. subtracting `3.5` months), the app calculates day-based offsets:
        $$\text{Milestone Date} = D - \text{Math.round}(\text{Lead Months} \times 30.44) \text{ days}$$
    *   **Gantt Rendering:** In [app.js](file:///home/maxwell-guico/Exchange%20Buddy/app.js#L1199-L1353), `renderVisaGantt()` reads the computed milestone dates, checks the completeness of tasks within each phase, and paints progress bars using CSS Grid columns (partitioned as a `220px` spacer and a `1fr` timeline container). Bars are color-coded dynamically (Done = Green, In Progress = Blue/Gold, Overdue = Red).
*   **Tech Stack:** JavaScript Date Engine, CSS Grid & Flexbox, CSS Custom Properties (Variables), and LocalStorage.

---

### 3. Agentic AI Exchange Coordinator (Exchange Buddy AI)
**Description:**  
An interactive chat companion trained on NUS Faculty of Science / College of Design and Engineering (CDE) policies, providing instant answers to queries regarding module capping, EduRec submission channels, and country-specific travel adjustments.

*   **Logic Implementation:**
    *   **Contextual Guardrails:** The chatbot is initialized with a robust system prompt in [chat.js](file:///home/maxwell-guico/Exchange%20Buddy/chat.js#L4-L17) defining official NUS rules: mapping unit limits (24 MCs for semesters, 10 MCs for Summer), exclusion of Final Year Projects (FYP) from credit transfer, and standard syllabus similarity thresholds.
    *   **API Routing:** Manages multi-turn conversation logs in `chatHistory`. If a personal API key is saved in the browser's LocalStorage, requests are securely routed to the generative model. If disconnected, it falls back to a structured rule-based response parser using typing animation timers.
*   **Tech Stack:** Gemini API, OpenAI Chat Completions API, LocalStorage API, Asynchronous JavaScript Timers.

---

## ⚙️ Setup & Local Hosting
To run the project locally, start a static web server in the project directory:

```bash
# Python 3
python3 -m http.server 8000

# Node.js (Alternative)
npx http-server -p 8000
```
Open **[http://localhost:8000](http://localhost:8000)** in your browser to access the application.
