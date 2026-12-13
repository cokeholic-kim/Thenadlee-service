import React from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { setNightStay, setStays, setTripStay } from '../modules/itinerary';
import { hasAnyStay, nightCount, normalizeStays, sameStay, stayFromPlace, tripStay } from '../itinerary/dayEnds';
import { toast } from '../ui/feedback';
import { trackEvent } from '../analytics/analytics';

// 정한 뒤 몇 초 동안 "되돌리기" (숙소 칸과 같은 방식)
const useApplyStay = (onClose) => {
    const dispatch = useDispatch();
    const stays = useSelector((state) => state.itinerary.stays);
    return (action, message, method) => {
        dispatch(action);
        trackEvent('set_stay', { method });
        toast(message, { actionLabel: '되돌리기', onAction: () => dispatch(setStays(stays)) });
        onClose();
    };
};

const DoneButton = ({ label }) => <button type="button" className="is-done" disabled>✓ {label}</button>;

// 숙소가 이미 있을 때: 지금 보는 일차 밤만 / 여행 전체 중 고름 (이미 그 숙소면 ✓ 표시)
const StayChoice = ({ stay, nightStay, single, activeDay, apply }) => {
    const nightLabel = `${activeDay + 1}일차 밤 숙소`;
    const nightButton = sameStay(nightStay, stay) ? <DoneButton label={nightLabel} />
        : <button type="button" onClick={() => apply(setNightStay(activeDay, stay), `"${stay.name}"을(를) ${nightLabel}로 정했어요.`, 'popup_night')}>{nightLabel}로</button>;
    return (
        <div className="place-popup__stay">
            <p>🛏 숙소로 정하기</p>
            <div className="place-popup__actions">
                {nightStay !== undefined && nightButton}
                {sameStay(single, stay) ? <DoneButton label="여행 전체 숙소" />
                    : <button type="button" onClick={() => apply(setTripStay(stay), `"${stay.name}"을(를) 여행 전체 숙소로 정했어요.`, 'popup_trip')}>여행 전체 숙소로</button>}
            </div>
        </div>
    );
};

/**
 * 지도 장소 말풍선의 "숙소로 정하기" — 숙박 업소를 눌렀을 때만, 2일 이상 여행에서만 보임
 *   숙소가 없으면 여행 전체 숙소로 바로 정하고, 있으면 그 일차 밤 / 여행 전체 중 고름
 */
const StayFromPopup = ({ place, onClose }) => {
    const stays = useSelector((state) => state.itinerary.stays);
    const nights = useSelector((state) => nightCount(state.add.days.length));
    const activeDay = useSelector((state) => state.add.activeDay);
    const apply = useApplyStay(onClose);
    if (!place.isLodging || nights === 0) return null;
    const stay = stayFromPlace(place);
    if (!hasAnyStay(stays, nights)) {
        return (
            <div className="place-popup__actions">
                <button type="button" onClick={() => apply(setTripStay(stay), `"${stay.name}"을(를) 숙소로 정했어요.`, 'popup_trip')}>🛏 숙소로 정하기</button>
            </div>
        );
    }
    const nightStay = activeDay < nights ? normalizeStays(stays, nights)[activeDay] : undefined;
    return <StayChoice stay={stay} nightStay={nightStay} single={tripStay(stays, nights)} activeDay={activeDay} apply={apply} />;
};

export default StayFromPopup;
