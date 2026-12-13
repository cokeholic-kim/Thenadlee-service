import { dayTimetable, itineraryDayEnds } from './itineraryTimetable';
import { buildSchedule, scheduleSheets } from './scheduleExport';
import { planDayEnds, planDayTimetable } from '../group/planDay';

const hotelRow = { dayNo: 1, name: '바다 호텔', lat: 35.16, lng: 129.16, placeProvider: 'KAKAO', placeId: '1' };
const itinerary = {
    title: '부산 1박 2일', cityName: 'Busan', dayCount: 2, travelMode: 'DRIVING', startDate: '2026-12-24', endDate: '2026-12-25',
    stays: [hotelRow],
    days: [
        { dayNo: 1, startTime: '10:00', items: [{ spotId: 1, spotName: '해운대', lat: 35.158, lon: 129.160, stayMinutes: 60 }] },
        { dayNo: 2, startTime: '09:00', items: [{ spotId: 2, spotName: '광안리', lat: 35.153, lon: 129.118, stayMinutes: 60 }] },
    ],
};

test('일정 응답 stays 로 그날 숙소: 1일차는 숙소로 끝, 2일차는 숙소에서 시작 (stays 없으면 둘 다 null)', () => {
    expect(itineraryDayEnds(itinerary, 0)).toMatchObject({ start: null, end: { spotName: '바다 호텔' } });
    expect(itineraryDayEnds(itinerary, 1)).toMatchObject({ start: { spotName: '바다 호텔' }, end: null });
    expect(itineraryDayEnds({ ...itinerary, stays: undefined }, 1)).toEqual({ start: null, end: null });
});

test('일정표: 숙소 출발·도착 줄이 카드 데이터와 엑셀에 들어감', () => {
    const timetables = itinerary.days.map((day, index) => {
        const ends = itineraryDayEnds(itinerary, index);
        return { ...dayTimetable(day, [], itinerary.travelMode, ends), ends };
    });
    expect(timetables[1].rows[0].travel).not.toBeNull();
    const schedule = buildSchedule(itinerary, timetables);
    expect(schedule.days[0].startStay).toBeNull();
    expect(schedule.days[0].endStay).toMatchObject({ name: '바다 호텔' });
    expect(schedule.days[1].startStay).toEqual({ name: '바다 호텔', time: '09:00' });
    const [sheet] = scheduleSheets(schedule);
    const lodgingRows = sheet.rows.filter((row) => String(row[5]).startsWith('🛏'));
    expect(lodgingRows).toHaveLength(2);
    expect(lodgingRows[1].slice(0, 7)).toEqual(['2일차', '12.25 금', '', '', '09:00', '🛏 바다 호텔', '숙소']);
});

test('숙소 없는 일정표는 지금과 같음', () => {
    const plain = { ...itinerary, stays: [] };
    const timetables = plain.days.map((day, index) => ({ ...dayTimetable(day, [], plain.travelMode, itineraryDayEnds(plain, index)), ends: itineraryDayEnds(plain, index) }));
    const schedule = buildSchedule(plain, timetables);
    expect(scheduleSheets(schedule)[0].rows.some((row) => String(row[5]).startsWith('🛏'))).toBe(false);
});

test('모임 계획 탭: 응답 stays·dayCount 로 숙소 출발 시간표', () => {
    const data = { dayCount: 2, stays: [hotelRow] };
    const day = { dayNo: 2, startTime: '09:00', spots: [{ spotId: 2, lat: 35.153, lon: 129.118, stayMinutes: 60 }] };
    const ends = planDayEnds(data, day);
    expect(ends.start.spotName).toBe('바다 호텔');
    const timetable = planDayTimetable(day, 'DRIVING', ends);
    expect(timetable.rows[0].arrive.text).not.toBe('09:00');
    expect(planDayEnds({}, day)).toEqual({ start: null, end: null });
});
