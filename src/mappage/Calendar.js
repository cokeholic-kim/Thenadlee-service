import React, { useEffect, useState } from "react";
import DatePicker from "react-datepicker";
import {ko} from "date-fns/esm/locale";
import './Calendar.scss'
import "react-datepicker/dist/react-datepicker.css";
import { countTripDays, dateWithWeekday, formatDate, parseDate } from "../itinerary/tripDates";

const PANEL_ID = 'trip-dates-calendar';

const TripLabel = ({ startDate, endDate }) => (
  <span className="trip-dates__label">
    <span>{dateWithWeekday(startDate)} – {dateWithWeekday(endDate)}</span>
    <span className="trip-dates__days">{countTripDays(startDate, endDate)}일</span>
  </span>
);

// 출발일만 고른 중간 상태는 달력에만 반영하고, 도착일까지 고르면 일정에 반영
const useDateRange = (startDate, endDate, onComplete) => {
  const [range, setRange] = useState([parseDate(startDate), parseDate(endDate)]);
  // 저장된 일정을 불러오면 그 기간이 달력에 표시됨
  useEffect(() => {
    setRange([parseDate(startDate), parseDate(endDate)]);
  }, [startDate, endDate]);
  const onChange = ([start, end]) => {
    setRange([start, end]);
    if (start && end) onComplete(formatDate(start), formatDate(end));
  };
  return { range, onChange };
};

const RangePicker = ({ range, onChange }) => (
  <div id={PANEL_ID}>
    <p className="trip-dates__hint" role="status">{range[0] && !range[1] ? '도착일을 눌러 주세요' : '출발일과 도착일을 차례로 눌러 주세요'}</p>
    <DatePicker selected={range[0]} onChange={onChange} startDate={range[0]} endDate={range[1]} minDate={new Date()} locale={ko} selectsRange inline/>
  </div>
);

// 여행 날짜: 평소에는 한 줄, 누르면 달력이 펼쳐지고 도착일까지 고르면 다시 접힘
const Calendar = ({ startDate, endDate, onChangeDates }) => {
  const [open, setOpen] = useState(false);
  const { range, onChange } = useDateRange(startDate, endDate, (start, end) => { onChangeDates(start, end); setOpen(false); });
  const chosen = Boolean(startDate && endDate);
  return (
    <section className="trip-dates" aria-label="여행 날짜">
      <button type="button" className="trip-dates__toggle" aria-expanded={open} aria-controls={PANEL_ID} onClick={() => setOpen(!open)}>
        {chosen ? <TripLabel startDate={startDate} endDate={endDate}/> : <span>여행 날짜 정하기</span>}
        <span className="trip-dates__action">{open ? '닫기' : chosen ? '바꾸기' : '달력 열기'}</span>
      </button>
      {open && <RangePicker range={range} onChange={onChange}/>}
    </section>
  );
};

export default Calendar;
