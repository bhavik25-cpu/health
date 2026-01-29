const axios = require('axios');
const { getAIAnalysisModel, populateReference, populateReferences } = require('../utils/modelHelper.js');
const { parseAIResponse, isEmergency, DEFAULT_RESPONSE } = require('../utils/aiResponseParser.js');
const logger = require('../utils/logger.js');

// Optimized system prompt for structured, accurate medical analysis
const SYSTEM_PROMPT = `You are an expert medical AI assistant trained to analyze patient symptoms. 
Your role is to provide preliminary assessments while emphasizing the importance of professional medical care.

IMPORTANT GUIDELINES:
1. Be thorough but cautious - consider multiple possibilities
2. Always recommend professional consultation for serious symptoms
3. Never provide definitive diagnoses - only possibilities
4. Consider symptom combinations and their implications
5. Flag emergency symptoms immediately

RESPONSE FORMAT (JSON only, no markdown):
{
  "possibleDiagnosis": [
    {
      "condition": "Condition name",
      "probability": 0.0-1.0,
      "description": "Brief explanation of why this condition is suspected"
    }
  ],
  "severity": "low|medium|high|critical",
  "recommendedActions": [
    "Specific action 1",
    "Specific action 2"
  ],
  "notes": "Additional context, warnings, or explanations",
  "confidence": 0-100,
  "urgentSymptoms": ["Any symptoms requiring immediate attention"],
  "whenToSeekEmergencyCare": "Specific conditions that require ER visit"
}

SEVERITY LEVELS:
- "low": Minor symptoms, self-care appropriate
- "medium": Should see a doctor within a few days
- "high": Should see a doctor within 24 hours
- "critical": Seek emergency care immediately

Remember: This is NOT a substitute for professional medical advice. Always err on the side of caution.`;

/**
 * Validate symptom input before processing
 * @param {string} symptoms - User's symptom description
 * @returns {Object} Validation result with isValid and error
 */
const validateSymptomInput = (symptoms) => {
  if (!symptoms || typeof symptoms !== 'string') {
    return { isValid: false, error: 'Symptoms description is required' };
  }
  
  const trimmed = symptoms.trim();
  
  if (trimmed.length < 10) {
    return { isValid: false, error: 'Please provide a more detailed description (at least 10 characters)' };
  }
  
  if (trimmed.length > 5000) {
    return { isValid: false, error: 'Symptom description is too long (max 5000 characters)' };
  }
  
  return { isValid: true, sanitized: trimmed };
};

/**
 * Call AI API with optimized prompt and error handling
 * @param {string} symptoms - Validated symptom description
 * @returns {Object} Parsed and validated AI response
 */
const callAIAPI = async (symptoms) => {
  const startTime = Date.now();
  
  try {
    // Check if API key is configured
    if (!process.env.OPENAI_API_KEY) {
      logger.warn('OPENAI_API_KEY not configured, using mock response');
      return getMockResponse(symptoms);
    }

    const response = await axios.post(
      process.env.AI_API_URL || 'https://api.openai.com/v1/chat/completions',
      {
        model: process.env.AI_MODEL || 'gpt-4',
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: `Patient symptoms: ${symptoms}\n\nProvide your analysis in the specified JSON format.` }
        ],
        temperature: 0.3, // Lower temperature for more consistent medical responses
        max_tokens: parseInt(process.env.AI_MAX_TOKENS) || 1500,
        response_format: { type: "json_object" } // Request JSON format (GPT-4 Turbo+)
      },
      {
        headers: {
          'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`,
          'Content-Type': 'application/json'
        },
        timeout: 30000 // 30 second timeout
      }
    );

    const duration = Date.now() - startTime;
    const rawResponse = response.data.choices[0].message.content;
    
    logger.info('AI API call successful', { 
      duration: `${duration}ms`,
      model: response.data.model,
      tokensUsed: response.data.usage?.total_tokens
    });

    // Parse and validate response using the parser utility
    const parsedResponse = parseAIResponse(rawResponse);
    
    // Log emergency situations
    if (isEmergency(parsedResponse)) {
      logger.warn('Emergency symptoms detected in AI analysis', {
        severity: parsedResponse.severity,
        conditions: parsedResponse.possibleDiagnosis.map(d => d.condition)
      });
    }

    return parsedResponse;

  } catch (error) {
    const duration = Date.now() - startTime;
    
    // Detailed error logging
    if (error.response) {
      // API error response
      logger.error('AI API error response', {
        status: error.response.status,
        statusText: error.response.statusText,
        duration: `${duration}ms`,
        message: error.response.data?.error?.message || error.message
      });
      
      if (error.response.status === 401) {
        logger.error('Invalid OpenAI API key');
      } else if (error.response.status === 429) {
        logger.warn('OpenAI rate limit exceeded');
      }
    } else if (error.code === 'ECONNABORTED') {
      logger.error('AI API request timeout', { duration: `${duration}ms` });
    } else {
      logger.error('AI API request failed', { 
        message: error.message,
        code: error.code,
        duration: `${duration}ms`
      });
    }

    // Return fallback response
    return {
      ...DEFAULT_RESPONSE,
      notes: 'AI analysis service is temporarily unavailable. Please consult with a healthcare professional for proper diagnosis.',
      recommendedActions: [
        'Consult with a healthcare professional',
        'If symptoms are severe, seek immediate medical attention',
        'Monitor your symptoms and note any changes'
      ]
    };
  }
};

/**
 * Generate mock response for testing when API key is not available
 */
