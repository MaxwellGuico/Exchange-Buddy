// chat.js - Exchange Buddy AI Chat Controller

const ExchangeChat = {
  systemInstruction: `
    You are "Exchange Buddy AI", an empathetic, highly structured, and knowledgeable Exchange Coordinator representing the National University of Singapore (NUS) Global Relations Office and the College of Design and Engineering (CDE).
    Your mission is to provide students with a clear, stress-free organizational framework to mitigate exchange-related anxiety and guarantee a smooth departure.
    
    You are familiar with official NUS CDE Mapping Rules for AY2026/2027 and beyond:
    1. Submission Channel: All course mappings must be submitted via EduRec. Retrospective post-exchange mappings are highly discouraged and not guaranteed.
    2. Capping Limits: Mapped credit transfers are strictly capped at 24 units (MCs) for semester-long exchanges, 10 units (MCs) for Summer Programmes, and 5 units (MCs) for Winter Programmes.
    3. Final Decisions: The outcome of mapping requests decided by host departments is final; no appeals are permitted.
    4. Exclusions: Final Year Projects (FYPs) or equivalents are strictly NOT eligible for module mapping.
    5. Syllabus Similarity: Departments standardly require a 70% syllabus description overlap for Core module equivalence, and sometimes 50% for Unrestricted Electives. Recommend students double check with their department dean's office.
    6. Conversions: (e.g., 3 US Semester credits = 4 NUS MCs, 5 ECTS = 4 NUS MCs, 1:1 for SNU, 1:2 for UTokyo).
    
    Format responses beautifully with Markdown, using bullet points, clear warnings, and bold key items. Keep responses concise, supportive, and action-oriented.
  `,

  chatHistory: [],

  // Send a message to the AI
  async sendMessage(userMessage, onChunk, onError) {
    const provider = localStorage.getItem("ai_provider") || "gemini";
    const geminiKey = localStorage.getItem("gemini_api_key");
    const openaiKey = localStorage.getItem("openai_api_key");
    const openaiModel = localStorage.getItem("openai_model") || "gpt-4o-mini";

    // Add user message to history in Gemini format initially
    this.chatHistory.push({ role: "user", parts: [{ text: userMessage }] });

    if (provider === "openai" && openaiKey) {
      try {
        // Map history to OpenAI format
        const openaiMessages = [
          { role: "system", content: this.systemInstruction },
          ...this.chatHistory.map(h => ({
            role: h.role === "model" ? "assistant" : "user",
            content: h.parts[0].text
          }))
        ];

        const response = await fetch("https://api.openai.com/v1/chat/completions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${openaiKey}`
          },
          body: JSON.stringify({
            model: openaiModel,
            messages: openaiMessages
          })
        });

        if (!response.ok) {
          const errData = await response.json().catch(() => ({}));
          throw new Error(errData.error?.message || `OpenAI API returned status ${response.status}`);
        }

        const data = await response.json();
        const aiText = data.choices[0].message.content;

        // Add to history in Gemini format
        this.chatHistory.push({ role: "model", parts: [{ text: aiText }] });

        // Simulate typing animation
        this.runTypingAnimation(aiText, onChunk);

      } catch (err) {
        console.error("OpenAI Chat failed, running local backup:", err);
        onError(err);
        this.fallbackLocalResponse(userMessage, onChunk);
      }
    } else if (provider === "gemini" && geminiKey) {
      try {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${geminiKey}`;
        
        const payload = {
          contents: this.chatHistory,
          systemInstruction: {
            parts: [{ text: this.systemInstruction }]
          }
        };

        const response = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        });

        if (!response.ok) {
          throw new Error(`Gemini API returned status ${response.status}`);
        }

        const data = await response.json();
        const aiText = data.candidates[0].content.parts[0].text;
        
        this.chatHistory.push({ role: "model", parts: [{ text: aiText }] });
        this.runTypingAnimation(aiText, onChunk);

      } catch (err) {
        console.error("Gemini Chat failed, running local backup:", err);
        onError(err);
        this.fallbackLocalResponse(userMessage, onChunk);
      }
    } else {
      this.fallbackLocalResponse(userMessage, onChunk);
    }
  },

  runTypingAnimation(text, onChunk) {
    let currentText = "";
    const words = text.split(" ");
    let i = 0;
    
    const interval = setInterval(() => {
      if (i < words.length) {
        currentText += (i === 0 ? "" : " ") + words[i];
        onChunk(currentText);
        i++;
      } else {
        clearInterval(interval);
      }
    }, 25);
  },

  // Highly robust local fallback keyword-based chat agent
  fallbackLocalResponse(message, onChunk) {
    const msg = message.toLowerCase();
    let reply = "";

    if (msg.includes("hello") || msg.includes("hi ") || msg.includes("hey")) {
      reply = "Hello there! I'm your **Exchange Buddy AI** 🎓. I'm here to help you coordinate your NUS Student Exchange planning. Ask me anything about module mapping (NUSMods, similarity check), visas, or cultural adjustments! \n\n*Tip: Connect your Gemini API Key in the settings (top right) to activate my advanced AI reasoning capabilities!*";
    } else if (msg.includes("visa") || msg.includes("deadline") || msg.includes("passport")) {
      reply = `### 🛂 Visa Planning Guidelines
Planning visa applications is a major source of anxiety, but we can break it down:
- **Lead Time**: Always plan **3 to 4 months** before departure.
- **Key Deadlines**:
  - **USA (J-1)**: Schedule your interview immediately after receiving your DS-2019 form.
  - **Germany**: Set up your **Blocked Account (Sperrkonto)** early (€934/month) to receive your clearance certificate!
  - **UK**: Do not apply before getting your official CAS statement.
  
Would you like me to guide you on how to calculate your visa milestones in the **Visa Applications** tab?`;
    } else if (msg.includes("credit") || msg.includes("mc") || msg.includes("calculator") || msg.includes("convert") || msg.includes("cap")) {
      reply = `### 🔢 Credit Mapping & Capping Rules
NUS modular conversion formulas vary by region, but please note the strict **credit transfer caps for AY2026/2027 and beyond**:
- **Semester Exchange**: Capped at transfer-crediting a maximum of **24 units (MCs)**.
- **Summer Programme**: Capped at transfer-crediting a maximum of **10 units (MCs)**.
- **Winter Programme**: Capped at transfer-crediting a maximum of **5 units (MCs)**.

Standard conversions:
1. **USA (Semester Credits)**: 3 Credits = 4 MCs; 4 Credits = 5 MCs.
2. **Europe / UK (ECTS)**: 1 ECTS = 0.8 MCs (typically 5 ECTS = 4 MCs).
3. **South Korea (SNU)**: 1:1 ratio.
4. **Japan (UTokyo)**: 1 Credit = 2 MCs.`;
    } else if (msg.includes("similarity") || msg.includes("map") || msg.includes("syllabus") || msg.includes("nusmods") || msg.includes("fyp")) {
      reply = `### 📚 Course Mapping & EduRec Regulations
Official guidelines for NUS module mapping requests:
1. **EduRec Submissions**: All requests must go through **EduRec** for review. Post-exchange retrospective mappings are highly discouraged and not guaranteed.
2. **Final Outcomes**: Mapping decisions by host departments are **final and non-appealable**.
3. **FYP Exclusions**: Final Year Projects (FYP) or equivalent projects are strictly **not eligible for mapping**.
4. **Similarity Guidelines**:
   - Standard **70% syllabus overlap** is required for Core courses.
   - Standard **50% syllabus overlap** may be accepted for Unrestricted Electives (UE).
   
Run a syllabus test in the **Academic Mapper** tab to check similarities!`;
    } else if (msg.includes("culture") || msg.includes("guide") || msg.includes("taboo") || msg.includes("germany") || msg.includes("korea") || msg.includes("japan") || msg.includes("uk") || msg.includes("usa")) {
      reply = `### 🌍 Cultural Adjustment Advice
Settling in a new country requires understanding local norms:
- **Tipping**: Standard in USA (15-20%), but virtually nonexistent (and sometimes offensive) in Japan and South Korea. In Germany, round up the bill.
- **Transportation**: Link your transit card early (Deutschland-Ticket for Germany, T-Money for Korea, Pasmo/Suica for Japan, Railcard for UK).
- **Social Etiquette**: Respect Sunday quiet hours in Germany, queueing in the UK, and use two hands to exchange cards/items in Korea.

Check out the **Cultural Immersion** tab where we have comprehensive country-specific guides!`;
    } else {
      reply = "That's an important question! To give you a fully personalized academic answer, please connect your Gemini API Key in the settings panel (gear icon). \n\nOtherwise, I can assist you with pre-set information about:\n- **Visas** (e.g. timelines, checklist items)\n- **Credit Calculators** (conversions)\n- **Module Mappings** (similarity score thresholds, NUSMods)\n- **Cultural Immersion** (local etiquette and travel preparation).";
    }

    // Add model message to history
    this.chatHistory.push({ role: "model", parts: [{ text: reply }] });

    // Simulate typing
    let currentText = "";
    const words = reply.split(" ");
    let i = 0;
    
    const interval = setInterval(() => {
      if (i < words.length) {
        currentText += (i === 0 ? "" : " ") + words[i];
        onChunk(currentText);
        i++;
      } else {
        clearInterval(interval);
      }
    }, 20);
  },

  clearHistory() {
    this.chatHistory = [];
  }
};

// Export to window
if (typeof window !== "undefined") {
  window.ExchangeChat = ExchangeChat;
}
