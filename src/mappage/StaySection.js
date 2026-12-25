import React, { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { setNightStay, setStays, setTripStay } from '../modules/itinerary';
import { hasAnyStay, nightCount, normalizeStays, tripStay } from '../itinerary/dayEnds';
import { shortDateLabel } from '../itinerary/tripDates';
import { toast } from '../ui/feedback';
import { trackEvent } from '../analytics/analytics';
import StaySearch from './StaySearch';
import './StaySection.scss';

// 내 일정의 숙소 줄을 누르면 이 칸으로 옴 (숙소를 바꾸는 곳은 여기 한 곳)
export const STAY_SECTION_ID = 'stay-section';
const TRIP = 'trip';

const PrivacyNote = () => <span className="stay-section__private">🔒 나만 보여요</span>;

// 정하기 전: 바로 찾기
const EmptyStay = ({ search, actions }) => (
    <>
        <StaySearch {...search} onPick={actions.onPickTrip} />
        <p className="stay-section__hint">숙소를 정하면 동선과 시간표가 숙소에서 시작해요. <PrivacyNote /></p>
    </>
);

// 숙소 1곳: 한 줄 + 바꾸기·지우기, "날마다 숙소가 달라요" 펼치기
const TripStayRow = ({ stay, editing, onEdit, onExpand, search, actions }) => (
    <>
        <div className="stay-section__row">
            <strong className="stay-section__name">{stay.name}</strong>
            <button type="button" onClick={onEdit}>바꾸기</button>
            <button type="button" className="stay-section__clear" onClick={actions.onClear} aria-label="숙소 지우기">×</button>
        </div>
        {editing && <StaySearch {...search} onPick={actions.onPickTrip} onCancel={actions.onCancel} />}
        <p className="stay-section__hint">
            <button type="button" className="stay-section__link" onClick={onExpand}>날마다 숙소가 달라요 ›</button> <PrivacyNote />
        </p>
    </>
);

const NightRow = ({ index, stay, startDate, editing, onEdit, search, actions }) => {
    const date = shortDateLabel(startDate, index);
    return (
        <li>
            <div className="stay-section__row">
                <span className="stay-section__night">{index + 1}일차 밤{date && ` (${date})`}</span>
                <span className={`stay-section__name${stay ? '' : ' is-empty'}`}>{stay ? stay.name : '아직 안 정함'}</span>
                <button type="button" onClick={onEdit}>{stay ? '바꾸기' : '정하기'}</button>
            </div>
            {editing && <StaySearch {...search} onPick={(picked) => actions.onPickNight(index, picked)} onCancel={actions.onCancel} />}
        </li>
    );
};

// 날마다 다른 숙소: 일차 밤별 목록
const NightList = ({ stays, editing, setEditing, onCollapse, search, actions }) => {
    const startDate = useSelector((state) => state.itinerary.startDate);
    return (
        <>
            <ul className="stay-section__nights">
                {stays.map((stay, index) => <NightRow key={index} index={index} stay={stay} startDate={startDate}
                    editing={editing === index} onEdit={() => setEditing(index)} search={search} actions={actions} />)}
            </ul>
            <p className="stay-section__hint">
                {onCollapse && <><button type="button" className="stay-section__link" onClick={onCollapse}>한 곳으로 보기</button> · </>}
                <button type="button" className="stay-section__link" onClick={actions.onClear}>숙소 모두 지우기</button> <PrivacyNote />
            </p>
        </>
    );
};

// 숙소 정하기·지우기 (지우기는 확인 창 없이 하고 되돌리기를 보여 줌)
const useStayActions = (setEditing) => {
    const dispatch = useDispatch();
    const stays = useSelector((state) => state.itinerary.stays);
    const done = (method) => { setEditing(null); trackEvent('set_stay', { method }); };
    return {
        onPickTrip: (stay) => { dispatch(setTripStay(stay)); done(TRIP); },
        onPickNight: (index, stay) => { dispatch(setNightStay(index, stay)); done('night'); },
        onCancel: () => setEditing(null),
        onClear: () => {
            const previous = stays;
            dispatch(setStays([]));
            setEditing(null);
            toast('숙소를 지웠어요.', { actionLabel: '되돌리기', onAction: () => dispatch(setStays(previous)) });
        },
    };
};

const StayBody = ({ stays, nights, editing, setEditing, actions, search }) => {
    const [expanded, setExpanded] = useState(false);
    const single = tripStay(stays, nights);
    if (!hasAnyStay(stays, nights)) return <EmptyStay search={search} actions={actions} />;
    if (single && !expanded) {
        return <TripStayRow stay={single} editing={editing === TRIP} onEdit={() => setEditing(TRIP)}
            onExpand={() => setExpanded(true)} search={search} actions={actions} />;
    }
    return <NightList stays={normalizeStays(stays, nights)} editing={editing} setEditing={setEditing}
        onCollapse={single ? () => setExpanded(false) : null} search={search} actions={actions} />;
};

/** 숙소 칸: 여행 기간 아래, 2일 이상 여행일 때만. provider·center 는 숙소 이름 찾기용 지도 정보 */
const StaySection = ({ provider, center }) => {
    const stays = useSelector((state) => state.itinerary.stays);
    const nights = nightCount(useSelector((state) => state.add.days.length));
    const [editing, setEditing] = useState(null);
    const actions = useStayActions(setEditing);
    if (nights === 0) return null;
    const search = { provider, center };
    return (
        <section className="stay-section" id={STAY_SECTION_ID} aria-labelledby="stay-section-title">
            <h2 className="stay-section__title" id="stay-section-title">🛏 숙소</h2>
            <StayBody stays={stays} nights={nights} editing={editing} setEditing={setEditing} actions={actions} search={search} />
        </section>
    );
};

export default StaySection;
