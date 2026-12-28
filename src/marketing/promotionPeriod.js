// 배너 노출 기간은 한국 날짜 기준 (보는 사람의 기기 시간대와 상관없이 같은 날 바뀜)
const KOREA_TIME_ZONE = 'Asia/Seoul';

/** 한국 날짜 "YYYY-MM-DD" */
export const koreaDate = (now = new Date()) => {
    const parts = new Intl.DateTimeFormat('en-US', { timeZone: KOREA_TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(now);
    const valueOf = (type) => parts.find((part) => part.type === type).value;
    return `${valueOf('year')}-${valueOf('month')}-${valueOf('day')}`;
};

/** 노출 기간 안의 배너만 (startDate·endDate 는 그날 포함, 없으면 제한 없음) */
export const activePromotions = (promotions, today = koreaDate()) => promotions.filter(
    ({ startDate, endDate }) => (!startDate || startDate <= today) && (!endDate || today <= endDate),
);
