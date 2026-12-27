/** Colore di un proiettore, stabile per oggetto: lo stesso in pianta (pozza di luce) e in 3D (fascio). */
export const LAMP_COLORS = ['#ffc98a', '#5f9dff', '#ff5fae', '#9a7bff', '#ffb36b', '#4fe3c1'];
export const LAMP_WARM = '#ffe2b8';

export function lampColor(id: string, type: string): string {
  let h = 0;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return /par64|fresnel|profile|pc|follow|house|work/.test(type) ? LAMP_WARM : LAMP_COLORS[h % LAMP_COLORS.length];
}
