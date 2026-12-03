// 나들이 매거진 주소
export const ARTICLES_PATH = '/articles';

export const articlePath = (id) => `${ARTICLES_PATH}/${id}`;

// 글 속 일정 카드 → 지도에서 그 일정을 불러와 고쳐 쓰기 (남의 일정이면 저장할 때 내 일정으로)
export const startItineraryPath = (itinerary) => `/map/${itinerary.cityName}?itinerary=${itinerary.id}`;

// 본문 글을 빈 줄 기준 문단으로
export const toParagraphs = (text) => String(text || '').split(/\n\s*\n/).map((part) => part.trim()).filter(Boolean);
