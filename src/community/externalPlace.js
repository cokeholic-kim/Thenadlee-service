import { MAP_PROVIDERS } from '../map/mapProvider';

// 지도에서 찾아 일정에 담은 외부 장소(추천 장소에 없는 곳): 서버 값 source 'PLACE', placeProvider 'KAKAO'|'GOOGLE'
//   리뷰·사진·영업시간은 저장하지 않고 그 지도의 장소 페이지로 연결
export const EXTERNAL_SOURCE = 'PLACE';

const SERVER_PROVIDERS = { [MAP_PROVIDERS.KAKAO]: 'KAKAO', [MAP_PROVIDERS.GOOGLE]: 'GOOGLE' };
const KAKAO_PLACE_URL = 'https://place.map.kakao.com/';
const GOOGLE_SEARCH_URL = 'https://www.google.com/maps/search/?api=1';
const LINK_LABELS = { KAKAO: '카카오맵에서 리뷰·사진 보기', GOOGLE: 'Google 지도에서 리뷰·사진 보기' };
const SHORT_LABELS = { KAKAO: '카카오맵', GOOGLE: 'Google 지도' };

export const isExternalPlace = (spot) => spot?.source === EXTERNAL_SOURCE && Boolean(spot.placeProvider && spot.placeId);

/** 화면 검색 결과(provider: kakao|google) → 서버 제공처 값 */
export const serverProvider = (provider) => SERVER_PROVIDERS[provider];

/** 그 지도의 장소 페이지 주소 (placeProvider: KAKAO|GOOGLE) */
export const placeMapUrl = ({ placeProvider, placeId, name }) => (placeProvider === 'KAKAO'
    ? `${KAKAO_PLACE_URL}${encodeURIComponent(placeId)}`
    : `${GOOGLE_SEARCH_URL}&query=${encodeURIComponent(name)}&query_place_id=${encodeURIComponent(placeId)}`);

export const placeLinkLabel = (placeProvider) => LINK_LABELS[placeProvider];
export const placeShortLabel = (placeProvider) => SHORT_LABELS[placeProvider];

/** 일정에 담긴 외부 장소 → 지도 링크 정보 (아니면 null) */
export const spotMapLink = (spot) => (isExternalPlace(spot)
    ? { url: placeMapUrl({ placeProvider: spot.placeProvider, placeId: spot.placeId, name: spot.spotName }), label: placeShortLabel(spot.placeProvider) }
    : null);
