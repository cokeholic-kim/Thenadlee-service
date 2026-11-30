import { useSelector } from 'react-redux';
import { CITY_NAMES } from '../seo/pageMeta';
import { findSameSpot } from './spotMatch';

/** 지도에서 찾은 장소(place)와 같은, 이미 등록된 추천 장소 (같은 이름, 또는 가까이 있고 핵심 이름이 같음 — spotMatch.js) */
const useSameSpot = (place, cityName) => useSelector((state) => findSameSpot(state.add.data, place, [CITY_NAMES[cityName]]));

export default useSameSpot;
