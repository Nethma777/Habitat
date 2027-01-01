// Sends one request to the server. Throws an error with a message people can read.
export async function api(method, path, body) {
  let response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      credentials: 'same-origin',
      headers: body ? { 'Content-Type': 'application/json' } : {},
      body: body && JSON.stringify(body),
    });
  } catch {
    response = null;
  }
  const answer = response && response.status !== 204 ? await response.json().catch(() => null) : null;
  if (response?.ok) return answer;
  const error = new Error(answer?.error ?? "We can't reach Habitat right now. Check your connection and try again.");
  error.status = response?.status ?? 0;
  error.fields = answer?.fields ?? {};
  throw error;
}
