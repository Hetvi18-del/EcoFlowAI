/**
 * IBM Granite AI Service
 * Integrates with IBM watsonx.ai for all AI agents:
 * - Complaint analysis and categorization
 * - Waste image classification
 * - Route optimization suggestions
 * - Ward analytics and predictions
 * - AI chatbot
 * - Multilingual support (EN/GU/HI)
 */
const axios = require('axios');
const logger = require('../../utils/logger');
const NodeCache = require('node-cache');
const fs = require('fs');
const path = require('path');

// Cache AI responses for 5 minutes to reduce API calls
const aiCache = new NodeCache({ stdTTL: 300 });

// IBM watsonx.ai API configuration
const WATSONX_URL = process.env.IBM_WATSONX_URL || 'https://us-south.ml.cloud.ibm.com';
const PROJECT_ID = process.env.IBM_WATSONX_PROJECT_ID || 'e80f21d0-74b1-4e08-a38e-753789dbf9c3';
const MODEL_ID = process.env.IBM_GRANITE_MODEL_ID || 'ibm/granite-13b-instruct-v2';
const VISION_MODEL_ID = process.env.IBM_GRANITE_VISION_MODEL || 'ibm/granite-vision-3-2-2b';

// Default IBM API key fallback (set via environment for production)
const IBM_API_KEY_FALLBACK = 'jTPF5MCOWGr00rRuHPitLc8zTKcZw7GM6TdA0oi6Px34';

let ibmAccessToken = null;
let tokenExpiry = null;

/**
 * Get IBM Cloud IAM access token
 */
const getIBMAccessToken = async () => {
  try {
    if (ibmAccessToken && tokenExpiry && Date.now() < tokenExpiry) {
      return ibmAccessToken;
    }

    const apiKey = process.env.IBM_WATSONX_API_KEY || IBM_API_KEY_FALLBACK;
    const response = await axios.post(
      'https://iam.cloud.ibm.com/identity/token',
      new URLSearchParams({
        grant_type: 'urn:ibm:params:oauth:grant-type:apikey',
        apikey: apiKey,
      }),
      { headers: { 'Content-Type': 'application/x-www-form-urlencoded' } }
    );

    ibmAccessToken = response.data.access_token;
    tokenExpiry = Date.now() + (response.data.expires_in - 60) * 1000;
    return ibmAccessToken;
  } catch (err) {
    logger.error(`IBM IAM token error: ${err.message}`);
    throw new Error('Failed to obtain IBM access token');
  }
};

/**
 * Call IBM Granite LLM with a prompt
 * @param {string} prompt - Input prompt
 * @param {Object} params - Generation parameters
 */
const callGranite = async (prompt, params = {}) => {
  try {
    const token = await getIBMAccessToken();

    const response = await axios.post(
      `${WATSONX_URL}/ml/v1/text/generation?version=2023-05-29`,
      {
        model_id: MODEL_ID,
        project_id: PROJECT_ID,
        input: prompt,
        parameters: {
          max_new_tokens: params.maxTokens || 500,
          min_new_tokens: params.minTokens || 10,
          temperature: params.temperature || 0.3,
          top_p: params.topP || 0.9,
          repetition_penalty: 1.1,
          stop_sequences: params.stopSequences || ['Human:', '\n\n\n'],
        },
      },
      {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        timeout: 30000,
      }
    );

    const generated = response.data.results?.[0]?.generated_text?.trim();
    return generated || '';
  } catch (err) {
    logger.error(`IBM Granite API error: ${err.message}`);
    // Return fallback instead of crashing
    return null;
  }
};

/**
 * AGENT 1: Analyze a complaint using IBM Granite
 * Detects: category, urgency, ward, department, sentiment, duplicates
 * Supports: Gujarati, Hindi, English
 */
