import { CITY_NAMES } from '../seo/pageMeta';
import React from 'react';
import { Link } from 'react-router-dom';
import './LeftControlbar.scss'
import { useDispatch, useSelector } from 'react-redux';
import AddTurning from './AddTurning';
import { clearDay, moveSpot, reorderSpot, restoreDay } from '../modules/add';
import useDragSort from '../itinerary/useDragSort';
import { changeTripDates } from '../modules/itinerary';
import DayTabs from '../itinerary/DayTabs';
import Calendar from './Calendar';
import Weather from './Weather';
import MapPartnerLink from './MapPartnerLink';
import OptimizeRouteButton from './OptimizeRouteButton';
import RedistributeDaysButton from './RedistributeDaysButton';
import PlanBalance from './PlanBalance';
import RainHint from './RainHint';
import { DayEndTime, DayStartTime, useDayTimetable } from './DayTimetable';
import MonthDesc from './MonthDesc';
import { MAP_PANELS, requestMapPanel } from './mapPanelEvents';
import { toast } from '../ui/feedback';
import { trackEvent } from '../analytics/analytics';
import StaySection from './StaySection';
import useActiveDayEnds from './useActiveDayEnds';
import { providerFor } from '../map/mapProvider';

// 비우기는 확인 창 없이 바로 하고, 몇 초 동안 "되돌리기"를 보여 줌
const ClearDayButton = ({ activeDay, spots }) => {
    const dispatch = useDispatch();
    if (spots.length === 0) return null;
    const onClear = () => {
        dispatch(clearDay());
        toast(`${activeDay + 1}일차를 비웠어요.`, { actionLabel: '되돌리기', onAction: () => dispatch(restoreDay(activeDay, spots)) });
    };
    return <button type="button" className="Clearbtn" onClick={onClear}>{activeDay + 1}일차 비우기</button>;
};

const EmptyPlan = () => (
    <li className="plan-empty">
        <p>아직 담은 장소가 없어요.<br/>추천 장소에서 "담기"를 눌러 보세요.</p>
        <button type="button" onClick={() => requestMapPanel(MAP_PANELS.SPOTS)}>추천 장소 보기</button>
    </li>
);

// 현재 일차 안에서 순서 바꾸기: 끌어서 놓기, 또는 손잡이에서 화살표 키 (맨 위/맨 아래에서는 무시)
const PlanList = ({ spots, timetable }) => {
    const dispatch = useDispatch();
    const { itemProps, dragging } = useDragSort((from, to) => { dispatch(reorderSpot(from, to)); trackEvent('reorder_spot', { method: 'drag' }); });
    const onKeyMove = (index, offset) => dispatch(moveSpot(index, offset));
    return (
        <ul className={`plan-list${dragging ? ' is-dragging' : ''}`}>
            {spots.length ? spots.map((data, index) => <AddTurning key={data.id} adds={data} index={index} onKeyMove={onKeyMove} dragProps={itemProps(index)} timing={timetable.rows[index]}/>)
                : <EmptyPlan/>}
        </ul>
    );
};

// 내 일정 아래 안내: 비·눈 예보 + 장소 구성
const DayHints = ({ cityName, activeDay, spots }) => (
    <>
        <RainHint cityName={cityName} activeDay={activeDay}/>
        <PlanBalance activeDay={activeDay} spots={spots}/>
    </>
);

// 일차 탭 + (2일 이상일 때) 일차 고르게 나누기
const DayTabsSection = () => (
    <div className="day-tabs-section">
        <DayTabs/>
        <RedistributeDaysButton/>
    </div>
);

// 지도 화면에는 헤더가 없어 첫 화면으로 가는 길을 여기에 둠 (휴대폰은 지도 위 도구 줄)
const CityHeading = ({ place }) => (
    <div className="plan-head">
        <Link to="/" className="plan-head__home">The나들이</Link>
        {/* 페이지 제목: 한글 도시 이름 (검색엔진·화면 낭독기에는 "제주 여행 일정 만들기") */}
        <h1 className="plan-head__city">{CITY_NAMES[place.name] || place.name}<span className="sr-only"> 여행 일정 만들기</span></h1>
        <Weather cityname={place.name}/>
    </div>
);

// 여행 날짜·숙소. 날짜를 고르면 일차 수가 함께 바뀜
const TripSettings = ({ place }) => {
    const dispatch = useDispatch();
    const { startDate, endDate } = useSelector((state) => state.itinerary);
    return (
        <>
            <Calendar startDate={startDate} endDate={endDate} onChangeDates={(start, end) => dispatch(changeTripDates(start, end))}/>
            <StaySection provider={providerFor(place.region)} center={{ lat: place.lat, lng: place.lon }}/>
        </>
    );
};

// 고른 일차의 출발 시각 → 장소들 → 끝나는 시각 + 안내·정리 버튼
const DayPlan = ({ cityName, route }) => {
    const { left: spots, activeDay } = useSelector((state) => state.add);
    const ends = useActiveDayEnds();
    const timetable = useDayTimetable(spots, route, ends);
    return (
        <div className="left_bottom_ul">
            <DayStartTime hasSpots={spots.length > 0} startPoint={ends.start}/>
            <PlanList spots={spots} timetable={timetable}/>
            <DayEndTime timetable={timetable} endPoint={ends.end}/>
            <DayHints cityName={cityName} activeDay={activeDay} spots={spots}/>
            <div className="plan-buttons"><OptimizeRouteButton activeDay={activeDay} spots={spots}/><ClearDayButton activeDay={activeDay} spots={spots}/></div>
        </div>
    );
};

const LeftControlbar = ({ place, monthList, mobileHidden, route }) => (
    <div className={`LeftControlbar${mobileHidden ? ' is-mobile-hidden' : ''}`}>
        <CityHeading place={place}/>
        <MapPartnerLink/>
        <TripSettings place={place}/>
        <h2 className="LeftControlbar__title">내 일정</h2>
        <DayTabsSection/>
        <DayPlan cityName={place.name} route={route}/>
        <MonthDesc monthList={monthList} cityName={place.name} className="is-mobile-only"/>
    </div>
);

export default LeftControlbar;
