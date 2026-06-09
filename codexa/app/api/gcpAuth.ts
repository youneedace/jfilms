import { GoogleAuth } from "google-auth-library";

const GCP_PROJECT = "project-af3788af-d748-4ef3-9ca";
// Use global location with no regional endpoint prefix — required for this project
const GCP_LOCATION = "global";

let _auth: GoogleAuth | null = null;

function getAuth(): GoogleAuth {
  if (!_auth) {
    _auth = new GoogleAuth({
      scopes: "https://www.googleapis.com/auth/cloud-platform",
    });
  }
  return _auth;
}

export async function getVertexAccessToken(): Promise<string> {
  const token = await getAuth().getAccessToken();
  if (!token) throw new Error("Failed to obtain GCP access token via ADC");
  return token;
}

export function getVertexEndpoint(modelId: string): string {
  // Map display model IDs to real Vertex AI model names available via global endpoint
  const MODEL_MAP: Record<string, string> = {
    "gemini-2.5-flash-preview-05-20": "gemini-2.5-flash",
    "gemini-2.5-pro-preview-05-06": "gemini-2.5-pro",
    "gemini-2.0-flash": "gemini-2.5-flash", // Map to working gemini-2.5-flash
    "gemini-2.0-flash-lite": "gemini-2.5-flash", // Map to working gemini-2.5-flash
    "gemini-1.5-flash": "gemini-2.5-flash", // Map to working gemini-2.5-flash
    "gemini-1.5-flash-8b": "gemini-2.5-flash", // Map to working gemini-2.5-flash
    "gemini-1.5-pro": "gemini-2.5-pro", // Map to working gemini-2.5-pro
  };
  const vertexModel = MODEL_MAP[modelId] ?? "gemini-2.5-flash";
  // Use aiplatform.googleapis.com (no regional prefix) with locations/global
  return `https://aiplatform.googleapis.com/v1/projects/${GCP_PROJECT}/locations/${GCP_LOCATION}/publishers/google/models/${vertexModel}:streamGenerateContent?alt=sse`;
}
