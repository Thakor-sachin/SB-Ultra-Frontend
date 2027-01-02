import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import {
  GEMINI_DEVICE_JSON_SCHEMA,
  aiDeviceRequestSchema,
  aiExtractedDeviceSchema,
  getMissingDeviceFields,
  normalizeAiExtractedDevice,
  type AiDeviceApiResponse,
} from "@/lib/validation/ai-device";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite";
const RESPONSE_HEADERS = {
  "Cache-Control": "no-store, max-age=0",
  "X-Robots-Tag": "noindex, nofollow",
};

function getGeminiModel(): string {
  const raw = process.env.GEMINI_MODEL?.trim();
  if (!raw) return DEFAULT_GEMINI_MODEL;
  // Normalize either "gemini-3.5-flash-lite" or "models/gemini-3.5-flash-lite".
  const normalized = raw.replace(/^models\//, "").trim();
  return normalized || DEFAULT_GEMINI_MODEL;
}

const SYSTEM_INSTRUCTION = `You are a strict hardware specification extractor for SB Ultra (a no-fluff smartphone and laptop spec database).

Your task: extract ONLY the hardware specifications explicitly stated in the user's pasted text into the provided JSON schema.

CRITICAL RULES:
1. NEVER invent, guess, extrapolate, or fill from memory any spec, price, release date, dimension, weight, battery capacity, charging wattage, camera MP/aperture, chipset clock, RAM/storage option, display brightness/protection, OS version, connectivity standard, or hex color code that is NOT explicitly present in the input text.
2. If a field is not explicitly stated in the input, set it to null (or [] for arrays).
3. Do NOT convert USD to INR or INR to USD. Only fill startingPriceUsd if a USD price is explicitly stated, and startingPriceInr if an INR price is explicitly stated.
4. For releaseDate, ONLY output YYYY-MM-DD when an exact year, month, and day are stated. If only a month/year or year is stated, return null.
5. For finishHex, ONLY output a #RRGGBB hex code if the exact hex code appears in the input text; otherwise return null.
6. Set featured to false always.
7. Use consistent global metric/standard units where stated: mm, g (smartphones), kg (laptops in text/spec rows), mAh (smartphones), Wh (laptops), inches, W, MP, Hz, nits, GB, TB. For dimensions.weightG, always store the numeric value in grams (if a laptop weight is explicitly stated in kg, e.g. 1.45 kg, convert strictly to 1450 grams).
8. CATEGORY-AWARE FIELD MAPPING:
   - When category is "smartphone":
     * display -> Display (size, panel, resolution, refresh rate, brightness, protection)
     * chipset-ram -> Chipset & RAM (SoC, CPU, GPU, RAM)
     * camera -> Camera (rear/front cameras, video)
     * battery -> Battery (mAh capacity, wired/wireless charging W)
     * os-storage -> OS & Storage (OS, storage options)
     * connectivity -> Connectivity (5G, Wi-Fi, Bluetooth, NFC, USB)
   - When category is "laptop":
     * display -> Display (size, panel, resolution, refresh rate, brightness, color gamut)
     * chipset-ram -> Processor & GPU (CPU model/cores + integrated or dedicated GPU + NPU if stated)
     * camera -> RAM & Storage (memory type/capacity + SSD capacity/interface; include webcam row if stated)
     * battery -> Battery & Charging (capacity in Wh + charger wattage in W + rated runtime if stated)
     * os-storage -> Ports & Connectivity (USB-C/Thunderbolt, USB-A, HDMI, SD slot, audio jack, Wi-Fi, Bluetooth)
     * connectivity -> OS & Build (operating system, chassis material, keyboard/trackpad, weight in kg, profile in mm)
9. Keep tagline, overview, pros, and cons crisp, objective, and grounded strictly in facts present in the input text. Do not invent reviewers' opinions, hype, or unstated comparisons.`;

function jsonResponse(body: unknown, status: number) {
  return NextResponse.json(body, { status, headers: RESPONSE_HEADERS });
}

function getGeminiApiKey(): string | null {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key) return null;
  if (
    key === "your-gemini-api-key" ||
    key.includes("<") ||
    key.includes("YOUR_")
  ) {
    return null;
  }
  return key;
}

function extractGeminiText(payload: unknown): { text: string | null; blockedReason?: string } {
  if (!payload || typeof payload !== "object") {
    return { text: null };
  }

  const record = payload as {
    promptFeedback?: { blockReason?: string };
    candidates?: Array<{
      finishReason?: string;
      content?: { parts?: Array<{ text?: string; thought?: boolean }> };
    }>;
  };

  if (record.promptFeedback?.blockReason) {
    return { text: null, blockedReason: record.promptFeedback.blockReason };
  }

  const candidate = record.candidates?.[0];
  if (!candidate) {
    return { text: null };
  }

  // Skip any thinking/reasoning parts emitted by Gemini 3.x+ models.
  const text = candidate.content?.parts
    ?.filter((part) => !part.thought && typeof part.text === "string")
    .map((part) => part.text ?? "")
    .join("")
    .trim();

  if (!text) {
    return { text: null, blockedReason: candidate.finishReason };
  }

  return { text };
}

