import axios from 'axios';
import { API_URL } from '../config/apiurl';

// 나들이 매거진 공개 API (누구나). 응답 공통 형식에서 body 만 반환
const unwrap = (response) => response.data.body;

// 글 목록 → { items, page, hasMore }. params: { city, page }
export const fetchArticles = (params) => axios.get(`${API_URL}/articles`, { params }).then(unwrap);

// 메인 배너에 걸린 글 (관리자가 노출·기간 지정)
export const fetchFeaturedArticles = () => axios.get(`${API_URL}/articles/featured`).then(unwrap);

// 글 페이지 { article, status, updatedAt, canEdit, blocks, related } (/articles/{id} 는 검색엔진용 HTML 주소라 /detail)
export const fetchArticle = (id) => axios.get(`${API_URL}/articles/${id}/detail`).then(unwrap);