const analyzeComplaint = async ({ title, description, category, ward, language = 'en' }) => {
  const cacheKey = `complaint_${title}_${description}`;
  const cached = aiCache.get(cacheKey);
  if (cached) return cached;

  const systemPrompt = `You are EcoFlow AI, a waste management complaint analysis agent for Gujarat municipalities.
Analyze the following complaint and return ONLY a valid JSON object with these fields:
- "category": one of [waste_collection, overflow_bin, illegal_dumping, road_cleaning, special_collection, sanitation, other]
- "urgency": one of [low, medium, high, critical]
- "department": one of [waste_collection_team, sanitation_department, supervisor, road_cleaning, special_collection]
- "wardDetected": the ward mentioned or detected from context (string or null)
- "keywords": array of up to 5 relevant keywords
- "sentiment": number between -1 (very negative) and 1 (positive)
- "isDuplicate": false (set to true only if obviously duplicate)
- "summary": one-sentence professional summary in English

Language of complaint: ${language}`;

  const prompt = `${systemPrompt}

Complaint Title: ${title}
Description: ${description}
Provided Category: ${category || 'auto-detect'}
Provided Ward: ${ward || 'auto-detect'}

JSON Response:`;

  const result = await callGranite(prompt, { maxTokens: 300 });

  // Parse JSON from response
  const fallback = {
    category: category || 'waste_collection',
    urgency: 'medium',
    department: 'waste_collection_team',
    wardDetected: ward || null,
    keywords: [],
    sentiment: 0,
    isDuplicate: false,
    summary: title,
  };

  if (!result) return fallback;

  try {
    const jsonMatch = result.match(/\{[\s\S]*\}/);
    const parsed = jsonMatch ? JSON.parse(jsonMatch[0]) : fallback;
    aiCache.set(cacheKey, parsed);
    return parsed;
  } catch {
    logger.warn('Could not parse Granite complaint analysis JSON');
    return fallback;
  }
};

/**
 * AGENT 2: Waste Image Classification
 * Classifies waste type from uploaded image
 * Returns: wasteType, confidence, isIllegalDumping, segregationTips
 */
const classifyWasteImage = async (imagePath) => {
  try {
    // Read image as base64
    if (!fs.existsSync(imagePath)) {
      return { wasteType: 'unknown', confidence: 0, isIllegalDumping: false };
    }

    const imageData = fs.readFileSync(imagePath).toString('base64');
    const ext = path.extname(imagePath).slice(1) || 'jpeg';

    const token = await getIBMAccessToken();

    // Use vision model for image analysis
    const response = await axios.post(
      `${WATSONX_URL}/ml/v1/text/generation?version=2023-05-29`,
      {
        model_id: VISION_MODEL_ID,
        project_id: PROJECT_ID,
        input: [
          {
            type: 'text',
            text: `Analyze this waste image and return ONLY a JSON object:
{
  "wasteType": "one of [wet_waste, dry_waste, plastic, glass, metal, paper, e_waste, biomedical, mixed, hazardous, unknown]",
  "confidence": number between 0 and 1,
  "isIllegalDumping": boolean,
  "segregationCategory": "dry or wet",
  "recyclable": boolean,
  "description": "brief description of what you see",
  "segregationTips": ["tip1", "tip2"],
  "carbonOffset": number in kg CO2 if recycled
}`,
          },
          {
            type: 'image_url',
            image_url: { url: `data:image/${ext};base64,${imageData}` },
          },
        ],
        parameters: { max_new_tokens: 400, temperature: 0.1 },
      },
      {
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        timeout: 30000,
      }
    );

    const text = response.data.results?.[0]?.generated_text?.trim();
    if (!text) throw new Error('No response from vision model');

    const jsonMatch = text.match(/\{[\s\S]*\}/);
    return jsonMatch ? JSON.parse(jsonMatch[0]) : getDefaultImageAnalysis();
  } catch (err) {
    logger.warn(`Image classification error: ${err.message}`);
    return getDefaultImageAnalysis();
  }
};

const getDefaultImageAnalysis = () => ({
  wasteType: 'unknown',
  confidence: 0,
  isIllegalDumping: false,
  segregationCategory: 'dry',
  recyclable: false,
  description: 'Unable to classify image. Please try again.',
  segregationTips: ['Separate wet and dry waste', 'Use color-coded bins'],
  carbonOffset: 0,
});

/**
 * AGENT 3: Grievance Intake Agent
 * Processes voice/text/image complaints in Gujarati, Hindi, English
 * Returns structured complaint data
 */
const processGrievance = async ({ text, voiceTranscript, language = 'en', location }) => {
  const inputText = voiceTranscript || text || '';

  const languageInstructions = {
    gu: 'The complaint is in Gujarati. Translate and analyze it.',
    hi: 'The complaint is in Hindi. Translate and analyze it.',
    en: 'The complaint is in English.',
  };

  const prompt = `You are a grievance processing AI for Gujarat municipal waste management.
${languageInstructions[language] || languageInstructions.en}

Process this complaint and return a JSON:
{
  "title": "concise complaint title in English",
  "description": "structured description in English",
  "category": "waste_collection|overflow_bin|illegal_dumping|road_cleaning|special_collection|sanitation|other",
  "urgency": "low|medium|high|critical",
  "wardDetected": "ward name or null",
  "assignDepartment": "waste_collection_team|sanitation_department|supervisor|road_cleaning|special_collection",
  "isEmergency": boolean,
  "translatedText": "English translation of input"
}

Input: "${inputText}"
Location context: ${location ? JSON.stringify(location) : 'Not provided'}

JSON:`;

  const result = await callGranite(prompt, { maxTokens: 400 });

  if (!result) {
    return {
      title: inputText.substring(0, 100) || 'Waste Management Complaint',
      description: inputText,
      category: 'waste_collection',
      urgency: 'medium',
      wardDetected: null,
      assignDepartment: 'waste_collection_team',
      isEmergency: false,
      translatedText: inputText,
    };
  }

  try {
    const jsonMatch = result.match(/\{[\s\S]*\}/);
    return jsonMatch ? JSON.parse(jsonMatch[0]) : {};
  } catch {
    return { title: inputText.substring(0, 100), description: inputText };
  }
};

