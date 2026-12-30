// 메인 화면 홍보 문구·기능 소개·배너 (문구를 바꿀 때는 이 파일만 고치면 됨)

export const HERO = {
    eyebrow: '여행 일정 플래너 · 무료',
    titleLines: ['가고 싶은 곳을 담으면,', '여행 동선이 완성돼요'],
    description: '추천 장소를 지도에 담고 순서만 바꾸면 실제 이동 경로와 시간이 그려져요. 친구와 함께 계획하고, 정산과 여행 앨범까지 한곳에서 끝내세요.',
    // 처음 온 사람은 빈 지도보다 완성된 일정을 보고 "이 일정으로 시작하기"로 고치는 게 쉬움 → 주 버튼은 추천 일정
    primaryLabel: '추천 일정 바로 보기',
    primaryPath: '/explore',
    secondaryLabel: '직접 만들기',
    note: '로그인 없이 바로 · 마음에 드는 일정을 가져와 고쳐 쓰기',
    badges: ['로그인 없이 바로 시작', '국내·해외 추천 장소', '대중교통·자동차·도보 길찾기'],
    image: {
        // 화면이 바뀌면 캡처를 새 파일 이름으로 바꿔야 함 (기기 캐시가 같은 이름의 예전 그림을 계속 보여 줌)
        path: '/imgs/hero-planner-v2.jpg',
        width: 1280,
        height: 760,
        alt: '더 나들이 일정 만들기 화면: 제주 동쪽 해안의 여섯 장소가 자동차 경로로 이어진 지도',
        // 휴대폰(600px 이하)에서는 휴대폰 화면 캡처로 바꿔 보여 줌
        mobilePath: '/imgs/hero-planner-mobile-v2.jpg',
        mobileWidth: 750,
        mobileHeight: 1440,
    },
};

// icon: react-icons/md 의 아이콘 이름 (MainFeatures.js 의 ICONS 와 맞춤)
export const FEATURES = [
    { icon: 'place', title: '추천 장소를 지도에 담기', description: '운영진과 여행자가 추천한 장소를 눌러 담으면 지도에 바로 표시돼요.' },
    { icon: 'route', title: '실제 이동 경로와 시간', description: '대중교통·자동차·도보 경로와 소요 시간을 구간별로 알려 줘요.' },
    { icon: 'calendar', title: '일차별 일정과 날씨', description: '날짜를 고르면 일차별로 나누고, 그달의 여행 팁과 날씨도 함께 보여 줘요.' },
    { icon: 'group', title: '친구와 함께 계획', description: '모임을 만들어 여행지·날짜를 투표로 정하고, 가고 싶은 곳과 준비물을 함께 챙겨요.' },
    { icon: 'money', title: '여행 경비 정산', description: '누가 얼마를 냈는지 적어 두면 누가 누구에게 보낼지 자동으로 계산해요.' },
    { icon: 'album', title: '앨범과 여행 요약 카드', description: '함께 찍은 사진을 모으고, 동선이 담긴 요약 카드를 카카오톡으로 공유해요.' },
];

export const STEPS = [
    { title: '여행지 고르기', description: '국내·해외 여행지 중 떠나고 싶은 곳을 골라요.' },
    { title: '장소 담고 순서 바꾸기', description: '일차별로 장소를 담으면 지도에 실제 이동 경로가 그려져요.' },
    { title: '저장하고 함께 보기', description: '로그인하면 일정을 저장하고, 공개하거나 모임 친구와 나눌 수 있어요.' },
];

/**
 * 지도 화면 왼쪽의 제휴 버튼 (예: 항공권 예약). url 을 넣어야 보이고, 새 창으로 열리며 "광고" 표시
 *   image: /file/imgs 아래 파일 이름, label: 화면 낭독기·이미지 설명
 */
export const MAP_PARTNER = {
    url: '',
    label: '여행이지 항공권 예약',
    image: 'kyowon.png',
};

/**
 * 메인 배너 (위에서부터 차례로 돌아가며 보여 줌)
 *   path: 사이트 안 주소 / url: 외부 주소(새 창)
 *   startDate·endDate (YYYY-MM-DD 한국 날짜, 선택): 이 기간에만 노출 → 계절 기획전·제휴 홍보에 사용
 *   매거진 글 배너(관리자 지정)가 먼저 나오고 그 뒤에 이어짐. 모두 합쳐 5장 이하로 유지 (많으면 뒤쪽은 거의 보이지 않음)
 *   theme: 배경색(navy·orange·teal·purple) 또는 photo(image 사진을 배경으로, imageCredit 에 출처)
 *   sponsored: true 이면 "광고" 표시 + 검색엔진에 광고 링크로 알림 (항공권·관광 홍보 등 제휴 배너)
 */
export const PROMOTIONS = [
    {
        id: 'new-year-sunrise', theme: 'navy', label: '새해 해돋이', endDate: '2027-01-01',
        title: '새해 첫 해돋이, 정동진 새벽 동선부터 짜 두세요',
        description: '안목해변 커피거리와 초당순두부, 다음 날 정동진 해돋이까지. 강릉 1박 2일 코스를 그대로 가져가 고쳐 쓰세요.',
        linkLabel: '강릉 해돋이 코스 보기', path: '/articles/5',
    },
    {
        id: 'winter-theme', theme: 'photo', label: '겨울 여행지', startDate: '2027-01-02', endDate: '2027-02-28',
        title: '이번 겨울 어디 갈까? 눈꽃·스키·온천 모아 보기',
        description: '평창과 무주 눈꽃, 속초와 부산 온천, 제주 동백까지. 1박 2일 코스를 골라 그대로 가져가 고쳐 쓰세요.',
        linkLabel: '겨울 여행지 모아 보기', path: '/themes/winter',
        image: 'https://tong.visitkorea.or.kr/cms/resource_photo/15/3477115_image2_1.jpg', imageCredit: '한국관광공사 (공공누리)',
    },
    {
        id: 'settle', theme: 'orange', label: '정산 계산기',
        title: '여행 경비, 로그인 없이 바로 나눠요',
        description: '쓴 돈만 적으면 누가 누구에게 얼마를 보낼지 바로 계산돼요. 해외에서 쓴 돈도 원화로 함께 정산하고 카카오톡으로 보내세요.',
        linkLabel: '바로 계산하기', path: '/settle',
    },
    // 봄부터 다시 노출. 서울 공개 일정 모음: 외국인(한국 문화 체험) / 국내(서울 근교 당일치기)
    {
        id: 'seoul-culture', theme: 'navy', label: 'Seoul · 서울 여행', startDate: '2027-03-01',
        title: '한복 입고 고궁 산책부터 시장 먹방까지, 서울 문화 체험 일정',
        description: 'Korean culture trips in Seoul — palaces in hanbok, hanok alleys and street food. 바로 가져가서 내 일정으로 고쳐 쓰세요.',
        linkLabel: '서울 일정 보기 · See itineraries', path: '/explore?city=Seoul',
    },
    {
        id: 'seoul-daytrip', theme: 'teal', label: '서울 근교', startDate: '2027-03-01',
        title: '이번 주말 어디 가지? 서울 근교 당일치기 코스',
        description: '가평·양평·파주·수원까지, 차로 1~2시간 거리 명소를 하루 동선으로 묶었어요. "이 일정으로 시작하기"로 바로 내 일정에.',
        linkLabel: '근교 코스 보기', path: '/explore?city=Seoul',
    },
];
