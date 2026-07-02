const { GoogleGenerativeAI } = require('@google/generative-ai');

async function getAIFeedback(questionPrompt, idealAnswer, userAnswer) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'your-gemini-api-key-here') {
    // Return high-quality mock feedback if Gemini API key is missing
    console.warn('Gemini API key is not configured. Returning fallback mock feedback.');
    return getFallbackFeedback(questionPrompt, userAnswer);
  }

  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ 
      model: 'gemini-2.0-flash',
      generationConfig: { responseMimeType: 'application/json' }
    });

    const systemPrompt = `You are a world-class senior Product Manager and Management Consulting Case Interview Coach.
Your task is to review the user's answer to the given case question prompt, compare it against the ideal solution, and provide constructive, detailed feedback.
Analyze the user's response across four dimensions:
1. Structure & Framework Usage: Did they organize their thoughts? Did they cover all major buckets?
2. Analytical Rigor: Was their logic sound? Did they identify key business drivers? Did they handle quantitative details correctly?
3. Communication Clarity: Was the answer easy to follow? Did they use executive communication styles (e.g., signposting, Pyramid Principle)?
4. Creativity & Insight: Did they have deep business insights? Were their ideas original and practical?

Compare their answer to the provided Ideal Answer, but focus on the quality of their thinking and structuring rather than requiring an exact match of content.

You MUST respond with a valid JSON object matching this schema:
{
  "overall_score": 7.5, // Float between 1.0 and 10.0
  "strengths": ["Strength 1...", "Strength 2..."], // Array of strings (at least 2-3)
  "improvements": ["Improvement 1...", "Improvement 2..."], // Array of strings (at least 2-3)
  "detailed_feedback": "Detailed paragraph of constructive feedback covering the user's approach...", // String
  "framework_suggestions": ["Framework Suggestion 1...", "Framework Suggestion 2..."] // Suggested frameworks or steps they should have used (at least 1-2)
}

Do not include any extra text outside the JSON object. Do not wrap the JSON in Markdown code blocks. Just output the raw JSON.`;

    const userPrompt = `
### Case Question Prompt:
"${questionPrompt}"

### Reference Ideal Answer:
"${idealAnswer}"

### User's Answer to Evaluate:
"${userAnswer}"
`;

    const result = await model.generateContent([systemPrompt, userPrompt]);
    const responseText = result.response.text();
    
    // Clean code block markers if any (fallback in case responseMimeType is ignored)
    let cleanedText = responseText.trim();
    if (cleanedText.startsWith('```json')) {
      cleanedText = cleanedText.substring(7);
    } else if (cleanedText.startsWith('```')) {
      cleanedText = cleanedText.substring(3);
    }
    if (cleanedText.endsWith('```')) {
      cleanedText = cleanedText.substring(0, cleanedText.length - 3);
    }
    cleanedText = cleanedText.trim();

    const feedback = JSON.parse(cleanedText);
    return feedback;
  } catch (err) {
    console.error('Gemini API call failed:', err);
    return getFallbackFeedback(questionPrompt, userAnswer);
  }
}

function getFallbackFeedback(questionPrompt, userAnswer) {
  // Generate a realistic feedback outline based on the length of user answer
  const wordsCount = userAnswer ? userAnswer.trim().split(/\s+/).length : 0;
  
  if (wordsCount < 10) {
    return {
      overall_score: 2.0,
      strengths: ['You attempted to write an answer'],
      improvements: [
        'Your answer is extremely brief. Case study answers require structured depth.',
        'Please state your assumptions and expand your solution into key buckets.'
      ],
      detailed_feedback: 'Your response was too short to evaluate properly. Case interviews look for a structured, analytical exploration of a problem. Please elaborate on your thinking next time.',
      framework_suggestions: ['Use the MECE framework to break down the prompt', 'Apply the STAR method for behavioral answers']
    };
  }

  // Generic helpful feedback when API is offline/not configured
  return {
    overall_score: 6.5,
    strengths: [
      'You structured your response, showing clear bullet points or paragraphs',
      'You attempted to directly address the core prompt'
    ],
    improvements: [
      'Focus more on quantifying your impacts and assumptions. Real cases value numbers.',
      'Apply signposting to make your transitions more obvious to the interviewer.'
    ],
    detailed_feedback: 'Note: This feedback is generated in demo/offline mode since the Google Gemini API key is not active. Your response is structured well and covers the basics. To improve, ensure you establish a clear framework right after clarifying the question, outline your segments in a MECE way, and conclude with a crisp, executive recommendation.',
    framework_suggestions: [
      'MECE framework for segmenting user groups or cost buckets',
      'STAR method for structure',
      'Pyramid Principle (answer first, then details)'
    ]
  };
}

module.exports = { getAIFeedback };