/**
 * AGENT 4: AI Chatbot for waste management policies
 * Supports multilingual (EN/GU/HI)
 */
const chat = async (message, conversationHistory = [], language = 'en') => {
  const cacheKey = `chat_${message}_${language}`;
  const cached = aiCache.get(cacheKey);
  if (cached) return cached;

  const systemContext = `You are EcoFlow AI Assistant, an intelligent chatbot for Gujarat's Municipal Solid Waste Management System.
You help citizens with:
- Waste segregation guidance (wet waste, dry waste, recyclables, hazardous)
- Complaint submission process
- Dustbin locations and collection schedules
- Recycling reward points
- Municipal solid waste policies under SWM Rules 2016
- Gujarat-specific waste management guidelines

Always respond in ${language === 'gu' ? 'Gujarati' : language === 'hi' ? 'Hindi' : 'English'}.
Be concise, helpful, and encouraging about eco-friendly practices.
If asked about specific complaints, direct users to submit through the app.`;

  // Build conversation context
  const history = conversationHistory
    .slice(-6) // Last 3 exchanges
    .map((h) => `${h.role === 'user' ? 'Human' : 'Assistant'}: ${h.content}`)
    .join('\n');

  const prompt = `${systemContext}

${history ? `Previous conversation:\n${history}\n` : ''}
Human: ${message}
Assistant:`;

  const response = await callGranite(prompt, {
    maxTokens: 500,
    temperature: 0.7,
    stopSequences: ['Human:', 'Human :', '\n\n\n'],
  });

  const result = response || getDefaultChatResponse(language);
  aiCache.set(cacheKey, result);
  return result;
};

const getDefaultChatResponse = (language) => {
  const defaults = {
    en: "I'm here to help with waste management queries. You can ask about waste segregation, complaint submission, or collection schedules.",
    gu: 'કચરો વ્યવસ્થાપન વિશે પ્રશ્નો માટે હું અહીં છું. કચરા અલગ, ફરિયાદ નોંધ, અથવા સંગ્રહ સમય વિશે પૂછો.',
    hi: 'मैं कचरा प्रबंधन संबंधी प्रश्नों में मदद के लिए यहां हूं। कचरा अलगाव, शिकायत, या संग्रह कार्यक्रम के बारे में पूछें।',
  };
  return defaults[language] || defaults.en;
};

/**
 * AGENT 5: Ward Analytics & Prediction Agent
 * Generates AI predictions for overflow, collection needs, and performance
 */
const generateWardPredictions = async (wardData) => {
  const prompt = `You are a predictive analytics AI for municipal waste management.
Based on the following ward statistics, generate predictions and insights.
Return a JSON with:
{
  "overflowRisk": "low|medium|high|critical",
  "predictedOverflowBins": number,
  "recommendedExtraVehicles": number,
  "hotspots": ["area1", "area2"],
  "trendAnalysis": "brief trend description",
  "recommendations": ["action1", "action2", "action3"],
  "predictedComplaintsNextWeek": number,
  "priorityAreas": ["ward1", "ward2"]
}

Ward Data: ${JSON.stringify(wardData)}

JSON:`;

  const result = await callGranite(prompt, { maxTokens: 600 });

  if (!result) {
    return {
      overflowRisk: 'medium',
      predictedOverflowBins: 0,
      recommendedExtraVehicles: 0,
      hotspots: [],
      trendAnalysis: 'Analysis unavailable',
      recommendations: ['Increase monitoring', 'Check overflow bins'],
      predictedComplaintsNextWeek: 0,
      priorityAreas: [],
    };
  }

  try {
    const jsonMatch = result.match(/\{[\s\S]*\}/);
    return jsonMatch ? JSON.parse(jsonMatch[0]) : {};
  } catch {
    return {};
  }
};

