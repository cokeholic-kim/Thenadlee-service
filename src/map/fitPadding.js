// 여러 장소에 맞춰 지도를 옮길 때 가장자리 여백(px)
const DEFAULT_PADDING = { top: 60, right: 60, bottom: 60, left: 60 };
// 휴대폰은 지도 위를 도구 줄·검색창이, 아래를 경로 패널이 덮으므로 그만큼 비움
const MOBILE_MAP_PADDING = { top: 130, right: 50, bottom: 95, left: 50 };
const MOBILE_QUERY = '(max-width: 600px)';
// 지도를 낮게 줄여도 장소를 그릴 자리가 남도록, 위아래 여백은 지도 높이의 이 비율까지만
const MAX_VERTICAL_RATIO = 0.7;

const limitVertical = (padding, height) => {
    const scale = Math.min(1, (height * MAX_VERTICAL_RATIO) / (padding.top + padding.bottom));
    return { ...padding, top: padding.top * scale, bottom: padding.bottom * scale };
};

// 도구·경로 패널이 덮는 지도(일정 짜는 화면)에서만 휴대폰 여백을 씀
export const fitPaddingOf = (mapElement) => {
    const covered = Boolean(mapElement?.closest('.map-area__map'));
    if (!covered || !window.matchMedia(MOBILE_QUERY).matches) return DEFAULT_PADDING;
    return limitVertical(MOBILE_MAP_PADDING, mapElement.clientHeight);
};
