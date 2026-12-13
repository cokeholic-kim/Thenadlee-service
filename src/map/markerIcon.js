// 장소 종류 색 + 방문 순서 번호가 들어간 핀 (카카오·구글 공통 SVG)
export const PIN_WIDTH = 28;
export const PIN_HEIGHT = 38;

// 숙소 핀: 번호 대신 침대 그림 (장소 핀과 모양으로 구분)
export const STAY_PIN_COLOR = '#37474f';
export const PIN_GLYPHS = { STAY: 'stay' };
const BED_GLYPH = '<path d="M7 9h2v5h3v-3h6a3 3 0 0 1 3 3v4h-2v-2H9v2H7z" fill="#ffffff"/><circle cx="10.5" cy="12" r="1.5" fill="#ffffff"/>';

const pinContent = (text, glyph) => (glyph === PIN_GLYPHS.STAY ? BED_GLYPH
    : `<text x="14" y="18" text-anchor="middle" font-family="Arial, sans-serif" font-size="${String(text).length > 1 ? 11 : 13}" font-weight="700" fill="#ffffff">${text}</text>`);

const pinSvg = (color, text, glyph) => `<svg xmlns="http://www.w3.org/2000/svg" width="${PIN_WIDTH}" height="${PIN_HEIGHT}" viewBox="0 0 28 38">`
    + `<path d="M14 37C14 37 26 22.5 26 13.5A12 12 0 0 0 2 13.5C2 22.5 14 37 14 37Z" fill="${color}" stroke="#ffffff" stroke-width="2"/>`
    + pinContent(text, glyph)
    + '</svg>';

/** 핀 그림 주소 (color: 종류 색, text: 순서 번호, glyph: 'stay' 면 번호 대신 침대 그림) */
export const pinIconUrl = (color, text = '', glyph = null) => `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(pinSvg(color, text, glyph))}`;

/** 숙소 핀 (dayEnds 의 { start, end }): 시작·끝 숙소가 같은 곳이면 하나만 */
export const stayMarkers = (ends) => [ends.start, ends.end].filter(Boolean)
    .filter((point, index, list) => list.findIndex((other) => other.lat === point.lat && other.lon === point.lon) === index)
    .map((point) => ({ lat: point.lat, lng: point.lon, label: point.spotName, color: STAY_PIN_COLOR, glyph: PIN_GLYPHS.STAY }));
