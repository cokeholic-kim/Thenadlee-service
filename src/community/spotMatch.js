// 지도에서 찾은 장소가 이미 추천 장소로 등록된 곳인지 판단 (서버 SpotDuplicateChecker 와 같은 규칙·같은 값)
//   1) 띄어쓰기·대소문자를 뺀 이름이 같으면 위치와 상관없이 같은 곳
//   2) 가까이(NEAR_METERS 안, 시장·공원처럼 넓은 곳은 등록 좌표가 입구 등이라 넉넉히) 있고, 흔한 말(시장·카페 등)과
//      여행지 이름을 뺀 "핵심 이름"이 한쪽이 다른 쪽을 포함하거나 두 글자 조각 겹침 비율이 CORE_SIMILARITY 이상이면 같은 곳
//      단, 한쪽에만 시설 이름(주차장·정류장 등)이 있으면 다른 곳 (제주동문시장 주차장 ≠ 동문재래시장)
//      예) 동문재래시장 / 제주동문시장 → 핵심 "동문" 으로 같음, 동문시장 / 서문시장 → "동문"·"서문" 으로 다름
export const NEAR_METERS = 300;
export const CORE_SIMILARITY = 0.5;
export const GENERIC_WORDS = ['재래시장', '전통시장', '시장', '재래', '전통', '카페', '식당', '맛집', '공원', '해수욕장', '해변', '박물관', '미술관', '본점'];
export const FACILITY_WORDS = ['주차장', '정류장', '정류소', '화장실', '입구', '출구', '매표소', '주유소', '편의점'];
const EARTH_RADIUS_METERS = 6371000;

const normalize = (name) => String(name || '').replace(/\s/g, '').toLowerCase();

// 흔한 말·여행지 이름을 뺀 이름 (다 빠지면 원래 이름)
export const coreName = (name, extraWords = []) => {
    const full = normalize(name);
    const core = [...GENERIC_WORDS, ...extraWords.map(normalize)].filter(Boolean)
        .reduce((text, word) => text.split(word).join(''), full);
    return core || full;
};

const bigrams = (text) => Array.from({ length: Math.max(text.length - 1, 0) }, (_, index) => text.slice(index, index + 2));

/** 두 글자 조각 겹침 비율 0~1 */
export const bigramSimilarity = (left, right) => {
    const leftGrams = bigrams(left);
    const remaining = bigrams(right);
    const total = leftGrams.length + remaining.length;
    if (total === 0) return left === right ? 1 : 0;
    const shared = leftGrams.filter((gram) => {
        const index = remaining.indexOf(gram);
        if (index !== -1) remaining.splice(index, 1);
        return index !== -1;
    }).length;
    return (2 * shared) / total;
};

/** 핵심 이름이 같은 곳을 가리키는지 */
const facilities = (name) => FACILITY_WORDS.filter((word) => normalize(name).includes(word)).join();

export const similarNames = (a, b, extraWords = []) => {
    if (facilities(a) !== facilities(b)) return false;
    const [left, right] = [coreName(a, extraWords), coreName(b, extraWords)];
    return left.includes(right) || right.includes(left) || bigramSimilarity(left, right) >= CORE_SIMILARITY;
};

const toRadians = (degrees) => (degrees * Math.PI) / 180;

/** 두 좌표 사이 거리(m) */
export const distanceMeters = (a, b) => {
    const dLat = toRadians(b.lat - a.lat);
    const dLng = toRadians(b.lng - a.lng);
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRadians(a.lat)) * Math.cos(toRadians(b.lat)) * Math.sin(dLng / 2) ** 2;
    return 2 * EARTH_RADIUS_METERS * Math.asin(Math.sqrt(h));
};

const spotDistance = (spot, place) => distanceMeters({ lat: spot.lat, lng: spot.lon }, place.position);

const isSameSpot = (spot, place, extraWords) => normalize(spot.spotName) === normalize(place.name)
    || (spotDistance(spot, place) <= NEAR_METERS && similarNames(spot.spotName, place.name, extraWords));

/**
 * 추천 장소 목록(spots: toSpot 모양)에서 place({ name, position }) 와 같은 곳 (가장 가까운 것, 없으면 null)
 *   extraWords: 비교에서 뺄 여행지 이름 (예: 제주)
 */
export const findSameSpot = (spots, place, extraWords = []) => {
    if (!place?.position) return null;
    return spots.filter((spot) => isSameSpot(spot, place, extraWords))
        .sort((a, b) => spotDistance(a, place) - spotDistance(b, place))[0] || null;
};
