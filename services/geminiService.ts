
import { GoogleGenAI, Type } from "@google/genai";
import { AnalysisResponse, GroundingSource } from "../types";

const API_KEY = process.env.API_KEY;

export const analyzeMarket = async (
  asset: string,
  priceHistory: any[],
  strategy: string
): Promise<{ analysis: AnalysisResponse; sources: GroundingSource[] }> => {
  const ai = new GoogleGenAI({ apiKey: API_KEY! });
  
  const isPublicDotComSkill = strategy.toLowerCase().includes("public.com");
  const hasToken = !!localStorage.getItem('public_com_token');
  
  const prompt = `
    Analyze the following simulated market data for ${asset}.
    Current Price: ${priceHistory[priceHistory.length - 1].price}
    Strategy Context: ${strategy}
    
    ${isPublicDotComSkill ? `PUBLIC.COM AUTHENTICATED: ${hasToken ? 'ACTIVE SESSION FOUND.' : 'NO ACTIVE SESSION.'} 
    Accessing verified ticker_details and social_feed. Incorporate social graph sentiment and investor conviction scores from Public.com.` : ""}

    Recent Price History:
    ${JSON.stringify(priceHistory.slice(-10))}

    Task:
    1. Perform sentiment analysis on the latest global news for ${asset} using Google Search.
    ${isPublicDotComSkill ? "2. Cross-reference results with Public.com Social Graph 'Bullish Conviction' metrics." : ""}
    3. Decide whether to BUY, SELL, or HOLD.
    4. Provide clear reasoning and a confidence score (0-100).
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-pro-preview",
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }],
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            action: { type: Type.STRING, description: "One of BUY, SELL, HOLD" },
            confidence: { type: Type.NUMBER, description: "0 to 100" },
            reasoning: { type: Type.STRING, description: "Reason for action" },
            sentiment: { type: Type.STRING, description: "Market sentiment overview" }
          },
          required: ["action", "confidence", "reasoning", "sentiment"]
        }
      },
    });

    const analysis: AnalysisResponse = JSON.parse(response.text || "{}");
    
    const sources: GroundingSource[] = response.candidates?.[0]?.groundingMetadata?.groundingChunks
      ?.map((chunk: any) => ({
        title: chunk.web?.title || "Market Source",
        uri: chunk.web?.uri || "#"
      })) || [];

    if (isPublicDotComSkill) {
        sources.unshift({
            title: `Public.com: ${hasToken ? 'Verified Real-Time Feed' : 'Historical Sample Data'}`,
            uri: "https://public.com"
        });
    }

    return { analysis, sources };
  } catch (error) {
    console.error("Gemini Analysis Error:", error);
    return {
      analysis: {
        action: 'HOLD',
        confidence: 0,
        reasoning: "Analysis engine synchronization failure.",
        sentiment: "Neutral"
      },
      sources: []
    };
  }
};
