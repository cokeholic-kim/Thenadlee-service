import React, { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { Link, useNavigate, useParams } from 'react-router-dom';
import AdminLayout from './AdminLayout';
import ArticleBlockEditor from './ArticleBlockEditor';
import ArticleFeatureForm from './ArticleFeatureForm';
import ImageUploadField from './ImageUploadField';
import { adminApi } from '../api/adminApi';
import { getApiErrorMessage } from '../util/apiError';
import { confirmDialog, toast, toastError } from '../ui/feedback';
import { isAdmin } from './roles';
import { ARTICLE_LIMITS, STATUS_LABELS, emptyArticleForm, findBlockProblem, toArticleForm, toArticlePayload } from './articleBlocks';

// 편집할 글(새 글이면 null)과 고를 수 있는 여행지(에디터는 담당 여행지만)
const useArticleSource = (id) => {
    const [data, setData] = useState(id === 'new' ? null : undefined);
    const [cities, setCities] = useState(null);
    useEffect(() => {
        adminApi.listCities().then(setCities).catch((error) => toastError(getApiErrorMessage(error)));
        if (id !== 'new') adminApi.getArticle(id).then(setData).catch((error) => { setData(null); toastError(getApiErrorMessage(error)); });
    }, [id]);
    return { data, setData, cities };
};

const run = async (action, message) => {
    try {
        const result = await action();
        if (message) toast(message);
        return result;
    } catch (error) {
        toastError(getApiErrorMessage(error));
        return null;
    }
};

const BasicFields = ({ form, set, cities }) => (
    <>
        <label>여행지 (글 목록·관련 글을 이 여행지로 묶어요)
            <select value={form.cityName} onChange={(e) => set('cityName', e.target.value)} required>
                <option value="">고르기</option>
                {cities.map((city) => <option key={city.id} value={city.name}>{city.displayName || city.name}</option>)}
            </select>
        </label>
        <label>제목 <small>{form.title.length} / {ARTICLE_LIMITS.titleMax}자</small>
            <input value={form.title} maxLength={ARTICLE_LIMITS.titleMax} placeholder="예: 뚜벅이를 위한 제주 버스 여행" onChange={(e) => set('title', e.target.value)} required />
        </label>
        <label>요약 (목록·검색 결과·카카오톡 미리보기) <small>{form.summary.length} / {ARTICLE_LIMITS.summaryMax}자</small>
            <textarea rows="2" value={form.summary} maxLength={ARTICLE_LIMITS.summaryMax} onChange={(e) => set('summary', e.target.value)} />
        </label>
        <ImageUploadField id="article-cover" label="표지 사진 (직접 올린 사진만)" value={form.coverImageUrl} onChange={(url) => set('coverImageUrl', url)} />
    </>
);

const StatusActions = ({ data, onPublish, onDelete }) => (
    <>
        <span className="admin-badge">{STATUS_LABELS[data.status]}</span>
        {data.status !== 'HIDDEN' && (
            <button type="button" className="admin-button" onClick={() => onPublish(data.status !== 'PUBLISHED')}>
                {data.status === 'PUBLISHED' ? '임시 저장으로 돌리기' : '공개하기'}
            </button>
        )}
        <Link className="admin-button" to={`/articles/${data.article.id}`} target="_blank">미리 보기</Link>
        <button type="button" className="admin-button is-danger" onClick={onDelete}>지우기</button>
    </>
);

const ArticleForm = ({ data, cities, onSave, onPublish, onDelete }) => {
    const [form, setForm] = useState(() => (data ? toArticleForm(data) : emptyArticleForm(cities.length === 1 ? cities[0].name : '')));
    // value 가 함수면 이전 값으로 계산 (블록 버튼을 연달아 눌러도 앞의 변경이 덮이지 않게)
    const set = (key, value) => setForm((prev) => ({ ...prev, [key]: typeof value === 'function' ? value(prev[key]) : value }));
    // 빈 블록이 있으면 알리고 null
    const payload = () => {
        const problem = findBlockProblem(form.blocks);
        if (problem) toastError(problem);
        return problem ? null : toArticlePayload(form);
    };
    const submit = (e) => { e.preventDefault(); const body = payload(); if (body) onSave(body); };
    const publish = (value) => { const body = payload(); if (body) onPublish(body, value); };
    return (
        <form className="admin-form admin-article-form" onSubmit={submit}>
            <BasicFields form={form} set={set} cities={cities} />
            <div className="admin-form__group"><strong>본문</strong>
                <ArticleBlockEditor blocks={form.blocks} cityName={form.cityName} onChange={(blocks) => set('blocks', blocks)} />
            </div>
            <div className="admin-form__actions">
                <button type="submit" className="admin-button is-primary">{data ? '저장' : '임시 저장'}</button>
                {data && <StatusActions data={data} onPublish={publish} onDelete={onDelete} />}
            </div>
        </form>
    );
};

const useArticleActions = (id, setData) => {
    const navigate = useNavigate();
    return {
        save: async (payload) => {
            const saved = await run(() => (id === 'new' ? adminApi.createArticle(payload) : adminApi.updateArticle(id, payload)), '저장했어요.');
            if (saved && id === 'new') navigate(`/admin/articles/${saved.article.id}`, { replace: true });
            else if (saved) setData(saved);
        },
        // 고친 내용을 먼저 저장하고 공개 상태를 바꿈 (저장 안 한 내용이 빠진 채 공개되지 않게)
        publish: async (payload, publish) => {
            if (!await run(() => adminApi.updateArticle(id, payload))) return;
            const saved = await run(() => adminApi.publishArticle(id, publish), publish ? '저장하고 공개했어요.' : '임시 저장으로 돌렸어요.');
            if (saved) setData(saved);
        },
        remove: async () => {
            if (!await confirmDialog('이 글을 지울까요? 되돌릴 수 없어요.', { title: '글 지우기', confirmLabel: '지우기' })) return;
            if (await run(() => adminApi.deleteArticle(id), '글을 지웠어요.')) navigate('/admin/articles', { replace: true });
        },
    };
};

// 관리자만: 메인 배너 설정·숨기기
const adminArticleActions = (id, setData) => ({
    feature: async (form) => { const saved = await run(() => adminApi.featureArticle(id, form), '배너 설정을 저장했어요.'); if (saved) setData(saved); },
    status: async (status) => { const saved = await run(() => adminApi.changeArticleStatus(id, status), status === 'HIDDEN' ? '숨겼어요.' : '다시 공개했어요.'); if (saved) setData(saved); },
});

const ArticleEditPanel = () => {
    const { id } = useParams();
    const admin = isAdmin(useSelector((state) => state.logincheck.user?.role));
    const { data, setData, cities } = useArticleSource(id);
    const actions = useArticleActions(id, setData);
    if (data === undefined || cities === null) return <p>불러오는 중…</p>;
    if (data === null && id !== 'new') return <p>글을 찾을 수 없어요. <Link to="/admin/articles">목록으로</Link></p>;
    return (
        <>
            <p className="admin__hint"><Link to="/admin/articles">← 글 목록</Link> · 저장하면 임시 저장 상태이고, "공개하기"를 눌러야 매거진에 보여요.</p>
            <ArticleForm key={data?.article.id || 'new'} data={data} cities={cities} onSave={actions.save} onPublish={actions.publish} onDelete={actions.remove} />
            {admin && data && <ArticleFeatureForm key={`f-${data.updatedAt}`} data={data} onSave={adminArticleActions(id, setData).feature} onStatus={adminArticleActions(id, setData).status} />}
        </>
    );
};

// 에디터: 매거진 글 쓰기·고치기 (/admin/articles/new, /admin/articles/:id)
const AdminArticleEdit = () => <AdminLayout title="매거진 글 쓰기"><ArticleEditPanel /></AdminLayout>;

export default AdminArticleEdit;
