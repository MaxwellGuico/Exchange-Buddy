// app.js - Main Application State and Interface Controller

const App = {
  state: {
    selectedUniversityId: "uc_berkeley",
    partnerUniversities: [],
    departureDate: "",
    mappings: [],
    checklist: [],
    activeTab: "dashboard",
    faculty: "CDE",
    academicYear: "AY2026/2027",
    semester: "Semester 2",
    hasSetup: false
  },

  async init() {
    // 1. Initialize Partner Universities list
    this.state.partnerUniversities = [...window.ExchangeDatabase.universities];
    
    // 2. Populate Landing Setup Host dropdown initially
    const setupUniSelect = document.getElementById("setup-uni");
    if (setupUniSelect) {
      setupUniSelect.innerHTML = "";
      this.state.partnerUniversities.forEach(uni => {
        const option = document.createElement("option");
        option.value = uni.id;
        option.textContent = `${uni.name} (${uni.country})`;
        setupUniSelect.appendChild(option);
      });
    }

    // Load from local storage if available
    this.loadState();

    // Hide or show landing overlay depending on setup completion status
    const landingOverlay = document.getElementById("landing-page");
    if (landingOverlay) {
      if (this.state.hasSetup) {
        landingOverlay.classList.remove("active");
      } else {
        landingOverlay.classList.add("active");
      }
    }

    // 3. Bind tab navigation
    this.bindNavigation();

    // 4. Populate selectors
    this.populateUniversitySelectors();

    // 5. Load NUSMods autocomplete search list
    await this.initNUSModsAutocomplete();

    // 6. Bind events
    this.bindEvents();

    // 7. Initial render
    this.render();
  },

  // Save state to localStorage
  saveState() {
    localStorage.setItem("exchange_buddy_state", JSON.stringify({
      selectedUniversityId: this.state.selectedUniversityId,
      departureDate: this.state.departureDate,
      mappings: this.state.mappings,
      checklist: this.state.checklist,
      partnerUniversities: this.state.partnerUniversities,
      faculty: this.state.faculty,
      academicYear: this.state.academicYear,
      semester: this.state.semester,
      hasSetup: this.state.hasSetup
    }));
  },

  // Load state from localStorage
  loadState() {
    const saved = localStorage.getItem("exchange_buddy_state");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed.selectedUniversityId) this.state.selectedUniversityId = parsed.selectedUniversityId;
        if (parsed.departureDate) this.state.departureDate = parsed.departureDate;
        if (parsed.mappings) this.state.mappings = parsed.mappings;
        if (parsed.checklist && parsed.checklist.length > 0) this.state.checklist = parsed.checklist;
        if (parsed.faculty) this.state.faculty = parsed.faculty;
        if (parsed.academicYear) this.state.academicYear = parsed.academicYear;
        if (parsed.semester) this.state.semester = parsed.semester;
        if (parsed.hasSetup !== undefined) this.state.hasSetup = parsed.hasSetup;
        if (parsed.partnerUniversities && parsed.partnerUniversities.length > 0) {
          // Re-establish convertCredits functions for loaded universities
          this.state.partnerUniversities = parsed.partnerUniversities.map(u => {
            const match = window.ExchangeDatabase.universities.find(dbU => dbU.id === u.id);
            if (match) {
              u.convertCredits = match.convertCredits;
            } else {
              // Custom parsed university, default to 1:1.2 or similar conversion
              u.convertCredits = (c) => Math.round(c * 1.2);
            }
            return u;
          });
        }
      } catch (e) {
        console.error("Failed to load state:", e);
      }
    }

    // Initialize checklist if empty
    if (this.state.checklist.length === 0) {
      this.resetChecklistForUniversity();
    }
  },

  resetChecklistForUniversity() {
    const activeUni = this.getActiveUniversity();
    if (!activeUni) return;

    // Get country template
    let countryKey = "USA";
    if (activeUni.country === "UK") countryKey = "UK";
    else if (activeUni.country === "South Korea") countryKey = "South Korea";
    else if (activeUni.country === "Japan") countryKey = "Japan";
    else if (activeUni.country === "Germany") countryKey = "Germany";
    else if (activeUni.country === "Taiwan") countryKey = "Taiwan";

    const template = window.ExchangeDatabase.visaTemplates[countryKey];
    if (template) {
      this.state.checklist = template.checklist.map(item => ({ ...item }));
    } else {
      // Default checklist
      this.state.checklist = [
        { id: "v1", text: "Receive Host University Acceptance Letter", completed: false },
        { id: "v2", text: "Apply for Student Visa", completed: false },
        { id: "v3", text: "Schedule flight and purchase travel insurance", completed: false },
        { id: "v4", text: "Apply for student accommodation", completed: false }
      ];
    }
  },

  getActiveUniversity() {
    return this.state.partnerUniversities.find(u => u.id === this.state.selectedUniversityId);
  },

  bindNavigation() {
    const navItems = document.querySelectorAll(".nav-item");
    navItems.forEach(item => {
      item.addEventListener("click", (e) => {
        e.preventDefault();
        const tabId = item.getAttribute("data-tab");
        this.switchTab(tabId);
      });
    });

    // Settings Modal bindings
    const settingsBtn = document.getElementById("settings-btn");
    const modalOverlay = document.getElementById("settings-modal");
    const modalClose = document.getElementById("modal-close");
    const saveSettings = document.getElementById("save-settings");
    
    const providerSelect = document.getElementById("ai-provider-select");
    const geminiKeyInput = document.getElementById("api-key-input");
    const openaiKeyInput = document.getElementById("openai-key-input");
    const openaiModelSelect = document.getElementById("openai-model-select");

    const geminiGroup = document.getElementById("gemini-settings-group");
    const openaiGroup = document.getElementById("openai-settings-group");
    const openaiModelGroup = document.getElementById("openai-model-group");

    const toggleProviderFields = (provider) => {
      if (provider === "openai") {
        geminiGroup.style.display = "none";
        openaiGroup.style.display = "block";
        openaiModelGroup.style.display = "block";
      } else {
        geminiGroup.style.display = "block";
        openaiGroup.style.display = "none";
        openaiModelGroup.style.display = "none";
      }
    };

    providerSelect.addEventListener("change", (e) => {
      toggleProviderFields(e.target.value);
    });

    settingsBtn.addEventListener("click", () => {
      const activeProvider = localStorage.getItem("ai_provider") || "gemini";
      providerSelect.value = activeProvider;
      toggleProviderFields(activeProvider);

      geminiKeyInput.value = localStorage.getItem("gemini_api_key") || "";
      openaiKeyInput.value = localStorage.getItem("openai_api_key") || "";
      openaiModelSelect.value = localStorage.getItem("openai_model") || "gpt-4o-mini";

      modalOverlay.classList.add("active");
    });

    modalClose.addEventListener("click", () => {
      modalOverlay.classList.remove("active");
    });

    modalOverlay.addEventListener("click", (e) => {
      if (e.target === modalOverlay) {
        modalOverlay.classList.remove("active");
      }
    });

    saveSettings.addEventListener("click", () => {
      const provider = providerSelect.value;
      localStorage.setItem("ai_provider", provider);

      const geminiKey = geminiKeyInput.value.trim();
      if (geminiKey) {
        localStorage.setItem("gemini_api_key", geminiKey);
      } else {
        localStorage.removeItem("gemini_api_key");
      }

      const openaiKey = openaiKeyInput.value.trim();
      if (openaiKey) {
        localStorage.setItem("openai_api_key", openaiKey);
      } else {
        localStorage.removeItem("openai_api_key");
      }

      localStorage.setItem("openai_model", openaiModelSelect.value);

      modalOverlay.classList.remove("active");
      this.updateApiKeyBadge();
      alert("Settings saved successfully!");
    });

    this.updateApiKeyBadge();
  },

  updateApiKeyBadge() {
    const provider = localStorage.getItem("ai_provider") || "gemini";
    const geminiKey = localStorage.getItem("gemini_api_key");
    const openaiKey = localStorage.getItem("openai_api_key");
    const badge = document.getElementById("api-status");

    if (badge) {
      if (provider === "openai" && openaiKey) {
        const model = localStorage.getItem("openai_model") || "gpt-4o-mini";
        badge.className = "api-key-badge connected";
        badge.innerHTML = `● OpenAI Connected (${model})`;
      } else if (provider === "gemini" && geminiKey) {
        badge.className = "api-key-badge connected";
        badge.innerHTML = "● Gemini Connected";
      } else {
        badge.className = "api-key-badge disconnected";
        badge.innerHTML = "○ Local Offline Mode";
      }
    }
  },

  switchTab(tabId) {
    this.state.activeTab = tabId;
    
    // Update navigation styles
    document.querySelectorAll(".nav-item").forEach(item => {
      item.classList.toggle("active", item.getAttribute("data-tab") === tabId);
    });

    // Update visibility of content sections
    document.querySelectorAll(".tab-content").forEach(content => {
      content.classList.toggle("active", content.id === `${tabId}-tab`);
    });

    // Trigger tab-specific renders or actions
    if (tabId === "culture") {
      this.renderCulturalTab();
    } else if (tabId === "visa") {
      this.renderVisaTab();
    } else if (tabId === "academic") {
      this.renderAcademicTab();
    } else if (tabId === "dashboard") {
      this.renderDashboard();
    }
  },



  populateUniversitySelectors() {
    const selectors = [
      document.getElementById("host-uni-select"),
      document.getElementById("dashboard-uni-select")
    ];

    selectors.forEach(select => {
      if (!select) return;
      select.innerHTML = "";
      this.state.partnerUniversities.forEach(uni => {
        const option = document.createElement("option");
        option.value = uni.id;
        option.textContent = `${uni.name} (${uni.country})`;
        select.appendChild(option);
      });
    });

    // Set active select values
    if (document.getElementById("host-uni-select")) {
      document.getElementById("host-uni-select").value = this.state.selectedUniversityId;
    }
    if (document.getElementById("dashboard-uni-select")) {
      document.getElementById("dashboard-uni-select").value = this.state.selectedUniversityId;
    }
  },

  async initNUSModsAutocomplete() {
    const nusInput = document.getElementById("nus-code-input");
    const suggestionBox = document.getElementById("nus-suggestions");
    if (!nusInput || !suggestionBox) return;

    try {
      const modules = await window.NUSModsAPI.getModuleList();

      // Show suggestions on input
      nusInput.addEventListener("input", (e) => {
        const query = e.target.value.toUpperCase().trim();
        suggestionBox.innerHTML = "";

        if (query.length < 2) {
          suggestionBox.style.display = "none";
          return;
        }

        const filtered = modules
          .filter(m => m.moduleCode.includes(query) || m.title.toUpperCase().includes(query))
          .slice(0, 5); // Limit suggestions to top 5

        if (filtered.length === 0) {
          suggestionBox.style.display = "none";
          return;
        }

        filtered.forEach(mod => {
          const div = document.createElement("div");
          div.className = "autocomplete-suggestion";
          div.textContent = `${mod.moduleCode} - ${mod.title}`;
          div.addEventListener("click", async () => {
            nusInput.value = mod.moduleCode;
            suggestionBox.style.display = "none";
            
            // Auto fetch details and prefill
            try {
              document.getElementById("nus-title-input").value = "Loading title...";
              document.getElementById("nus-credits-input").value = "...";
              document.getElementById("nus-syllabus-input").value = "Loading syllabus details from NUSMods API...";

              const details = await window.NUSModsAPI.getModuleDetails(mod.moduleCode);
              document.getElementById("nus-title-input").value = details.title;
              document.getElementById("nus-credits-input").value = details.credits;
              document.getElementById("nus-syllabus-input").value = details.description;
            } catch (err) {
              document.getElementById("nus-title-input").value = mod.title;
              document.getElementById("nus-credits-input").value = 4;
              document.getElementById("nus-syllabus-input").value = "Failed to load detailed description. Enter manually.";
            }
          });
          suggestionBox.appendChild(div);
        });

        suggestionBox.style.display = "block";
      });

      // Hide suggestions when clicking outside
      document.addEventListener("click", (e) => {
        if (e.target !== nusInput) {
          suggestionBox.style.display = "none";
        }
      });

      // Bind Auto-Fetch button
      const fetchBtn = document.getElementById("fetch-nus-details-btn");
      if (fetchBtn) {
        fetchBtn.addEventListener("click", async () => {
          const query = nusInput.value.toUpperCase().trim();
          if (!query) {
            alert("Please type a module code or name first.");
            return;
          }

          // Search in the modules cache for a match
          // Look for an exact code match first
          let match = modules.find(m => m.moduleCode.toUpperCase() === query);
          if (!match) {
            // Then check if the code contains it
            match = modules.find(m => m.moduleCode.toUpperCase().includes(query));
          }
          if (!match) {
            // Then check if the title contains it
            match = modules.find(m => m.title.toUpperCase().includes(query));
          }

          if (!match) {
            alert(`No matching NUS module found for "${nusInput.value}".`);
            return;
          }

          // We found a match, update the input and fetch details
          nusInput.value = match.moduleCode;
          suggestionBox.style.display = "none";
          
          try {
            document.getElementById("nus-title-input").value = "Loading title...";
            document.getElementById("nus-credits-input").value = "...";
            document.getElementById("nus-syllabus-input").value = "Loading syllabus details from NUSMods API...";

            const details = await window.NUSModsAPI.getModuleDetails(match.moduleCode);
            document.getElementById("nus-title-input").value = details.title;
            document.getElementById("nus-credits-input").value = details.credits;
            document.getElementById("nus-syllabus-input").value = details.description;
          } catch (err) {
            document.getElementById("nus-title-input").value = match.title;
            document.getElementById("nus-credits-input").value = 4;
            document.getElementById("nus-syllabus-input").value = "Failed to load detailed description. Enter manually.";
          }
        });
      }

    } catch (err) {
      console.error("Autocomplete init error:", err);
    }
  },

  bindEvents() {
    // 0. Landing Page form submission & edit button
    const landingForm = document.getElementById("landing-form");
    const landingOverlay = document.getElementById("landing-page");
    
    if (landingForm) {
      landingForm.addEventListener("submit", (e) => {
        e.preventDefault();
        
        const faculty = document.getElementById("setup-faculty").value;
        const ay = document.getElementById("setup-ay").value;
        const sem = document.getElementById("setup-sem").value;
        const uni = document.getElementById("setup-uni").value;
        const date = document.getElementById("setup-date").value;
        
        this.state.faculty = faculty;
        this.state.academicYear = ay;
        this.state.semester = sem;
        this.state.selectedUniversityId = uni;
        this.state.departureDate = date;
        this.state.hasSetup = true;
        
        // Sync selects
        const partnerSelect = document.getElementById("host-uni-select");
        const dashSelect = document.getElementById("dashboard-uni-select");
        if (partnerSelect) partnerSelect.value = uni;
        if (dashSelect) dashSelect.value = uni;

        this.resetChecklistForUniversity();
        this.saveState();
        this.populateUniversitySelectors();
        
        // Render panels
        this.render();
        if (this.state.activeTab === "visa") this.renderVisaTab();
        else if (this.state.activeTab === "culture") this.renderCulturalTab();
        else if (this.state.activeTab === "academic") this.renderAcademicTab();
        
        // Fade out landing
        if (landingOverlay) {
          landingOverlay.classList.remove("active");
        }
      });
    }

    const editCohortBtn = document.getElementById("edit-cohort-btn");
    if (editCohortBtn) {
      editCohortBtn.addEventListener("click", () => {
        // Pre-fill setup inputs
        document.getElementById("setup-faculty").value = this.state.faculty;
        document.getElementById("setup-ay").value = this.state.academicYear;
        document.getElementById("setup-sem").value = this.state.semester;
        document.getElementById("setup-uni").value = this.state.selectedUniversityId;
        document.getElementById("setup-date").value = this.state.departureDate;
        
        if (landingOverlay) {
          landingOverlay.classList.add("active");
        }
      });
    }

    // 1. Host University Selection changes
    const handleUniChange = (e) => {
      this.state.selectedUniversityId = e.target.value;
      
      // Update other university selects
      const partnerSelect = document.getElementById("host-uni-select");
      const dashSelect = document.getElementById("dashboard-uni-select");
      if (partnerSelect) partnerSelect.value = this.state.selectedUniversityId;
      if (dashSelect) dashSelect.value = this.state.selectedUniversityId;
      
      this.resetChecklistForUniversity();
      this.saveState();
      
      // Re-trigger visual updates
      if (this.state.activeTab === "dashboard") this.renderDashboard();
      else if (this.state.activeTab === "visa") this.renderVisaTab();
      else if (this.state.activeTab === "culture") this.renderCulturalTab();
      else if (this.state.activeTab === "academic") this.renderAcademicTab();
    };

    if (document.getElementById("host-uni-select")) {
      document.getElementById("host-uni-select").addEventListener("change", handleUniChange);
    }
    if (document.getElementById("dashboard-uni-select")) {
      document.getElementById("dashboard-uni-select").addEventListener("change", handleUniChange);
    }

    // 2. CSV Uploader for Available Partner Universities
    const uploadInput = document.getElementById("pu-file-input");
    const uploadZone = document.getElementById("pu-upload-zone");
    
    if (uploadZone && uploadInput) {
      uploadZone.addEventListener("click", () => uploadInput.click());
      
      uploadZone.addEventListener("dragover", (e) => {
        e.preventDefault();
        uploadZone.style.borderColor = "var(--accent-cyan)";
      });

      uploadZone.addEventListener("dragleave", () => {
        uploadZone.style.borderColor = "rgba(255, 255, 255, 0.15)";
      });

      uploadZone.addEventListener("drop", (e) => {
        e.preventDefault();
        uploadZone.style.borderColor = "rgba(255, 255, 255, 0.15)";
        const file = e.dataTransfer.files[0];
        if (file) this.handleCSVUpload(file);
      });

      uploadInput.addEventListener("change", (e) => {
        const file = e.target.files[0];
        if (file) this.handleCSVUpload(file);
      });
    }

    // 3. Syllabus PDF/Text Upload
    const bindSyllabusUpload = (fileInputId, textareaId) => {
      const input = document.getElementById(fileInputId);
      if (!input) return;
      input.addEventListener("change", (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        if (file.type === "text/plain" || file.name.endsWith(".txt") || file.name.endsWith(".md") || file.name.endsWith(".csv")) {
          reader.onload = (evt) => {
            document.getElementById(textareaId).value = evt.target.result;
          };
          reader.readAsText(file);
        } else {
          // Mock PDF parsing
          document.getElementById(textareaId).value = `Loading text content from syllabus file: ${file.name}...\n\n[Parsed Content Draft]\nCourse Title: Advanced Data Structures & Algorithms\nThis course introduces fundamental concepts of computational problem solving. Focus areas include hash tables, balanced binary search trees, graph representations (adj list/matrix), DFS, BFS, Dijkstra's algorithm, dynamic programming, and complexity bounds. Recitation exercises include implementation testing in Python/Java.`;
        }
      });
    };

    bindSyllabusUpload("nus-pdf-input", "nus-syllabus-input");
    bindSyllabusUpload("partner-pdf-input", "partner-syllabus-input");

    // 4. Similarity Checker submit
    const analyzeBtn = document.getElementById("analyze-similarity-btn");
    if (analyzeBtn) {
      analyzeBtn.addEventListener("click", () => this.handleSyllabusAnalysis());
    }

    // 5. Add custom mapping to worksheet
    const saveMappingBtn = document.getElementById("save-mapping-btn");
    if (saveMappingBtn) {
      saveMappingBtn.addEventListener("click", () => this.handleSaveCustomMapping());
    }

    // 6. Pre-approved mapping search and add
    const searchPreapprovedBtn = document.getElementById("search-preapproved-btn");
    const preApprovedSelect = document.getElementById("preapproved-select");
    
    if (searchPreapprovedBtn && preApprovedSelect) {
      searchPreapprovedBtn.addEventListener("click", () => {
        const activeUni = this.getActiveUniversity();
        const preapproved = window.ExchangeDatabase.preApprovedMappings.filter(m => m.universityId === activeUni.id);
        
        preApprovedSelect.innerHTML = "<option value=''>-- Select Pre-Approved Course --</option>";
        preapproved.forEach((m, idx) => {
          const opt = document.createElement("option");
          opt.value = idx;
          opt.textContent = `${m.partnerCode} (${m.partnerTitle}) ➔ ${m.nusCode} (${m.nusTitle}) [Approved]`;
          preApprovedSelect.appendChild(opt);
        });
        
        document.getElementById("preapproved-search-container").style.display = "block";
      });

      preApprovedSelect.addEventListener("change", (e) => {
        const idx = e.target.value;
        if (idx === "") return;
        
        const activeUni = this.getActiveUniversity();
        const preapproved = window.ExchangeDatabase.preApprovedMappings.filter(m => m.universityId === activeUni.id);
        const match = preapproved[idx];
        
        if (match) {
          // Pre-populate manual form
          document.getElementById("partner-code-input").value = match.partnerCode;
          document.getElementById("partner-title-input").value = match.partnerTitle;
          document.getElementById("partner-credits-input").value = match.partnerCredits;
          
          document.getElementById("nus-code-input").value = match.nusCode;
          document.getElementById("nus-title-input").value = match.nusTitle;
          document.getElementById("nus-credits-input").value = match.nusCredits;
          
          document.getElementById("nus-syllabus-input").value = `Syllabus for pre-approved NUS Course: ${match.nusTitle}. Key topics matching ${match.partnerCode}.`;
          document.getElementById("partner-syllabus-input").value = `Syllabus for pre-approved Partner Course: ${match.partnerTitle}. Key topics matching ${match.nusCode}.`;
          
          // Trigger similarity update
          this.updateSimilarityGauge(match.similarity);
          
          // Display pre-approved status information
          const container = document.getElementById("similarity-result-container");
          container.style.display = "block";
          
          document.getElementById("sim-score-text").className = "text-cyan";
          document.getElementById("sim-explanation").innerHTML = `
            <div class='badge badge-success mb-4'>Pre-Approved Module Mapping</div>
            <p>This course pairing matches a pre-existing pre-approved record in the database. Similarity index calculated is ${match.similarity}%. You can submit this mapping worksheet directly without manual dean approval.</p>
          `;
          
          document.getElementById("mapping-type-select").value = match.mappingType;
          
          document.getElementById("preapproved-search-container").style.display = "none";
        }
      });
    }

    // 7. Credit Calculator Keyup inputs
    const partnerCreditInput = document.getElementById("partner-credits-input");
    if (partnerCreditInput) {
      partnerCreditInput.addEventListener("input", (e) => {
        const val = parseFloat(e.target.value);
        const display = document.getElementById("converted-credits-preview");
        if (isNaN(val) || val <= 0) {
          display.textContent = "Converted NUS MCs: --";
          return;
        }
        
        const converted = window.CourseMapper.calculateCredits(this.state.selectedUniversityId, val);
        display.innerHTML = `Converted NUS MCs: <strong class='text-cyan'>${converted} MCs</strong>`;
        
        // Auto fill NUS credits input if empty
        const nusCreditsInput = document.getElementById("nus-credits-input");
        if (nusCreditsInput && !nusCreditsInput.value) {
          nusCreditsInput.value = converted;
        }
      });
    }

    // 8. Departure Date Change
    const departureInput = document.getElementById("departure-date-input");
    if (departureInput) {
      departureInput.addEventListener("change", (e) => {
        this.state.departureDate = e.target.value;
        this.saveState();
        this.renderVisaTab();
        this.renderDashboard();
      });
    }

    // 9. AI Chat Box Submit
    const chatForm = document.getElementById("chat-form");
    const chatInput = document.getElementById("chat-input");
    if (chatForm && chatInput) {
      chatForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const msg = chatInput.value.trim();
        if (!msg) return;

        this.appendChatMessage("user", msg);
        chatInput.value = "";
        
        // Add loading bubble
        const loadingId = this.appendChatMessage("model", "<span class='scanner-spinner' style='width:20px;height:20px;display:inline-block;'></span> Exchange Buddy is planning...", true);

        window.ExchangeChat.sendMessage(msg, 
          (chunk) => {
            // Update bubble
            const bubble = document.getElementById(loadingId);
            if (bubble) bubble.innerHTML = this.formatMarkdown(chunk);
          },
          (err) => {
            console.error(err);
          }
        );
      });
    }
    
    // Clear chat button
    const clearChatBtn = document.getElementById("clear-chat-btn");
    if (clearChatBtn) {
      clearChatBtn.addEventListener("click", () => {
        window.ExchangeChat.clearHistory();
        const container = document.getElementById("chat-messages-container");
        if (container) {
          container.innerHTML = `
            <div class="message model">
              Hello! I am your <strong>Exchange Buddy AI</strong> 🎓. How can I help you plan your departure, manage course mapping worksheets, or organize your visa checklist today?
            </div>
          `;
        }
      });
    }
  },

  handleCSVUpload(file) {
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target.result;
      const lines = text.split("\n");
      const parsedUnis = [];

      lines.forEach((line, idx) => {
        if (idx === 0 || !line.trim()) return; // Skip headers or empty lines
        
        // Basic CSV column split: University Name, Country, Location, Credits formula
        const parts = line.split(",").map(p => p.trim().replace(/^"|"$/g, ''));
        if (parts.length >= 2) {
          const name = parts[0];
          const country = parts[1];
          const location = parts[2] || `${country} Region`;
          const id = name.toLowerCase().replace(/[^a-z0-9]/g, "_");
          
          parsedUnis.push({
            id,
            name,
            country,
            location,
            creditSystem: "Custom Units",
            creditRatioDescription: "Parsed from CSV (Default: 1 Credit = 1.2 NUS MCs)",
            convertCredits: (c) => Math.round(c * 1.2),
            visaType: `${country} Student Visa`,
            googleSearchQuery: `${country.replace(" ", "+")}+student+visa+application+Singapore`
          });
        }
      });

      if (parsedUnis.length > 0) {
        // Merge with existing universities, avoiding duplicates
        parsedUnis.forEach(newUni => {
          const exists = this.state.partnerUniversities.findIndex(u => u.id === newUni.id);
          if (exists !== -1) {
            this.state.partnerUniversities[exists] = newUni;
          } else {
            this.state.partnerUniversities.push(newUni);
          }
        });

        this.populateUniversitySelectors();
        this.saveState();
        
        // Show success alert
        const uploaderDisplay = document.getElementById("csv-upload-status");
        if (uploaderDisplay) {
          uploaderDisplay.innerHTML = `
            <div class='badge badge-success' style='width: 100%; text-align: center; padding: 8px;'>
              Successfully loaded ${parsedUnis.length} universities from batch file!
            </div>
          `;
        }
        alert(`Successfully imported ${parsedUnis.length} Partner Universities!`);
      } else {
        alert("Failed to parse any universities. Please ensure the CSV has column format: University Name, Country, [Location]");
      }
    };
    reader.readAsText(file);
  },

  async handleSyllabusAnalysis() {
    const nusCode = document.getElementById("nus-code-input").value.toUpperCase().trim();
    const partnerCode = document.getElementById("partner-code-input").value.toUpperCase().trim();
    const partnerTitle = document.getElementById("partner-title-input").value.trim();
    const nusSyllabus = document.getElementById("nus-syllabus-input").value.trim();
    const partnerSyllabus = document.getElementById("partner-syllabus-input").value.trim();

    if (!nusCode || !partnerCode || !nusSyllabus || !partnerSyllabus) {
      alert("Please pre-fill both Course Codes and paste/upload both Syllabus Descriptions before analyzing.");
      return;
    }

    // Show scanner overlay
    const scanner = document.getElementById("mapper-scanner");
    if (scanner) scanner.classList.add("active");

    try {
      const result = await window.CourseMapper.analyzeSimilarity(
        nusCode,
        nusSyllabus,
        partnerSyllabus,
        partnerCode,
        partnerTitle
      );

      // Simulate a small delay for visual experience
      setTimeout(() => {
        if (scanner) scanner.classList.remove("active");
        
        // Render similarity result gauge
        this.updateSimilarityGauge(result.score);

        const container = document.getElementById("similarity-result-container");
        container.style.display = "block";

        // Setup warning colors based on similarity thresholds
        const scoreText = document.getElementById("sim-score-text");
        let scoreClass = "text-danger";
        let thresholdNotice = "";

        if (result.score >= 70) {
          scoreClass = "text-cyan";
          thresholdNotice = "<div class='badge badge-success'>Meets 70% threshold (Core/Elective Map)</div>";
        } else if (result.score >= 50) {
          scoreClass = "text-purple";
          thresholdNotice = "<div class='badge badge-warning'>Meets 50% threshold (Elective Only Map)</div>";
        } else {
          scoreClass = "text-danger";
          thresholdNotice = "<div class='badge badge-danger'>Below Threshold (Requires Restructuring)</div>";
        }

        scoreText.className = scoreClass;
        
        // Warning if similarity might need confirmation
        const alertThreshold = result.score < 70 ? `
          <div class="info-alert mt-4" style="border-color:#fbbf24; background-color:rgba(245,158,11,0.05)">
            <strong>⚠️ Check Similarity Requirements:</strong> NUS SoC/FASS departments standardly require <strong>70% syllabus overlap</strong> to map core modules. Please verify if your department permits a 50% threshold for Unrestricted Electives.
          </div>
        ` : "";

        document.getElementById("sim-explanation").innerHTML = `
          ${thresholdNotice}
          <p class="mt-4">${result.explanation}</p>
          ${alertThreshold}
        `;

        document.getElementById("mapping-type-select").value = result.mappingType;

        // Save analysis results temporarily in state to allow user to add it
        this.lastAnalysis = {
          partnerCode,
          partnerTitle,
          partnerCredits: parseFloat(document.getElementById("partner-credits-input").value) || 0,
          nusCode,
          nusTitle: document.getElementById("nus-title-input").value,
          nusCredits: parseFloat(document.getElementById("nus-credits-input").value) || 4,
          similarity: result.score,
          mappingType: result.mappingType,
          explanation: result.explanation
        };

      }, 1500);

    } catch (e) {
      if (scanner) scanner.classList.remove("active");
      alert("Error calculating similarity check: " + e.message);
    }
  },

  updateSimilarityGauge(score) {
    const progressCircle = document.getElementById("similarity-progress-ring");
    const label = document.getElementById("similarity-percent-label");
    if (!progressCircle || !label) return;

    // Standard svg circumference is 2 * pi * r = 2 * 3.1415 * 70 = ~440
    const circumference = 440;
    const offset = circumference - (score / 100) * circumference;
    progressCircle.style.strokeDashoffset = offset;
    label.textContent = `${score}%`;
  },

  handleSaveCustomMapping() {
    if (!this.lastAnalysis) {
      alert("Please run a Syllabus Similarity Analysis first before adding to the worksheet.");
      return;
    }

    const mappingType = document.getElementById("mapping-type-select").value;
    const item = {
      ...this.lastAnalysis,
      mappingType,
      status: this.lastAnalysis.similarity >= 70 ? "Approved" : (this.lastAnalysis.similarity >= 50 ? "Pending Approval" : "Rejected"),
      id: Date.now()
    };

    this.state.mappings.push(item);
    this.saveState();
    this.renderAcademicTab();
    this.renderDashboard();

    // Reset analyzer UI
    document.getElementById("similarity-result-container").style.display = "none";
    this.lastAnalysis = null;
    
    // Reset manual form fields
    document.getElementById("partner-code-input").value = "";
    document.getElementById("partner-title-input").value = "";
    document.getElementById("partner-credits-input").value = "";
    document.getElementById("nus-code-input").value = "";
    document.getElementById("nus-title-input").value = "";
    document.getElementById("nus-credits-input").value = "";
    document.getElementById("nus-syllabus-input").value = "";
    document.getElementById("partner-syllabus-input").value = "";
    this.updateSimilarityGauge(0);
    
    alert("Module mapping added to your Course Mapping Worksheet!");
  },

  handleDeleteMapping(id) {
    if (confirm("Are you sure you want to remove this module mapping?")) {
      this.state.mappings = this.state.mappings.filter(m => m.id !== id);
      this.saveState();
      this.renderAcademicTab();
      this.renderDashboard();
    }
  },

  appendChatMessage(role, text, returnId = false) {
    const container = document.getElementById("chat-messages-container");
    if (!container) return;

    const div = document.createElement("div");
    const id = "msg-" + Date.now() + "-" + Math.floor(Math.random() * 100);
    div.id = id;
    div.className = `message ${role}`;
    div.innerHTML = role === "user" ? text : this.formatMarkdown(text);
    container.appendChild(div);

    // Scroll to bottom
    container.scrollTop = container.scrollHeight;

    if (returnId) return id;
  },

  formatMarkdown(text) {
    // Simple markdown formatting helper for headings, bullets, bold
    return text
      .replace(/### (.*)/g, "<h3>$1</h3>")
      .replace(/## (.*)/g, "<h2>$1</h2>")
      .replace(/# (.*)/g, "<h1>$1</h1>")
      .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
      .replace(/\*(.*?)\*/g, "<em>$1</em>")
      .replace(/- (.*)/g, "<li>$1</li>")
      .replace(/\n/g, "<br>");
  },

  render() {
    this.renderDashboard();
    this.updateApiKeyBadge();
  },

  renderDashboard() {
    const activeUni = this.getActiveUniversity();
    if (!activeUni) return;

    // 0. Render Cohort and Cap displays
    const cohortEl = document.getElementById("dash-cohort-display");
    const capEl = document.getElementById("dash-cap-display");

    if (cohortEl && capEl) {
      cohortEl.textContent = `NUS ${this.state.faculty} | ${this.state.academicYear} | ${this.state.semester}`;
      
      let cap = 24;
      if (this.state.semester === "Summer Programme") cap = 10;
      else if (this.state.semester === "Winter Programme") cap = 5;

      capEl.textContent = `Cap: ${cap} MCs`;
      
      // Toggle warning color on cap if exceeded
      const totalMapped = this.state.mappings
        .filter(m => m.status !== "Rejected")
        .reduce((sum, m) => sum + parseFloat(m.nusCredits), 0);
      
      if (totalMapped > cap) {
        capEl.className = "badge badge-danger";
        capEl.textContent = `Cap Exceeded! (${totalMapped}/${cap} MCs)`;
      } else {
        capEl.className = "badge badge-warning";
      }
    }

    // 1. Target Host display
    const uniText = document.getElementById("dash-host-display");
    if (uniText) {
      uniText.innerHTML = `Exchange to: <strong class='text-cyan'>${activeUni.name}</strong> (${activeUni.location})`;
    }

    // 2. Countdowns
    const countdownEl = document.getElementById("dash-countdown");
    if (countdownEl) {
      if (this.state.departureDate) {
        const diff = new Date(this.state.departureDate) - new Date();
        const days = Math.ceil(diff / (1000 * 60 * 60 * 24));
        if (days > 0) {
          countdownEl.innerHTML = `<span class='text-cyan'>${days}</span> days to departure`;
        } else if (days === 0) {
          countdownEl.textContent = "Departure day is today! Safe travels! ✈️";
        } else {
          countdownEl.textContent = "Exchange completed!";
        }
      } else {
        countdownEl.innerHTML = "<span class='text-muted'>Set departure date in Visa tab</span>";
      }
    }

    // 3. Stats widgets
    const mappedCredits = this.state.mappings
      .filter(m => m.status !== "Rejected")
      .reduce((sum, m) => sum + parseFloat(m.nusCredits), 0);
    
    const creditsWidget = document.getElementById("stat-credits");
    if (creditsWidget) creditsWidget.textContent = `${mappedCredits} MCs`;

    const totalChecklist = this.state.checklist.length;
    const completedChecklist = this.state.checklist.filter(c => c.completed).length;
    const progressPercent = totalChecklist > 0 ? Math.round((completedChecklist / totalChecklist) * 100) : 0;
    
    const checklistWidget = document.getElementById("stat-checklist");
    if (checklistWidget) checklistWidget.textContent = `${completedChecklist}/${totalChecklist} Tasks`;

    const mappingWidget = document.getElementById("stat-mappings");
    if (mappingWidget) mappingWidget.textContent = `${this.state.mappings.length} Modules`;

    // 4. Progress bar filling
    const fill = document.getElementById("dash-progress-fill");
    const label = document.getElementById("dash-progress-label");
    if (fill && label) {
      fill.style.width = `${progressPercent}%`;
      label.textContent = `${progressPercent}% Completed`;
    }
  },

  renderAcademicTab() {
    const activeUni = this.getActiveUniversity();
    if (!activeUni) return;

    // Update University info details
    const label = document.getElementById("academic-host-label");
    if (label) {
      label.innerHTML = `Host Institution: <strong class='text-cyan'>${activeUni.name}</strong>`;
    }

    const conversionRuleText = document.getElementById("credit-ratio-label");
    if (conversionRuleText) {
      conversionRuleText.innerHTML = `Credit Conversion Metric: <em>${activeUni.creditRatioDescription}</em>`;
    }

    // Determine cap limits warning
    let cap = 24;
    if (this.state.semester === "Summer Programme") cap = 10;
    else if (this.state.semester === "Winter Programme") cap = 5;

    const totalMapped = this.state.mappings
      .filter(m => m.status !== "Rejected")
      .reduce((sum, m) => sum + parseFloat(m.nusCredits), 0);

    const warningDiv = document.getElementById("worksheet-cap-warning");
    if (warningDiv) {
      if (totalMapped > cap) {
        warningDiv.innerHTML = `
          <div class="info-alert" style="border-color: #f87171; background-color: rgba(239, 68, 68, 0.05); color: #f87171; margin-bottom: 0;">
            <strong>⚠️ Cohort Credit Cap Exceeded:</strong> Outgoing NUS ${this.state.faculty} students embarking in AY26/27 and beyond are capped at transfer-crediting a maximum of <strong>${cap} units (MCs)</strong> for a ${this.state.semester}. Your current worksheet total is <strong>${totalMapped} MCs</strong>. Please adjust your planned course mappings.
          </div>
        `;
      } else {
        warningDiv.innerHTML = `
          <div class="info-alert" style="border-color: rgba(16, 185, 129, 0.3); background-color: rgba(16, 185, 129, 0.05); color: #34d399; margin-bottom: 0;">
            <strong>✓ Credits Checked:</strong> Mapped credits total: <strong>${totalMapped} / ${cap} MCs</strong> maximum for a ${this.state.semester}.
          </div>
        `;
      }
    }

    // Render Course Mapping Worksheet table
    const tableBody = document.getElementById("worksheet-table-body");
    if (!tableBody) return;
    
    tableBody.innerHTML = "";
    
    if (this.state.mappings.length === 0) {
      tableBody.innerHTML = `
        <tr>
          <td colspan="7" style="text-align: center;" class="text-secondary">
            No modules added yet. Search pre-approved modules or check course similarity above to populate your worksheet!
          </td>
        </tr>
      `;
      return;
    }

    this.state.mappings.forEach((mapping) => {
      let badgeClass = "badge-warning";
      if (mapping.status === "Approved") badgeClass = "badge-success";
      if (mapping.status === "Rejected") badgeClass = "badge-danger";

      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td><strong>${mapping.partnerCode}</strong><br><span class="text-muted" style="font-size:0.8rem">${mapping.partnerTitle}</span></td>
        <td>${mapping.partnerCredits}</td>
        <td><strong>${mapping.nusCode}</strong><br><span class="text-muted" style="font-size:0.8rem">${mapping.nusTitle}</span></td>
        <td>${mapping.nusCredits} MCs</td>
        <td><span class="badge badge-info">${mapping.mappingType}</span></td>
        <td><span class="text-cyan">${mapping.similarity}%</span></td>
        <td><span class="badge ${badgeClass}">${mapping.status}</span></td>
        <td style="text-align: right;">
          <button class="btn btn-danger btn-sm" onclick="App.handleDeleteMapping(${mapping.id})">Remove</button>
        </td>
      `;
      tableBody.appendChild(tr);
    });
  },

  renderVisaTab() {
    const activeUni = this.getActiveUniversity();
    if (!activeUni) return;

    // Reset date input in DOM
    const input = document.getElementById("departure-date-input");
    if (input) input.value = this.state.departureDate;

    // Render Visa details cards
    const visaTitle = document.getElementById("visa-type-title");
    if (visaTitle) visaTitle.innerHTML = `Required Visa Category: <strong class='text-cyan'>${activeUni.visaType}</strong>`;

    // Pre-filled Google search
    const googleSearchBtn = document.getElementById("visa-google-search");
    if (googleSearchBtn) {
      googleSearchBtn.href = `https://www.google.com/search?q=${activeUni.googleSearchQuery}`;
    }

    // Render Checklist with dynamic deadlines calculated from departure date
    const container = document.getElementById("visa-checklist-container");
    if (!container) return;
    
    container.innerHTML = "";

    this.state.checklist.forEach((item, index) => {
      const div = document.createElement("div");
      div.className = `checklist-item ${item.completed ? 'completed' : ''}`;

      // Calculate task milestone if departure date is set
      let dateBadge = "";
      if (this.state.departureDate) {
        const depDateObj = new Date(this.state.departureDate);
        let leadMonths = 3;
        
        // Dynamic milestones: earlier steps should be done earlier
        if (index <= 2) leadMonths = 5.0; // Acceptance & documents: 5.0 months out
        else if (index <= 5) leadMonths = 3.5; // Application & fees: 3.5 months out
        else leadMonths = 2.0; // Collection: 2.0 months out (to allow visa settlement before booking tickets)

        const milestoneDate = new Date(depDateObj);
        milestoneDate.setDate(depDateObj.getDate() - Math.round(leadMonths * 30.44));
        
        const now = new Date();
        const daysLeft = Math.ceil((milestoneDate - now) / (1000 * 60 * 60 * 24));
        
        if (daysLeft < 0 && !item.completed) {
          dateBadge = `<span class="badge badge-danger" style="margin-left:auto">Overdue! (Target: ${milestoneDate.toLocaleDateString()})</span>`;
        } else if (daysLeft <= 14 && !item.completed) {
          dateBadge = `<span class="badge badge-warning" style="margin-left:auto">Due in ${daysLeft} days</span>`;
        } else {
          dateBadge = `<span class="badge badge-info" style="margin-left:auto">Target: ${milestoneDate.toLocaleDateString()}</span>`;
        }
      }

      div.innerHTML = `
        <input type="checkbox" class="checklist-checkbox" id="chk-${item.id}" ${item.completed ? 'checked' : ''}>
        <span>${item.text}</span>
        ${dateBadge}
      `;

      // Checkbox click bindings
      const chk = div.querySelector(".checklist-checkbox");
      chk.addEventListener("change", (e) => {
        this.state.checklist[index].completed = e.target.checked;
        this.saveState();
        this.renderVisaTab();
        this.renderDashboard();
      });

      container.appendChild(div);
    });

    this.renderVisaGantt();
  },

  renderVisaGantt() {
    const ganttContainer = document.getElementById("visa-gantt-chart");
    if (!ganttContainer) return;

    ganttContainer.innerHTML = "";

    if (!this.state.departureDate) {
      ganttContainer.innerHTML = `
        <div class="gantt-placeholder">
          ⚠️ Please set a Target Departure Date in the form above to generate the visual timeline.
        </div>
      `;
      return;
    }

    const depDate = new Date(this.state.departureDate);
    const now = new Date();

    // Define the phases with their target durations in months
    const phases = [
      {
        name: "Phase 1: Acceptance & Docs",
        subtitle: "Acceptance Letter, Financial Proof, Initial Application Forms",
        startLead: 5.0,
        endLead: 3.5,
        class: "phase1",
        indices: [0, 1, 2]
      },
      {
        name: "Phase 2: Fees, Forms & Bookings",
        subtitle: "Application Fees, Health Insurance, Booking Embassy/VFS Slot",
        startLead: 3.5,
        endLead: 2.0,
        class: "phase2",
        indices: [3, 4, 5]
      },
      {
        name: "Phase 3: Visa Submission & Stamp",
        subtitle: "Attend Interview, Submit Passport, Retrieve Visa Stamp",
        startLead: 2.0,
        endLead: 0.0,
        class: "phase3",
        indices: [6, 7, 8, 9]
      }
    ];

    // Build timeline scale labels
    const scaleDiv = document.createElement("div");
    scaleDiv.className = "gantt-scale";
    
    // Compute display dates for the scale
    const dates = [5.0, 3.5, 2.0, 0.0].map(lead => {
      const d = new Date(depDate);
      d.setDate(depDate.getDate() - Math.round(lead * 30.44));
      return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
    });

    scaleDiv.innerHTML = `
      <div class="gantt-scale-empty"></div>
      <div class="gantt-scale-labels" style="width: 100%;">
        <span style="position: absolute; left: 0%; font-weight: 700;">5.0m out (${dates[0]})</span>
        <span style="position: absolute; left: 30%; transform: translateX(-50%); font-weight: 700;">3.5m out (${dates[1]})</span>
        <span style="position: absolute; left: 60%; transform: translateX(-50%); font-weight: 700;">2.0m out (${dates[2]})</span>
        <span style="position: absolute; right: 0%; font-weight: 700; text-align: right;">Fly! (${dates[3]})</span>
      </div>
    `;
    ganttContainer.appendChild(scaleDiv);

    // Render each phase row
    phases.forEach(phase => {
      const row = document.createElement("div");
      row.className = "gantt-row mb-4";

      // 1. Label
      const labelDiv = document.createElement("div");
      labelDiv.className = "gantt-row-label";
      labelDiv.innerHTML = `
        <span class="gantt-row-title">${phase.name}</span>
        <span class="gantt-row-subtitle">${phase.subtitle}</span>
      `;
      row.appendChild(labelDiv);

      // 2. Visual Bar Track
      const trackContainer = document.createElement("div");
      trackContainer.className = "gantt-track-container";

      // Calculate state of tasks in this phase
      let completedCount = 0;
      let totalCount = 0;
      let isOverdue = false;

      phase.indices.forEach(idx => {
        const item = this.state.checklist[idx];
        if (item) {
          totalCount++;
          if (item.completed) {
            completedCount++;
          } else {
            // Check if item milestone is overdue
            const milestoneDate = new Date(depDate);
            let leadMonths = 2.0;
            if (idx <= 2) leadMonths = 5.0;
            else if (idx <= 5) leadMonths = 3.5;
            
            milestoneDate.setDate(depDate.getDate() - Math.round(leadMonths * 30.44));
            if (milestoneDate < now) {
              isOverdue = true;
            }
          }
        }
      });

      // Position calculations:
      const leftPercent = ((5.0 - phase.startLead) / 5.0) * 100;
      const widthPercent = ((phase.startLead - phase.endLead) / 5.0) * 100;

      const bar = document.createElement("div");
      
      let barClass = `gantt-bar gantt-bar-${phase.class}`;
      if (isOverdue && completedCount < totalCount) {
        barClass += " gantt-bar-overdue";
      }
      
      bar.className = barClass;
      bar.style.left = `${leftPercent}%`;
      bar.style.width = `${widthPercent}%`;

      // Status text on the bar
      let statusText = "";
      if (totalCount === 0) {
        statusText = "Not Applicable";
      } else if (completedCount === totalCount) {
        statusText = "✅ Done";
      } else if (isOverdue) {
        statusText = `🚨 OVERDUE (${completedCount}/${totalCount})`;
      } else {
        statusText = `⏳ In Progress (${completedCount}/${totalCount})`;
      }

      bar.innerHTML = `<span class="gantt-bar-text">${statusText}</span>`;
      trackContainer.appendChild(bar);

      row.appendChild(trackContainer);
      ganttContainer.appendChild(row);
    });
  },

  renderCulturalTab() {
    const activeUni = this.getActiveUniversity();
    if (!activeUni) return;

    const title = document.getElementById("cultural-country-title");
    if (title) title.innerHTML = `Cultural Immersion: Preparing for life in <strong class='text-cyan'>${activeUni.country}</strong>`;

    const contentDiv = document.getElementById("cultural-guide-content");
    if (!contentDiv) return;

    let countryKey = "USA";
    if (activeUni.country === "UK") countryKey = "UK";
    else if (activeUni.country === "South Korea") countryKey = "South Korea";
    else if (activeUni.country === "Japan") countryKey = "Japan";
    else if (activeUni.country === "Germany") countryKey = "Germany";

    const guide = window.ExchangeDatabase.culturalGuides[countryKey];
    
    // Set default search buttons
    const searchWrapper = document.getElementById("cultural-searches");
    if (searchWrapper) {
      searchWrapper.innerHTML = `
        <a class="search-chip" href="https://www.google.com/search?q=local+etiquette+and+taboos+in+${activeUni.country}" target="_blank">🌐 Etiquette & Taboos</a>
        <a class="search-chip" href="https://www.google.com/search?q=student+cost+of+living+in+${activeUni.location.replace(" ", "+")}" target="_blank">💰 Cost of Living in ${activeUni.location.split(',')[0]}</a>
        <a class="search-chip" href="https://www.google.com/search?q=academic+classroom+culture+in+${activeUni.country}" target="_blank">🎓 Academic Culture</a>
      `;
    }

    if (guide) {
      let etiquetteItems = guide.etiquette.map(e => `<li>${e}</li>`).join("");
      let survivalItems = guide.survival.map(s => `<li>${s}</li>`).join("");

      contentDiv.innerHTML = `
        <div class="grid-container equal-columns">
          <div class="card">
            <h3 class="card-title">🗣️ Communication & Greetings</h3>
            <p style="font-size: 0.95rem; line-height: 1.5; color: var(--text-secondary);">${guide.greeting}</p>
          </div>
          <div class="card">
            <h3 class="card-title">🚇 Transport & Transit Hacks</h3>
            <p style="font-size: 0.95rem; line-height: 1.5; color: var(--text-secondary);">${guide.transport}</p>
          </div>
        </div>
        
        <div class="card">
          <h3 class="card-title">⚠️ Social Etiquette & Key Taboos</h3>
          <ul style="padding-left: 20px; line-height: 1.6; color: var(--text-secondary); font-size: 0.95rem;">
            ${etiquetteItems}
          </ul>
        </div>

        <div class="card">
          <h3 class="card-title">🚨 Student Survival Toolkit</h3>
          <ul style="padding-left: 20px; line-height: 1.6; color: var(--text-secondary); font-size: 0.95rem;">
            ${survivalItems}
          </ul>
        </div>
      `;
    } else {
      // Dynamic fallback for custom universities
      contentDiv.innerHTML = `
        <div class="card" style="text-align:center; padding: 40px 20px;">
          <h3 class="text-cyan mb-4">No Pre-Baked Guide Found for ${activeUni.country}</h3>
          <p class="text-secondary mb-4">You can use Google search links above to check for custom country details. Alternatively, if you have a Gemini API key connected, click the button below to generate an AI-customized guide.</p>
          <button class="btn btn-primary" id="generate-ai-guide-btn">🪄 Generate AI Cultural Guide</button>
        </div>
      `;

      const genBtn = document.getElementById("generate-ai-guide-btn");
      if (genBtn) {
        genBtn.addEventListener("click", () => this.handleGenerateAIGuide(activeUni));
      }
    }
  },

  async handleGenerateAIGuide(uni) {
    const provider = localStorage.getItem("ai_provider") || "gemini";
    const geminiKey = localStorage.getItem("gemini_api_key");
    const openaiKey = localStorage.getItem("openai_api_key");
    const openaiModel = localStorage.getItem("openai_model") || "gpt-4o-mini";
    const contentDiv = document.getElementById("cultural-guide-content");
    
    if (provider === "openai" && !openaiKey) {
      alert("Please connect an OpenAI API Key in the settings panel (gear icon) to use the AI Guide Generator!");
      return;
    } else if (provider === "gemini" && !geminiKey) {
      alert("Please connect a Gemini API Key in the settings panel (gear icon) to use the AI Guide Generator!");
      return;
    }

    contentDiv.innerHTML = `
      <div class="card" style="text-align:center; padding: 40px 20px;">
        <span class="scanner-spinner mb-4" style="margin: 0 auto; width: 40px; height: 40px;"></span>
        <p class="text-secondary">Generating AI Cultural & Ethics Guide for ${uni.name} in ${uni.country}...</p>
      </div>
    `;

    try {
      const prompt = `
        Generate a detailed Cultural, Social Etiquette, and Academic Classroom Ethics Guide for an international student exchange program:
        Host University: ${uni.name}
        Country: ${uni.country}
        Location: ${uni.location}
        
        Provide the following sections formatted in clean, professional markdown layout:
        1. Greetings & Everyday Communication Styles
        2. Essential Social Taboos (At least 3 items)
        3. Transport Hacks and Navigating the Campus Region
        4. Student Survival Tips (e.g. emergencies, local bank, health, cost saving grocery tips)
        
        Be precise, clear, and highly supportive. Do not include external wrapper templates or markdown code blocks (e.g. \`\`\`markdown).
      `;

      let aiText = "";

      if (provider === "openai") {
        const response = await fetch("https://api.openai.com/v1/chat/completions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${openaiKey}`
          },
          body: JSON.stringify({
            model: openaiModel,
            messages: [
              { role: "system", content: "You output detailed, supportive student travel and cultural guides in clear markdown." },
              { role: "user", content: prompt }
            ]
          })
        });

        if (!response.ok) {
          const errData = await response.json().catch(() => ({}));
          throw new Error(errData.error?.message || `OpenAI API error status ${response.status}`);
        }
        const resData = await response.json();
        aiText = resData.choices[0].message.content;
      } else {
        const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${geminiKey}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }]
          })
        });

        if (!response.ok) throw new Error("Gemini API guide generation failed");
        const resData = await response.json();
        aiText = resData.candidates[0].content.parts[0].text;
      }
      
      contentDiv.innerHTML = `
        <div class="card">
          <div style="font-size: 0.95rem; line-height: 1.6; color: var(--text-secondary);">
            ${this.formatMarkdown(aiText)}
          </div>
        </div>
      `;

    } catch (err) {
      alert("Failed to generate AI Guide: " + err.message);
      this.renderCulturalTab(); // Reload fallback
    }
  }
};

// Export globally
if (typeof window !== "undefined") {
  window.App = App;
}
