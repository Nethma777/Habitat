// Sends one request to the server. A file goes as it is, anything else as JSON. Throws an error with a message people can read.
export async function api(method, path, body) {
  let response;
  const isFile = body instanceof Blob;
  try {
    response = await fetch(`/api${path}`, {
      method,
      credentials: 'same-origin',
      headers: body ? { 'Content-Type': isFile ? 'application/octet-stream' : 'application/json' } : {},
      body: isFile ? body : body && JSON.stringify(body),
    });
  } catch {
    response = null;
  }
  const answer = response && response.status !== 204 ? await response.json().catch(() => null) : null;
  if (response?.ok) return answer;
  // The session ended. Root shows the log-in screen. A wrong password at log-in is not that.
  if (response?.status === 401 && path !== '/login') window.dispatchEvent(new Event('habitat:logged-out'));
  // This device was quiet for a while, so the server locked it. Root shows the lock.
  if (response?.status === 423) window.dispatchEvent(new Event('habitat:locked'));
  const error = new Error(answer?.error ?? "We can't reach Habitat right now. Check your connection and try again.");
  error.status = response?.status ?? 0;
  error.answer = answer;
  error.fields = answer?.fields ?? {};
  throw error;
}
