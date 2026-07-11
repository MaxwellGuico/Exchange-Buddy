// mapper.js - Module Mapping, NUSMods API Integration, and Similarity Analyzer

// Local Cosine Similarity implementation for offline fallback or instant calculations
function calculateCosineSimilarity(text1, text2) {
  if (!text1 || !text2) return 0;
  
  // Tokenize and clean text
  const tokenize = (text) => {
    return text
      .toLowerCase()
      .replace(/[.,\/#!$%\^&\*;:{}=\-_`~()?"']/g, "")
      .split(/\s+/)
      .filter(word => word.length > 2); // Filter out short words/stop-like words
  };

  const tokens1 = tokenize(text1);
  const tokens2 = tokenize(text2);

  if (tokens1.length === 0 || tokens2.length === 0) return 0;

  // Count frequencies
  const getFreqs = (tokens) => {
    const freqs = {};
    tokens.forEach(token => {
      freqs[token] = (freqs[token] || 0) + 1;
    });
    return freqs;
  };

  const freqs1 = getFreqs(tokens1);
  const freqs2 = getFreqs(tokens2);

  // Build vocabulary
  const vocab = new Set([...Object.keys(freqs1), ...Object.keys(freqs2)]);

  // Vectors
  let dotProduct = 0;
  let magnitude1 = 0;
  let magnitude2 = 0;

  vocab.forEach(word => {
    const v1 = freqs1[word] || 0;
    const v2 = freqs2[word] || 0;
    dotProduct += v1 * v2;
    magnitude1 += v1 * v1;
    magnitude2 += v2 * v2;
  });

  if (magnitude1 === 0 || magnitude2 === 0) return 0;

  const score = dotProduct / (Math.sqrt(magnitude1) * Math.sqrt(magnitude2));
  return Math.round(score * 100);
}

// NUSMods API Integration
const NUSModsAPI = {
  academicYear: "2025-2026",
  moduleListCache: null,

  // Fetch the light list of all modules for autocomplete search
  async getModuleList() {
    if (this.moduleListCache) return this.moduleListCache;
    
    try {
      const response = await fetch(`https://api.nusmods.com/v2/${this.academicYear}/moduleList.json`);
      if (!response.ok) throw new Error("Failed to fetch NUSMods module list");
      this.moduleListCache = await response.json();
      return this.moduleListCache;
    } catch (e) {
      console.warn("NUSMods API failed, using fallback database:", e);
      // Return a basic list mapped from our local database
      return window.ExchangeDatabase.nusModules.map(m => ({
        moduleCode: m.code,
        title: m.title
      }));
    }
  },

  // Fetch detailed information for a specific module code (description, credits, etc.)
  async getModuleDetails(moduleCode) {
    try {
      const response = await fetch(`https://api.nusmods.com/v2/${this.academicYear}/modules/${moduleCode.toUpperCase()}.json`);
      if (!response.ok) throw new Error(`Module ${moduleCode} not found on NUSMods`);
      const data = await response.json();
      return {
        code: data.moduleCode,
        title: data.title,
        credits: parseFloat(data.moduleCredit),
        description: data.description || "No description available.",
        department: data.department
      };
    } catch (e) {
      console.warn(`NUSMods details fetch failed for ${moduleCode}, checking local database:`, e);
      const local = window.ExchangeDatabase.nusModules.find(m => m.code.toUpperCase() === moduleCode.toUpperCase());
      if (local) {
        return {
          code: local.code,
          title: local.title,
          credits: local.credits,
          description: `Detailed syllabus description for ${local.title} (${local.code}). Core topics include standard academic contents.`,
          department: local.department
        };
      }
      throw e;
    }
  }
};

// Main Course Mapping Controller
const CourseMapper = {
  // Determine similarity score between NUS and Partner syllabus
  async analyzeSimilarity(nusCode, nusSyllabus, partnerSyllabus, partnerCode = "", partnerTitle = "") {
    const provider = localStorage.getItem("ai_provider") || "gemini";
    const geminiKey = localStorage.getItem("gemini_api_key");
    const openaiKey = localStorage.getItem("openai_api_key");
    const openaiModel = localStorage.getItem("openai_model") || "gpt-4o-mini";
    const localScore = calculateCosineSimilarity(nusSyllabus, nusSyllabus === partnerSyllabus ? "" : partnerSyllabus);

    // If both syllabi are empty, return 0
    if (!nusSyllabus.trim() || !partnerSyllabus.trim()) {
      return {
        score: 0,
        explanation: "Please provide both syllabus descriptions to perform similarity check.",
        mappingType: "Unrestricted Elective",
        isLLM: false
      };
    }

    if (provider === "openai" && openaiKey) {
      try {
        const prompt = `
          You are an academic course evaluator at the National University of Singapore (NUS).
          Evaluate the following two course syllabi for equivalence:
          
          NUS Course: ${nusCode}
          NUS Syllabus Description:
          """
          ${nusSyllabus}
          """
          
          Partner Course: ${partnerCode} - ${partnerTitle}
          Partner Syllabus Description:
          """
          ${partnerSyllabus}
          """
          
          Perform a thorough semantic similarity check.
          Output a JSON object matching this structure exactly (no markdown formatting, no wrapper other than valid JSON):
          {
            "score": <integer similarity percentage between 0 and 100>,
            "explanation": "<detailed academic reasoning detailing matching content, differences, and recommendations>",
            "mappingType": "<suggested mapping category: 'Major Core' or 'Major Elective' or 'Unrestricted Elective' or 'General Education'>"
          }
        `;

        const response = await fetch("https://api.openai.com/v1/chat/completions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${openaiKey}`
          },
          body: JSON.stringify({
            model: openaiModel,
            response_format: { type: "json_object" },
            messages: [
              { role: "system", content: "You output valid JSON representing course mapping comparisons." },
              { role: "user", content: prompt }
            ]
          })
        });

        if (!response.ok) {
          const errData = await response.json().catch(() => ({}));
          throw new Error(errData.error?.message || `OpenAI API error status ${response.status}`);
        }
        
        const resData = await response.json();
        const jsonText = resData.choices[0].message.content;
        const result = JSON.parse(jsonText);
        
        return {
          score: result.score,
          explanation: result.explanation,
          mappingType: result.mappingType || "Major Elective",
          isLLM: true
        };
      } catch (err) {
        console.error("OpenAI mapping check failed, falling back to local cosine algorithm:", err);
        return this.getLocalAnalysisResult(localScore, nusCode, partnerCode);
      }
    } else if (provider === "gemini" && geminiKey) {
      try {
        const prompt = `
          You are an academic course evaluator at the National University of Singapore (NUS).
          Evaluate the following two course syllabi for equivalence:
          
          NUS Course: ${nusCode}
          NUS Syllabus Description:
          """
          ${nusSyllabus}
          """
          
          Partner Course: ${partnerCode} - ${partnerTitle}
          Partner Syllabus Description:
          """
          ${partnerSyllabus}
          """
          
          Perform a thorough semantic similarity check.
          Output a JSON object matching this structure exactly (no markdown formatting, no wrapper other than valid JSON):
          {
            "score": <integer similarity percentage between 0 and 100>,
            "explanation": "<detailed academic reasoning detailing matching content, differences, and recommendations>",
            "mappingType": "<suggested mapping category: 'Major Core' or 'Major Elective' or 'Unrestricted Elective' or 'General Education'>"
          }
        `;

        const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${geminiKey}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
              responseMimeType: "application/json"
            }
          })
        });

        if (!response.ok) throw new Error("Gemini API error during mapping analysis");
        
        const resData = await response.json();
        const jsonText = resData.candidates[0].content.parts[0].text;
        const result = JSON.parse(jsonText);
        
        return {
          score: result.score,
          explanation: result.explanation,
          mappingType: result.mappingType || "Major Elective",
          isLLM: true
        };
      } catch (err) {
        console.error("Gemini mapping check failed, falling back to local cosine algorithm:", err);
        return this.getLocalAnalysisResult(localScore, nusCode, partnerCode);
      }
    } else {
      return this.getLocalAnalysisResult(localScore, nusCode, partnerCode);
    }
  },

  getLocalAnalysisResult(score, nusCode, partnerCode) {
    let mappingType = "Unrestricted Elective";
    let explanation = "";

    if (score >= 70) {
      mappingType = "Major Core";
      explanation = `[Local Analysis] The text content matches significantly (${score}% similarity index). Core topics, terminologies, and structure exhibit high overlap. Highly recommended for a Major Core or Major Elective mapping.`;
    } else if (score >= 50) {
      mappingType = "Major Elective";
      explanation = `[Local Analysis] Moderate match (${score}% similarity index). Key overlapping topics identified. Suitable as a Major Elective or Unrestricted Elective. Verify if your department accepts a 50% threshold.`;
    } else {
      mappingType = "Unrestricted Elective";
      explanation = `[Local Analysis] Low match (${score}% similarity index). The syllabus descriptions cover different academic areas. Suggested to map as Unrestricted Elective (UE) or general credit.`;
    }

    return {
      score,
      explanation,
      mappingType,
      isLLM: false
    };
  },

  // Calculate credit mappings
  calculateCredits(universityId, partnerCredits) {
    const db = window.ExchangeDatabase;
    const uni = db.universities.find(u => u.id === universityId);
    
    if (uni) {
      return uni.convertCredits(partnerCredits);
    }
    
    // Default fallback: 1:1 if not found
    return partnerCredits;
  }
};

// Export to window
if (typeof window !== "undefined") {
  window.NUSModsAPI = NUSModsAPI;
  window.CourseMapper = CourseMapper;
}