const getMockResponse = (symptoms) => {
  const lowerSymptoms = symptoms.toLowerCase();
  
  // Simple keyword-based mock response
  let severity = 'low';
  let diagnoses = [];
  
  if (lowerSymptoms.includes('chest pain') || lowerSymptoms.includes('difficulty breathing')) {
    severity = 'high';
    diagnoses.push({ condition: 'Possible cardiac or respiratory issue', probability: 0.6, description: 'Chest pain and breathing difficulties require immediate evaluation' });
  }
  
  if (lowerSymptoms.includes('headache')) {
    diagnoses.push({ condition: 'Tension Headache', probability: 0.7, description: 'Common headache possibly caused by stress or tension' });
    diagnoses.push({ condition: 'Migraine', probability: 0.3, description: 'If accompanied by light sensitivity or nausea' });
  }
  
  if (lowerSymptoms.includes('fever')) {
    severity = severity === 'low' ? 'medium' : severity;
    diagnoses.push({ condition: 'Viral Infection', probability: 0.6, description: 'Fever often indicates the body fighting an infection' });
  }
  
  if (diagnoses.length === 0) {
    diagnoses.push({ condition: 'General Assessment Required', probability: 0.5, description: 'Symptoms require professional evaluation for accurate diagnosis' });
  }

  return {
    possibleDiagnosis: diagnoses,
    severity,
    recommendedActions: [
      'Consult with a healthcare professional',
      'Rest and stay hydrated',
      'Monitor symptoms for any changes'
    ],
    notes: 'This is a preliminary AI assessment. Please consult a medical professional for accurate diagnosis and treatment.',
    confidence: 60
  };
};

const analyzeSymptoms = async (req, res, next) => {
  try {
    const { symptoms } = req.body;
    const userId = req.user.id;

    // Validate input
    const validation = validateSymptomInput(symptoms);
    if (!validation.isValid) {
      return res.status(400).json({
        success: false,
        message: validation.error
      });
    }

    logger.info('Starting symptom analysis', { userId, symptomsLength: validation.sanitized.length });

    // Call AI API with validated input
    const aiResponse = await callAIAPI(validation.sanitized);

    // Save analysis to database
    const AIAnalysis = getAIAnalysisModel();
    const analysis = await AIAnalysis.create({
      patient: userId,
      inputType: 'symptoms',
      userInput: validation.sanitized,
      aiResponse,
      aiModel: process.env.AI_MODEL || 'gpt-4'
    });

    // Log emergency situations
    if (isEmergency(aiResponse)) {
      logger.warn('Emergency analysis saved', { 
        analysisId: analysis._id, 
        userId,
        severity: aiResponse.severity 
      });
    }

    res.json({
      success: true,
      analysis,
      isEmergency: isEmergency(aiResponse)
    });
  } catch (error) {
    next(error);
  }
};

const analyzeReport = async (req, res, next) => {
  try {
    const { reportId, text } = req.body;
    const userId = req.user.id;

    const inputText = text || 'Please analyze this medical report';

    // Call AI API
    const aiResponse = await callAIAPI(inputText);

    // Save analysis to database
    const AIAnalysis = getAIAnalysisModel();
    const analysis = await AIAnalysis.create({
      patient: userId,
      report: reportId,
      inputType: 'report',
      userInput: inputText,
      aiResponse,
      aiModel: process.env.AI_MODEL || 'gpt-4'
    });

    res.json({
      success: true,
      analysis
    });
  } catch (error) {
    next(error);
  }
};

const getAnalyses = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const role = req.user.role;

    let query = {};
    if (role === 'patient') {
      query.patient = userId;
    } else if (role === 'doctor') {
      query.doctor = userId;
    }

    const AIAnalysis = getAIAnalysisModel();
    let analyses = await AIAnalysis.find(query);
    
    // Sort and limit
    analyses.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    analyses = analyses.slice(0, 50);
    
    // Populate references
    analyses = await populateReferences(analyses, ['patient', 'doctor']);

    res.json({
      success: true,
      count: analyses.length,
      analyses
    });
  } catch (error) {
    next(error);
  }
};

const getAnalysisById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    const role = req.user.role;

    const AIAnalysis = getAIAnalysisModel();
    let analysis = await AIAnalysis.findById(id);
    
    // Populate references
    if (analysis) {
      analysis = await populateReference(analysis, ['patient', 'doctor']);
    }

    if (!analysis) {
      return res.status(404).json({ message: 'Analysis not found' });
    }

    // Check access
    if (role === 'patient' && analysis.patient._id.toString() !== userId) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    res.json({
      success: true,
      analysis
    });
  } catch (error) {
    next(error);
  }
};

const updateAnalysis = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { doctorNotes, isReviewed, accuracy } = req.body;

    if (req.user.role !== 'doctor' && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized' });
    }

    const AIAnalysis = getAIAnalysisModel();
    let analysis = await AIAnalysis.findByIdAndUpdate(
      id,
      {
        doctorNotes,
        isReviewed,
        accuracy,
        doctor: req.user.id
      },
      { new: true, runValidators: true }
    );
    
    // Populate references
    if (analysis) {
      analysis = await populateReference(analysis, ['patient']);
    }

    if (!analysis) {
      return res.status(404).json({ message: 'Analysis not found' });
    }

    res.json({
      success: true,
      analysis
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  analyzeSymptoms,
  analyzeReport,
  getAnalyses,
  getAnalysisById,
  updateAnalysis
};
