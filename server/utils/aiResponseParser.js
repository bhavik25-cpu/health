/**
 * AI Response Parser and Validator
 * Handles parsing, validation, and normalization of AI responses
 */

const logger = require('./logger.js');

// Default response structure
const DEFAULT_RESPONSE = {
  possibleDiagnosis: [],
  severity: 'low',
  recommendedActions: [],
  notes: 'Unable to analyze symptoms. Please consult a healthcare professional.',
  confidence: 0
};

// Valid severity levels
const VALID_SEVERITIES = ['low', 'medium', 'high', 'critical'];

/**
 * Safely parse JSON from AI response
 * @param {string} text - Raw text response from AI
 * @returns {Object|null} Parsed JSON or null if invalid
 */
const safeParseJSON = (text) => {
  if (!text || typeof text !== 'string') {
    return null;
  }

  // Try direct parse first
  try {
    return JSON.parse(text);
  } catch (e) {
    // Try to extract JSON from markdown code blocks
    const jsonMatch = text.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
    if (jsonMatch) {
      try {
        return JSON.parse(jsonMatch[1]);
      } catch (e2) {
        // Continue to other extraction methods
      }
    }

    // Try to find JSON object in text
    const objectMatch = text.match(/\{[\s\S]*\}/);
    if (objectMatch) {
      try {
        return JSON.parse(objectMatch[0]);
      } catch (e3) {
        // Continue
      }
    }

    logger.warn('Failed to parse AI response as JSON', { 
      textPreview: text.substring(0, 200) 
    });
    return null;
  }
};

/**
 * Normalize diagnosis entry
 * @param {*} diagnosis - Raw diagnosis entry
 * @returns {Object} Normalized diagnosis object
 */
const normalizeDiagnosis = (diagnosis) => {
  if (typeof diagnosis === 'string') {
    return {
      condition: diagnosis,
      probability: 0.5,
      description: ''
    };
  }

  return {
    condition: diagnosis.condition || diagnosis.name || 'Unknown condition',
    probability: typeof diagnosis.probability === 'number' 
      ? Math.min(1, Math.max(0, diagnosis.probability))
      : 0.5,
    description: diagnosis.description || diagnosis.details || ''
  };
};

/**
 * Normalize severity level
 * @param {*} severity - Raw severity value
 * @returns {string} Valid severity level
 */
const normalizeSeverity = (severity) => {
  if (!severity) return 'low';
  
  const normalized = String(severity).toLowerCase().trim();
  
  if (VALID_SEVERITIES.includes(normalized)) {
    return normalized;
  }
  
  // Map common variations
  if (normalized.includes('critical') || normalized.includes('emergency')) return 'critical';
  if (normalized.includes('high') || normalized.includes('severe')) return 'high';
  if (normalized.includes('medium') || normalized.includes('moderate')) return 'medium';
  
  return 'low';
};

/**
 * Normalize confidence score
 * @param {*} confidence - Raw confidence value
 * @returns {number} Normalized confidence (0-100)
 */
const normalizeConfidence = (confidence) => {
  if (typeof confidence !== 'number') {
    const parsed = parseFloat(confidence);
    if (isNaN(parsed)) return 50;
    confidence = parsed;
  }
  
  // If value is between 0-1, convert to percentage
  if (confidence > 0 && confidence <= 1) {
    confidence *= 100;
  }
  
  return Math.min(100, Math.max(0, Math.round(confidence)));
};

/**
 * Validate and normalize AI response
 * @param {Object} response - Parsed AI response
 * @returns {Object} Validated and normalized response
 */
const validateResponse = (response) => {
  if (!response || typeof response !== 'object') {
    logger.warn('Invalid AI response object', { response });
    return { ...DEFAULT_RESPONSE };
  }

  const result = { ...DEFAULT_RESPONSE };

  // Process possible diagnoses
  const diagnoses = response.possibleDiagnosis || response.diagnoses || 
                    response.conditions || response.diagnosis;
  
  if (Array.isArray(diagnoses)) {
    result.possibleDiagnosis = diagnoses.map(normalizeDiagnosis);
  } else if (diagnoses) {
    result.possibleDiagnosis = [normalizeDiagnosis(diagnoses)];
  }

  // Process severity
  result.severity = normalizeSeverity(
    response.severity || response.urgency || response.priority
  );

  // Process recommended actions
  const actions = response.recommendedActions || response.recommendations || 
                  response.actions || response.advice;
  
  if (Array.isArray(actions)) {
    result.recommendedActions = actions.map(a => 
      typeof a === 'string' ? a : (a.action || a.recommendation || String(a))
    );
  } else if (typeof actions === 'string') {
    result.recommendedActions = [actions];
  }

  // Ensure we have at least one recommendation
  if (result.recommendedActions.length === 0) {
    result.recommendedActions = ['Consult a healthcare professional for proper diagnosis'];
  }

  // Process notes
  result.notes = response.notes || response.summary || response.explanation || 
                 response.additionalInfo || '';

  // Process confidence
  result.confidence = normalizeConfidence(
    response.confidence || response.certainty || response.accuracy || 50
  );

  return result;
};

/**
 * Main parser function - parses and validates AI response
 * @param {string|Object} aiResponse - Raw AI response (string or object)
 * @returns {Object} Validated and normalized response
 */
const parseAIResponse = (aiResponse) => {
  try {
    // If already an object, just validate
    if (typeof aiResponse === 'object' && aiResponse !== null) {
      return validateResponse(aiResponse);
    }

    // Parse string response
    const parsed = safeParseJSON(aiResponse);
    
    if (!parsed) {
      logger.error('Could not parse AI response', { 
        responseType: typeof aiResponse,
        responsePreview: String(aiResponse).substring(0, 200)
      });
      return { ...DEFAULT_RESPONSE };
    }

    return validateResponse(parsed);
  } catch (error) {
    logger.error('Error in parseAIResponse', { 
      error: error.message,
      stack: error.stack
    });
    return { ...DEFAULT_RESPONSE };
  }
};

/**
 * Check if response indicates an emergency
 * @param {Object} response - Validated AI response
 * @returns {boolean} True if emergency symptoms detected
 */
const isEmergency = (response) => {
  return response.severity === 'critical' || 
         response.possibleDiagnosis.some(d => 
           d.condition.toLowerCase().includes('emergency') ||
           d.condition.toLowerCase().includes('stroke') ||
           d.condition.toLowerCase().includes('heart attack')
         );
};

module.exports = {
  parseAIResponse,
  safeParseJSON,
  validateResponse,
  normalizeDiagnosis,
  normalizeSeverity,
  normalizeConfidence,
  isEmergency,
  DEFAULT_RESPONSE,
  VALID_SEVERITIES
};
