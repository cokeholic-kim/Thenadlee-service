import React from 'react';
import { DEFAULT_START_TIME, formatStay, travelModeLabel } from '../itinerary/timetable';
import TransitLink from '../route/TransitLink';

const clockText = (clock) => `${clock.text}${clock.nextDay ? '(+1)' : ''}`;

const TravelLine = ({ travel }) => (travel
    ? <p className="day-timetable__travel">↓ {travelModeLabel(travel.mode)} {travel.estimated ? '약 ' : ''}{formatStay(travel.minutes)} <TransitLink link={travel.transitLink} /></p> : null);

// 숙소 줄 (작성자 본인에게만 숙소가 있음): 숙소에서 나서는 시각 / 숙소 도착 시각
const StayLine = ({ point, label, clock }) => (
    <div className="day-timetable__row is-lodging">
        <span className="day-timetable__clock">{clock}</span>
        <strong>🛏 {point.spotName}</strong>
        <span className="day-timetable__stay">{label}</span>
    </div>
);

// 일정 페이지 지도 아래 그날 시간표 (도착–출발, 머무는 시간, 다음 장소까지 이동)
const DayTimetableList = ({ items, timetable, startTime, ends = {} }) => (
    <ol className="day-timetable" aria-label="시간표">
        {ends.start && timetable.rows.length > 0 && <li><StayLine point={ends.start} label="출발" clock={startTime || DEFAULT_START_TIME} /></li>}
        {timetable.rows.map((row, index) => (
            <li key={row.id}>
                <TravelLine travel={row.travel} />
                <div className="day-timetable__row">
                    <span className="day-timetable__clock">{clockText(row.arrive)}–{clockText(row.leave)}</span>
                    <strong>{items[index].spotName}</strong>
                    <span className="day-timetable__stay">{formatStay(row.stay)}</span>
                </div>
            </li>
        ))}
        {ends.end && timetable.rows.length > 0 && (
            <li><TravelLine travel={timetable.endTravel} /><StayLine point={ends.end} label="도착" clock={clockText(timetable.end)} /></li>
        )}
    </ol>
);

export default DayTimetableList;
