import { GoogleGenAI, Type, Schema } from "@google/genai";
import { SimulationParams, SimulationResult, PvType } from "../types";

const SIMULATION_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    monthlyProduction: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          month: { type: Type.STRING },
          energy: { type: Type.NUMBER, description: "Expected energy production in kWh for this month" },
        },
      },
    },
    yearlyMean: { type: Type.NUMBER, description: "Total expected yearly energy production in kWh" },
    yearlyStdDev: { type: Type.NUMBER, description: "Standard deviation of yearly production based on 10-year history" },
    calculatedHorizonFactor: { type: Type.NUMBER, description: "A factor between 0 and 1 representing horizon obstruction (1 is clear)" },
    optimalTilt: { type: Type.NUMBER, description: "Suggested optimal tilt angle for this location. If manual mode, this can be null." },
    optimalAzimuth: { type: Type.NUMBER, description: "Suggested optimal azimuth for this location. If manual mode, this can be null." },
    description: { type: Type.STRING, description: "A brief physics-based explanation of the result, mentioning local climate (Indonesia) and irradiation." },
  },
  required: ["monthlyProduction", "yearlyMean", "yearlyStdDev", "calculatedHorizonFactor", "description"],
};

export const runSolarSimulation = async (params: SimulationParams): Promise<SimulationResult> => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    throw new Error("API Key is missing. Please provide a valid API Key.");
  }

  const ai = new GoogleGenAI({ apiKey });

  // Explicit instruction logic to prevent Model from optimizing when it shouldn't
  const orientationInstruction = params.isOptimized 
    ? "Goal: Determine the Optimal Tilt and Azimuth for maximum annual energy production. Calculate the energy output based on these OPTIMAL angles."
    : `Goal: Simulate with Fixed Manual Orientation.
       Fixed Tilt: ${params.tilt} degrees.
       Fixed Azimuth: ${params.azimuth} degrees.
       IMPORTANT: You MUST calculate the energy production based strictly on this FIXED Tilt and Azimuth. DO NOT OPTIMIZE. Even if the orientation is poor (e.g., facing South in Northern hemisphere, or vertical tilt), the energy output must reflect this specific configuration accurately.`;

  const prompt = `
    Act as a senior solar energy engineer and physicist. 
    Perform a Solar PV potential simulation for a location in Indonesia.
    
    Location: Latitude ${params.location.lat}, Longitude ${params.location.lng}.
    System Size: ${params.systemCapacity} kWp.
    Module Type: ${params.pvType}.
    System Losses: ${params.systemLosses}%.
    
    Configuration Instruction:
    ${orientationInstruction}
    
    Data Sources to Simulate:
    1. Use equivalent of last 10 years of Global Horizontal Irradiance (GHI) and Direct Normal Irradiance (DNI) data for this specific Indonesian coordinate.
    2. Calculate the Horizon line based on the topography of the location (mountains, hills typical in Indonesia).
    3. Account for Indonesia's tropical climate, cloud cover, and temperature coefficient of the chosen PV type.
    
    Output Requirements:
    - Generate realistic monthly energy production (kWh) based on the Configuration Instruction.
    - Calculate the Yearly Mean Production (kWh).
    - Calculate the Yearly Standard Deviation (kWh) representing inter-annual variability.
    - Provide the calculated Horizon Factor (0.0 - 1.0) where 1.0 is a flat horizon and lower values indicate terrain shading.
    - If Optimized mode was requested: Provide 'optimalTilt' and 'optimalAzimuth'.
    - If Manual mode was requested: You may omit 'optimalTilt' and 'optimalAzimuth' or set them to null.
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: SIMULATION_SCHEMA,
        temperature: 0.2, // Low temperature for more deterministic/calculated results
      },
    });

    const text = response.text;
    if (!text) throw new Error("No response from AI model");

    const data = JSON.parse(text) as SimulationResult;
    return data;
  } catch (error) {
    console.error("Simulation failed:", error);
    throw new Error("Failed to generate solar simulation. Please try again.");
  }
};