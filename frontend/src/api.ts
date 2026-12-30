export async function post(url: string, values: object) {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(values),
  });
  if (!response.ok)
    throw Error(
      (await response.json().catch(() => ({}))).error ||
        "Unable to save. Refresh and try again.",
    );
  return response;
}
