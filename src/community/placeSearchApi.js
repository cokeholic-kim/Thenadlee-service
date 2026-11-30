import { MAP_PROVIDERS } from '../map/mapProvider';

// 장소 이름 검색: 국내(카카오맵)는 카카오 장소 검색, 해외(Google)는 Places API (New) 텍스트 검색
//   결과는 { id, provider, name, address, jibunAddress, category, phone, position: { lat, lng } } 로 맞춤. 검색 버튼을 누를 때만 호출(글자마다 호출하지 않음)
//   주소·전화 등은 화면에 보여 주기만 하고 서버에 저장하지 않음
const MAX_RESULTS = 5;
// Google 은 여행지 중심 반경 안을 먼저 보여 줌(그 밖도 나올 수 있음, 최대 50km)
const GOOGLE_BIAS_RADIUS_METERS = 50000;
// 전화번호 등은 더 비싼 요금 등급이라 받지 않음 (리뷰·영업시간은 Google 지도 링크로)
const GOOGLE_FIELDS = ['id', 'displayName', 'location', 'formattedAddress', 'primaryTypeDisplayName'];
const SEARCH_LANGUAGE = 'ko';
// 카카오 분류는 "음식점 > 한식 > 육류,고기" 모양 → 마지막 단계만
const KAKAO_CATEGORY_SEPARATOR = ' > ';

const fromKakao = (place) => ({
    id: place.id,
    provider: MAP_PROVIDERS.KAKAO,
    name: place.place_name,
    address: place.road_address_name || place.address_name,
    // 도로명 주소가 있을 때만 지번을 따로 보여 줌
    jibunAddress: place.road_address_name ? place.address_name : '',
    category: (place.category_name || '').split(KAKAO_CATEGORY_SEPARATOR).pop(),
    phone: place.phone || '',
    position: { lat: Number(place.y), lng: Number(place.x) },
});

const fromGoogle = (place) => ({
    id: place.id,
    provider: MAP_PROVIDERS.GOOGLE,
    name: place.displayName,
    address: place.formattedAddress,
    jibunAddress: '',
    category: place.primaryTypeDisplayName || '',
    phone: '',
    position: { lat: place.location.lat(), lng: place.location.lng() },
});

// 카카오: 반경 제한(최대 20km)을 두면 제주처럼 넓은 여행지의 장소가 빠지므로 범위 없이 정확도순, 중심은 정렬 기준점으로만
const searchKakao = (keyword, center) => new Promise((resolve, reject) => {
    const { services, LatLng } = window.kakao.maps;
    new services.Places().keywordSearch(keyword, (data, status) => {
        if (status === services.Status.OK) return resolve(data.slice(0, MAX_RESULTS).map(fromKakao));
        return status === services.Status.ZERO_RESULT ? resolve([]) : reject(new Error(status));
    }, { location: new LatLng(center.lat, center.lng) });
});

const searchGoogle = async (keyword, center) => {
    const { places } = await window.google.maps.places.Place.searchByText({
        textQuery: keyword, fields: GOOGLE_FIELDS, language: SEARCH_LANGUAGE, maxResultCount: MAX_RESULTS,
        locationBias: { center, radius: GOOGLE_BIAS_RADIUS_METERS },
    });
    return places.filter((place) => place.location).map(fromGoogle);
};

/** 검색 실패(키·API 설정 문제 등)는 예외로 넘김 → 화면에서 "지도를 눌러 정해 주세요" 안내 */
export const searchPlaces = (provider, keyword, center) => (provider === MAP_PROVIDERS.KAKAO ? searchKakao : searchGoogle)(keyword, center);

// 카카오 지도에서 누른 위치 근처 장소: 카카오 지도는 기본 장소 표시를 누른 정보를 주지 않아서, 누른 좌표 주변을 거리순으로 찾음
//   관광명소·음식점·카페·문화시설·숙박·대형마트·지하철역 분류 + 분류 없는 장소(시장·공원 등)는 이름 검색
const NEARBY_CATEGORIES = ['AT4', 'FD6', 'CE7', 'CT1', 'AD5', 'MT1', 'SW8'];
const NEARBY_KEYWORDS = ['시장', '공원'];
const NEARBY_MAX_RESULTS = 5;

const kakaoNearbyCall = (method, query, options) => new Promise((resolve) => {
    const { services } = window.kakao.maps;
    new services.Places()[method](query, (data, status) => resolve(status === services.Status.OK ? data : []), options);
});

const uniqueById = (places) => places.filter((place, index) => places.findIndex((other) => other.id === place.id) === index);

/** 누른 좌표에서 radius(m) 안의 장소를 가까운 순으로 (없으면 []) */
export const findKakaoPlacesNear = async (point, radius) => {
    const { services, LatLng } = window.kakao.maps;
    const options = { location: new LatLng(point.lat, point.lng), radius, sort: services.SortBy.DISTANCE };
    const lists = await Promise.all([
        ...NEARBY_CATEGORIES.map((code) => kakaoNearbyCall('categorySearch', code, options)),
        ...NEARBY_KEYWORDS.map((keyword) => kakaoNearbyCall('keywordSearch', keyword, options)),
    ]);
    const sorted = lists.flat().sort((a, b) => Number(a.distance) - Number(b.distance));
    return uniqueById(sorted).slice(0, NEARBY_MAX_RESULTS).map(fromKakao);
};

/** Google 지도에서 누른 장소(지도에 원래 있는 장소 표시)의 기본 정보 */
export const fetchGooglePlace = async (placeId) => {
    const place = new window.google.maps.places.Place({ id: placeId, requestedLanguage: SEARCH_LANGUAGE });
    await place.fetchFields({ fields: GOOGLE_FIELDS });
    if (!place.location) throw new Error('NO_LOCATION');
    return fromGoogle(place);
};
