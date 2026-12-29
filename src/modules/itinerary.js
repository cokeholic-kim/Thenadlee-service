// 지도 화면에서 편집 중인 일정의 기본 정보 (일차별 장소는 add 모듈)
import { DEFAULT_TRAVEL_MODE } from '../route/travelModes';
import { countTripDays } from '../itinerary/tripDates';
import { setDayCount } from './add';
import { nightCount, normalizeStays, resizeStays } from '../itinerary/dayEnds';

// 1. 액션 타입
const SET_TRAVEL_MODE = 'itinerary/SET_TRAVEL_MODE';
const SET_TRIP_DATES = 'itinerary/SET_TRIP_DATES';
const SET_INFO = 'itinerary/SET_INFO';
const RESET = 'itinerary/RESET';
const SET_DAY_START_TIME = 'itinerary/SET_DAY_START_TIME';
const SET_STAY_MINUTES = 'itinerary/SET_STAY_MINUTES';
const SET_STAYS = 'itinerary/SET_STAYS';

// 2. 액션 생성 함수
export const setTravelMode = (travelMode) => ({ type: SET_TRAVEL_MODE, travelMode });
export const setItineraryInfo = (info) => ({ type: SET_INFO, info });
export const resetItinerary = (travelMode = DEFAULT_TRAVEL_MODE) => ({ type: RESET, travelMode });
export const setDayStartTime = (dayIndex, time) => ({ type: SET_DAY_START_TIME, dayIndex, time }); // 시간표: 일차별 출발 시각
export const setStayMinutes = (spotId, minutes) => ({ type: SET_STAY_MINUTES, spotId, minutes }); // 시간표: 장소별 머무는 시간
const setTripDates = (startDate, endDate) => ({ type: SET_TRIP_DATES, startDate, endDate });
export const setStays = (stays) => ({ type: SET_STAYS, stays }); // 숙소: 일차별 전체 교체 (지우기·되돌리기)

const nightsOf = (getState) => nightCount(getState().add.days.length);

// 여행 전체 숙소 1곳: 모든 밤에 같은 숙소
export const setTripStay = (stay) => (dispatch, getState) => dispatch(setStays(Array(nightsOf(getState)).fill(stay)));

// 그 일차 밤 숙소만 바꿈 (날마다 숙소가 다른 여행)
export const setNightStay = (dayIndex, stay) => (dispatch, getState) => {
    const stays = normalizeStays(getState().itinerary.stays, nightsOf(getState));
    stays[dayIndex] = stay;
    dispatch(setStays(stays));
};

// 여행 기간이 바뀌면 일차 수도 함께 맞춤 (숙소 1곳이면 늘어난 밤에도 같은 숙소)
export const changeTripDates = (startDate, endDate) => (dispatch, getState) => {
    dispatch(setTripDates(startDate, endDate));
    dispatch(setDayCount(countTripDays(startDate, endDate)));
    dispatch(setStays(resizeStays(getState().itinerary.stays, nightsOf(getState))));
};

// 3. 초기값 (id 가 없으면 아직 저장하지 않은 새 일정)
const initialState = {
    id: null,
    title: '',
    description: '',
    visibility: 'PRIVATE',
    isOwner: true,
    authorNickName: '',
    startDate: null,
    endDate: null,
    travelMode: DEFAULT_TRAVEL_MODE,
    // 시간표 (비어 있으면 기본 출발 10:00·머무는 시간 1시간). 머무는 시간은 장소 번호별 (한 일정에 같은 장소는 한 번만)
    dayStartTimes: [],
    stayMinutes: {},
    // 숙소: [n] = n일차(0부터) 일정이 끝나고 자는 곳 (itinerary/dayEnds.js). 작성자·모임 멤버만 보고, 남의 일정을 가져가면 비움
    stays: []
};

const withDayStartTime = (state, dayIndex, time) => {
    const dayStartTimes = [...state.dayStartTimes];
    dayStartTimes[dayIndex] = time || null;
    return { ...state, dayStartTimes };
};

// 4. 리듀서
export default function itinerary(state = initialState, action) {
    switch (action.type) {
        case SET_TRAVEL_MODE:
            return { ...state, travelMode: action.travelMode };
        case SET_TRIP_DATES:
            return { ...state, startDate: action.startDate, endDate: action.endDate };
        case SET_INFO:
            return { ...state, ...action.info };
        case SET_DAY_START_TIME:
            return withDayStartTime(state, action.dayIndex, action.time);
        case SET_STAY_MINUTES:
            return { ...state, stayMinutes: { ...state.stayMinutes, [action.spotId]: action.minutes } };
        case SET_STAYS:
            return { ...state, stays: action.stays };
        case RESET:
            return { ...initialState, travelMode: action.travelMode };
        default:
            return state;
    }
}
