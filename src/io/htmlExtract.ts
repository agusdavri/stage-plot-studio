/** estrae il progetto incorporato da un viewer HTML esportato */
export function extractProjectFromHtml(html: string): unknown | null {
  const m = html.match(/<script type="application\/json" id="spstudio-data">([\s\S]*?)<\/script>/);
  if (!m) return null;
  return JSON.parse(m[1]);
}
