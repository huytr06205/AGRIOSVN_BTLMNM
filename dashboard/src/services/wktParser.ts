export const extractStringField = (raw: unknown): string =>
  typeof raw === "string" ? raw : (raw && typeof raw === "object" && "value" in raw && typeof (raw as { value?: unknown }).value === "string" ? (raw as { value: string }).value : "");

export function parseWktPolygon(raw: unknown): [number, number][] {
  const m = extractStringField(raw).trim().match(/POLYGON\s*\(\(\s*([^)]+)\s*\)\)/i);
  if (!m) return [];
  return m[1].split(",").flatMap((pair) => {
    const [lng, lat] = pair.trim().split(/\s+/).map(Number);
    return Number.isFinite(lat) && Number.isFinite(lng) ? ([[lat, lng]] as [number, number][]) : [];
  });
}

export function formatWktPolygon(pts: [number, number][]): string {
  if (pts.length < 3) return "";
  const closed = pts[0][0] === pts[pts.length - 1][0] && pts[0][1] === pts[pts.length - 1][1] ? pts : [...pts, pts[0]];
  return `POLYGON ((${closed.map(([lat, lng]) => `${lng.toFixed(6)} ${lat.toFixed(6)}`).join(", ")}))`;
}

export function calculatePolygonAreaHa(pts: [number, number][]): number {
  if (pts.length < 3) return 0;
  const R = 6378137, rad = (d: number) => (d * Math.PI) / 180;
  let area = 0;
  for (let i = 0; i < pts.length; i++) {
    const [lat1, lng1] = pts[i], [lat2, lng2] = pts[(i + 1) % pts.length];
    area += rad(lng2 - lng1) * (2 + Math.sin(rad(lat1)) + Math.sin(rad(lat2)));
  }
  return Number((Math.abs((area * R * R) / 2) / 10000).toFixed(2));
}

export function getPolygonCenter(pts: [number, number][]): [number, number] {
  if (!pts.length) return [11.9404, 108.4583];
  const [lat, lng] = pts.reduce(([a, b], [x, y]) => [a + x, b + y], [0, 0]);
  return [lat / pts.length, lng / pts.length];
}
