import axios from 'axios';
import { API_URL } from '../config/apiurl';

// 여행자 공유 API (추천장소 등록, 공개 일정 좋아요, 신고, 사진 업로드). 응답 공통 형식에서 body 만 반환
const unwrap = (response) => response.data.body;

export const fetchSpots = (cityName) =>
    axios.get(`${API_URL}/place/spot/${cityName}`).then(unwrap);

export const createSpot = (cityName, form) =>
    axios.post(`${API_URL}/cities/${cityName}/spots`, form).then(unwrap);

export const updateSpot = (spotId, form) =>
    axios.post(`${API_URL}/spots/${spotId}`, form).then(unwrap);

export const deleteSpot = (spotId) =>
    axios.post(`${API_URL}/spots/${spotId}/delete`).then(unwrap);

export const fetchMySpots = () =>
    axios.get(`${API_URL}/spots/mine`).then(unwrap);

// 장소 상세의 영상·블로그 후기·인스타그램 해시태그 링크 (서버가 카카오 검색 결과를 캐시해서 돌려줌)
export const fetchSpotMedia = (spotId) =>
    axios.get(`${API_URL}/spots/${spotId}/media`).then(unwrap);

// 도시 화면 인기 여행 영상 + 그달(1~12) 축제·행사 영상
export const fetchCityMedia = (cityName, month) =>
    axios.get(`${API_URL}/cities/${encodeURIComponent(cityName)}/media`, { params: { month } }).then(unwrap);

// 내가 등록한 추천 장소에 내 SNS 게시물 링크 붙이기·지우기 (등록자 본인만)
export const addSpotLink = (spotId, url) =>
    axios.post(`${API_URL}/spots/${spotId}/links`, { url }).then(unwrap);

export const removeSpotLink = (spotId, linkId) =>
    axios.post(`${API_URL}/spots/${spotId}/links/${linkId}/delete`).then(unwrap);

export const fetchCityItineraries = (cityName) =>
    axios.get(`${API_URL}/cities/${cityName}/itineraries`).then(unwrap);

export const changeItineraryLike = (itineraryId, liked) =>
    axios.post(`${API_URL}/itineraries/${itineraryId}/like`, { liked }).then(unwrap);

export const sendReport = (report) =>
    axios.post(`${API_URL}/reports`, report).then(unwrap);

export const uploadPhoto = (file) => {
    const formData = new FormData();
    formData.append('image', file);
    return axios.post(`${API_URL}/uploads`, formData).then(unwrap);
};

// 공개 일정 좋아요 수·댓글 → { likeCount, liked, canLike, canComment, isPublic, comments }
export const fetchItineraryReactions = (itineraryId) =>
    axios.get(`${API_URL}/itineraries/${itineraryId}/reactions`).then(unwrap);

export const addItineraryComment = (itineraryId, content) =>
    axios.post(`${API_URL}/itineraries/${itineraryId}/comments`, { content }).then(unwrap);

export const deleteItineraryComment = (itineraryId, commentId) =>
    axios.post(`${API_URL}/itineraries/${itineraryId}/comments/${commentId}/delete`).then(unwrap);

// 공개 일정 둘러보기 → { items, page, hasMore }. params: { city, days: '1'|'2-3'|'4+', sort: 'popular'|'recent', page }
export const fetchExplore = (params) =>
    axios.get(`${API_URL}/explore/itineraries`, { params }).then(unwrap);

// 해시태그: 입력 추천(누구나), 장소에 달기·빼기(로그인). 달기·빼기는 바뀐 뒤 그 장소의 태그 목록을 돌려줌
export const fetchTagSuggestions = (query) =>
    axios.get(`${API_URL}/tags`, { params: { q: query } }).then(unwrap);

export const addSpotTag = (spotId, name) =>
    axios.post(`${API_URL}/spots/${spotId}/tags`, { name }).then(unwrap);

export const removeSpotTag = (spotId, tagKey) =>
    axios.post(`${API_URL}/spots/${spotId}/tags/${encodeURIComponent(tagKey)}/delete`).then(unwrap);

// 지도에서 찾은 장소(추천 장소에 없는 곳)를 일정에 담기 → 담을 장소 { id, spotName, lat, lon, source: 'PLACE', placeProvider, placeId }
export const addExternalPlace = (cityName, place) =>
    axios.post(`${API_URL}/cities/${cityName}/places`, place).then(unwrap);

// 공유 링크로 받은 일정의 장소 (추천 목록에 없는 지도 장소 포함, 그 여행지의 볼 수 있는 장소만)
export const lookupPlanSpots = (cityName, ids) =>
    axios.get(`${API_URL}/cities/${cityName}/spots/lookup`, { params: { ids: ids.join(',') } }).then(unwrap);
