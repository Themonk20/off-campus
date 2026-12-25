import { resumeSizeLimit } from "@/shared/onboarding";

export async function uploadResume(file: File, replacement?: string): Promise<string | null> {
  if (!file.name.toLowerCase().endsWith(".pdf") || file.size > resumeSizeLimit) {
    return "Choose a PDF up to 10 MB.";
  }

  try {
    const response = await fetch("/api/onboarding/resumes", {
      method: "POST",
      headers: { "Content-Type": "application/pdf", "X-Resume-Filename": encodeURIComponent(file.name), ...(replacement ? { "X-Replace-Resume": replacement } : {}) },
      body: file,
    });
    if (response.ok) return null;

    const { message } = await response.json();
    return typeof message === "string" ? message : "The upload failed. Try again.";
  } catch {
    return "The upload was interrupted. Choose the file again to retry.";
  }
}