export async function POST(request: Request) {
  // 1. Defense-in-depth auth: verify Supabase Auth user via getUser() and match ADMIN_EMAIL.
  const session = await getAdminSession();
  if (session.status === "unconfigured") {
    return jsonResponse(
      { error: "Supabase Auth and ADMIN_EMAIL are not configured on the server." },
      503
    );
  }
  if (session.status === "unauthenticated") {
    return jsonResponse(
      { error: "Unauthorized. Please sign in with the owner account." },
      401
    );
  }
  if (session.status === "forbidden") {
    return jsonResponse(
      { error: "Forbidden. This account is not authorized to use AI Mode." },
      403
    );
  }

  // 2. Server-only Gemini API key check (never NEXT_PUBLIC_*).
  const apiKey = getGeminiApiKey();
  if (!apiKey) {
    return jsonResponse(
      {
        error:
          "GEMINI_API_KEY is not configured on the server. Add GEMINI_API_KEY to .env.local (or Vercel Environment Variables) and restart/redeploy.",
      },
      503
    );
  }

  // 3. Parse and validate request body.
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return jsonResponse({ error: "Invalid JSON request body." }, 400);
  }

  const parsedRequest = aiDeviceRequestSchema.safeParse(rawBody);
  if (!parsedRequest.success) {
    const firstIssue = parsedRequest.error.issues[0]?.message ?? "Invalid input.";
    return jsonResponse({ error: firstIssue }, 400);
  }

  const model = getGeminiModel();
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;

  // 4. Call Gemini API with structured JSON output.
  let geminiResponse: Response;
  try {
    geminiResponse = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      signal: AbortSignal.timeout(45000),
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: SYSTEM_INSTRUCTION }],
        },
        contents: [
          {
            role: "user",
            parts: [
              {
                text: `Extract all explicitly stated hardware specifications from the following raw device information. Leave every unstated field null or empty.\n\n---\n${parsedRequest.data.rawText}\n---`,
              },
            ],
          },
        ],
        // Omit custom temperature/topP/topK for Gemini 3.5+ compatibility;
        // extraction determinism is enforced via systemInstruction + JSON schema.
        generationConfig: {
          responseMimeType: "application/json",
          responseJsonSchema: GEMINI_DEVICE_JSON_SCHEMA,
        },
      }),
    });
  } catch (err) {
    const isTimeout = err instanceof Error && err.name === "TimeoutError";
    return jsonResponse(
      {
        error: isTimeout
          ? "Gemini API request timed out. Try pasting a shorter spec sheet."
          : "Could not reach Gemini API. Please try again.",
      },
      502
    );
  }

  if (!geminiResponse.ok) {
    let providerMessage = "Gemini API request failed.";
    try {
      const errorJson = (await geminiResponse.json()) as {
        error?: { message?: string };
      };
      if (errorJson?.error?.message) {
        providerMessage = errorJson.error.message;
      }
    } catch {
      // Keep default message
    }

    const safeStatus =
      geminiResponse.status === 429
        ? 429
        : geminiResponse.status === 400 || geminiResponse.status === 403
        ? 502
        : 502;

    const clientMessage =
      geminiResponse.status === 429
        ? "Gemini API rate limit or quota exceeded. Please wait a moment and try again."
        : geminiResponse.status === 403
        ? `Gemini API rejected the request (${geminiResponse.status}). Check your GEMINI_API_KEY permissions.`
        : `Gemini API error (${geminiResponse.status}): ${providerMessage}`;

    return jsonResponse({ error: clientMessage }, safeStatus);
  }

  let geminiPayload: unknown;
  try {
    geminiPayload = await geminiResponse.json();
  } catch {
    return jsonResponse({ error: "Gemini returned an unreadable response." }, 502);
  }

  const { text, blockedReason } = extractGeminiText(geminiPayload);
  if (!text) {
    return jsonResponse(
      {
        error: blockedReason
          ? `Gemini did not return specs (${blockedReason}).`
          : "Gemini returned an empty response. Try again with clearer device text.",
      },
      502
    );
  }

  // 5. Parse and validate structured output against our extraction schema.
  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(text);
  } catch {
    return jsonResponse(
      { error: "Gemini returned malformed JSON. Please try extracting again." },
      502
    );
  }

  const validated = aiExtractedDeviceSchema.safeParse(parsedJson);
  if (!validated.success) {
    return jsonResponse(
      {
        error: "Extracted specs did not match the expected device schema. Please try again.",
      },
      502
    );
  }

  const draft = normalizeAiExtractedDevice(validated.data);
  const missingFields = getMissingDeviceFields(draft);

  const responsePayload: AiDeviceApiResponse = {
    draft,
    missingFields,
    model,
  };

  return jsonResponse(responsePayload, 200);
}
