import React from 'react';
import MapModal from './MapModal';
import PlaceSearch from './PlaceSearch';
import { requestPlacePopup } from '../mappage/mapPanelEvents';

const SEARCH_HINT = '다른 이름으로 찾아보거나, 지도에서 그 장소를 바로 눌러 보세요.';
const SEARCH_PLACEHOLDER = '가게·시장·명소 이름 (예: 이태원 시장)';

/**
 * 추천 장소에 없는 곳 이름으로 찾기 (국내 카카오·해외 Google)
 *   고르면 창을 닫고 지도에서 그 위치로 옮겨 장소 말풍선(정보·일정에 담기·추천 장소 등록)을 띄움
 */
const PlaceFinderModal = ({ center, provider, onClose }) => {
    const pick = (place) => { onClose(); requestPlacePopup(place); };
    return (
        <MapModal title="추천에 없는 장소 찾기" onClose={onClose}>
            <p className="map-modal__message">추천 장소에 없는 가게·명소도 찾아서 일정에 담을 수 있어요. 지도에서 장소를 바로 눌러도 돼요.</p>
            <PlaceSearch provider={provider} center={center} onPick={pick} hint={SEARCH_HINT} placeholder={SEARCH_PLACEHOLDER} />
        </MapModal>
    );
};

export default PlaceFinderModal;