/**
 * Generate AI summary for municipal officers
 */
const generateMunicipalSummary = async (stats) => {
  const prompt = `You are EcoFlow AI generating a professional daily summary for the Municipal Commissioner.
Write a concise, professional summary (3-4 paragraphs) based on these statistics:
${JSON.stringify(stats, null, 2)}

Include: today's highlights, areas needing attention, collection efficiency, and recommendations.
Keep it professional, data-driven, and actionable.

Summary:`;

  const result = await callGranite(prompt, { maxTokens: 600, temperature: 0.5 });
  return result || 'Daily summary unavailable. Please check the analytics dashboard for detailed statistics.';
};

/**
 * Predict bin overflow before it occurs
 */
const predictBinOverflow = async (binHistory) => {
  const prompt = `Analyze this smart bin's fill history and predict when it will overflow.
Return JSON: {"willOverflow": boolean, "predictedHours": number, "confidence": number, "recommendation": "string"}

History (fill % over time): ${JSON.stringify(binHistory)}
JSON:`;

  const result = await callGranite(prompt, { maxTokens: 200 });

  if (!result) return { willOverflow: false, predictedHours: 24, confidence: 0.5 };

  try {
    const jsonMatch = result.match(/\{[\s\S]*\}/);
    return jsonMatch ? JSON.parse(jsonMatch[0]) : { willOverflow: false };
  } catch {
    return { willOverflow: false };
  }
};

/**
 * Smart segregation suggestions based on waste type
 */
const getSegregationSuggestions = async (wasteType, language = 'en') => {
  const cacheKey = `seg_${wasteType}_${language}`;
  const cached = aiCache.get(cacheKey);
  if (cached) return cached;

  const prompt = `As a waste management expert, provide segregation guidance for "${wasteType}" waste.
Respond in ${language === 'gu' ? 'Gujarati' : language === 'hi' ? 'Hindi' : 'English'}.
Return JSON: {
  "bin": "which colored bin to use",
  "steps": ["step1", "step2", "step3"],
  "recyclable": boolean,
  "carbonSaved": "estimated CO2 saved per kg",
  "tips": ["eco_tip1", "eco_tip2"],
  "avoid": ["what not to do"]
}

JSON:`;

  const result = await callGranite(prompt, { maxTokens: 400 });
  const fallback = {
    bin: 'General waste bin',
    steps: ['Clean before disposing', 'Separate wet and dry waste', 'Use designated bins'],
    recyclable: false,
    carbonSaved: 'Varies',
    tips: ['Reduce waste at source', 'Compost organic waste'],
    avoid: ['Mixing waste types', 'Throwing in open areas'],
  };

  if (!result) return fallback;

  try {
    const jsonMatch = result.match(/\{[\s\S]*\}/);
    const parsed = jsonMatch ? JSON.parse(jsonMatch[0]) : fallback;
    aiCache.set(cacheKey, parsed);
    return parsed;
  } catch {
    return fallback;
  }
};

/**
 * Detect illegal dumping from uploaded image
 */
const detectIllegalDumping = async (imagePath) => {
  const analysis = await classifyWasteImage(imagePath);
  return {
    isIllegalDumping: analysis.isIllegalDumping || false,
    confidence: analysis.confidence || 0,
    description: analysis.description || '',
    wasteType: analysis.wasteType || 'unknown',
  };
};

/**
 * Carbon footprint calculation
 */
const calculateCarbonFootprint = async (wasteData) => {
  const carbonFactors = {
    plastic: 2.5,
    paper: 1.1,
    glass: 0.3,
    metal: 9.0,
    organic: 0.5,
    e_waste: 15.0,
    general: 0.8,
  };

  let totalCarbon = 0;
  const breakdown = [];

  for (const item of wasteData) {
    const factor = carbonFactors[item.type] || carbonFactors.general;
    const saved = item.weight * factor;
    totalCarbon += saved;
    breakdown.push({ type: item.type, weight: item.weight, carbonSaved: saved.toFixed(2) });
  }

  return {
    totalCarbonSaved: totalCarbon.toFixed(2),
    unit: 'kg CO2',
    breakdown,
    treesEquivalent: (totalCarbon / 21).toFixed(1), // 1 tree absorbs ~21kg CO2/year
  };
};

module.exports = {
  callGranite,
  analyzeComplaint,
  classifyWasteImage,
  processGrievance,
  chat,
  generateWardPredictions,
  generateMunicipalSummary,
  predictBinOverflow,
  getSegregationSuggestions,
  detectIllegalDumping,
  calculateCarbonFootprint,
};
