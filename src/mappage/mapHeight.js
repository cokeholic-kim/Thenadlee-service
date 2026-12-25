// 휴대폰 지도 높이(화면 높이에 대한 %, vh). 고른 높이는 그 기기에만 저장
//   이보다 낮으면 지도 위 검색창과 경로 패널이 장소를 가림
export const MAP_HEIGHT = { DEFAULT: 50, MIN: 40, MAX: 70 };
const STORAGE_KEY = 'thenadlee.mapHeight';

export const clampMapHeight = (value) => Math.min(MAP_HEIGHT.MAX, Math.max(MAP_HEIGHT.MIN, Math.round(value)));

export const readMapHeight = () => {
    try {
        const saved = Number(window.localStorage.getItem(STORAGE_KEY));
        return saved ? clampMapHeight(saved) : MAP_HEIGHT.DEFAULT;
    } catch (error) {
        return MAP_HEIGHT.DEFAULT;
    }
};

export const saveMapHeight = (value) => {
    try { window.localStorage.setItem(STORAGE_KEY, String(value)); } catch (error) { /* 사생활 보호 모드 등: 이번에만 적용 */ }
};

// 끈 거리(px)를 vh 로 바꿈: 주소창이 접히고 펴져도 맞도록 지금 지도 높이(px)와의 비율로 계산
export const draggedMapHeight = ({ startHeight, startPx }, movedPx) => clampMapHeight(startHeight * (1 + movedPx / startPx));

// 누르면: 기본보다 크게 보고 있으면 기본으로, 아니면 가장 크게
export const toggledMapHeight = (height) => (height > MAP_HEIGHT.DEFAULT ? MAP_HEIGHT.DEFAULT : MAP_HEIGHT.MAX);
