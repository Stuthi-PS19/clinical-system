const dotenv = require('dotenv');
dotenv.config();

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${GEMINI_API_KEY}`;

async function callGemini(prompt) {
  try {
    const response = await fetch(GEMINI_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.3,
          maxOutputTokens: 2048,
        }
      })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error?.message || 'Gemini API error');
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) throw new Error('No response from Gemini');
    return text;
  } catch (err) {
    console.error('Gemini Error:', err.message);
    throw err;
  }
}

async function translateText(text, targetLang) {
  try {
    if (!text || targetLang === 'English') return text;
    const langMap = {
      'Tamil': 'ta', 'Hindi': 'hi', 'Telugu': 'te',
      'Kannada': 'kn', 'Malayalam': 'ml', 'Bengali': 'bn',
      'Marathi': 'mr', 'English': 'en'
    };
    const langCode = langMap[targetLang] || 'en';
    if (langCode === 'en') return text;
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=en|${langCode}`;
    const res = await fetch(url);
    const data = await res.json();
    return data.responseData?.translatedText || text;
  } catch (err) {
    console.error('Translation error:', err.message);
    return text;
  }
}

async function processConsultation(transcript, patientLanguage, doctorName) {
  try {
    const prompt = `
You are a medical AI assistant. Analyze this doctor-patient consultation transcript and extract structured medical information.

Doctor: ${doctorName}
Patient Language: ${patientLanguage}
Transcript:
${transcript}

Return ONLY a valid JSON object with this exact structure:
{
  "symptoms": "comma separated list of symptoms",
  "diagnosis": "primary diagnosis",
  "clinical_notes": "brief clinical notes",
  "follow_up_instructions": "follow up instructions for patient",
  "prescriptions": [
    {
      "medication_name": "medicine name",
      "dosage": "dosage amount",
      "frequency": "how many times per day",
      "duration": "for how many days",
      "instructions": "special instructions"
    }
  ],
  "diagnostic_tests": [
    {
      "test_name": "name of test",
      "test_type": "Blood/Urine/Xray/MRI/ECG/Other",
      "priority": "Urgent/Normal/Routine",
      "instructions": "special instructions"
    }
  ]
}

Return only the JSON, no extra text.`;

    const response = await callGemini(prompt);
    const cleaned = response.replace(/```json/g, '').replace(/```/g, '').trim();
    const parsed = JSON.parse(cleaned);
    return parsed;
  } catch (err) {
    console.error('Process consultation error:', err.message);
    return {
      symptoms: 'Unable to extract',
      diagnosis: 'Unable to extract',
      clinical_notes: transcript.slice(0, 200),
      follow_up_instructions: 'Please consult doctor',
      prescriptions: [],
      diagnostic_tests: []
    };
  }
}

module.exports = { processConsultation, translateText, callGemini };