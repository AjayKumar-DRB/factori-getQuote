const LOCAL_DEFAULT_API_URL = "http://localhost:4000";

let warnedMissingProdUrl = false;

/**
 * Returns the backend API base URL from NEXT_PUBLIC_API_URL,
 * stripping trailing slashes and warning in production if unset.
 */
export function getApiBaseUrl(): string {
  const configured = process.env.NEXT_PUBLIC_API_URL?.trim().replace(/\/+$/, "");
  if (configured) {
    return configured;
  }

  if (process.env.NODE_ENV === "production" && !warnedMissingProdUrl) {
    warnedMissingProdUrl = true;
    console.warn(
      "[Factori] NEXT_PUBLIC_API_URL is not configured for production; defaulting to http://localhost:4000.",
    );
  }
  return LOCAL_DEFAULT_API_URL;
}
