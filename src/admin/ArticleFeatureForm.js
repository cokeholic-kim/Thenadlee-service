import React, { useState } from 'react';

const toFeatureForm = (data) => ({
    featured: data.featured, order: data.featuredOrder ?? 0, from: data.featuredFrom || '', until: data.featuredUntil || '',
});

// 관리자만: 메인 배너 노출(순서·기간)과 숨기기. 공개 중인 글만 배너에 나옴
const ArticleFeatureForm = ({ data, onSave, onStatus }) => {
    const [form, setForm] = useState(() => toFeatureForm(data));
    const set = (key, value) => setForm({ ...form, [key]: value });
    const hidden = data.status === 'HIDDEN';
    return (
        <section className="admin-section">
            <h2>메인 배너 · 관리자</h2>
            <form className="admin-form" onSubmit={(e) => { e.preventDefault(); onSave({ ...form, order: Number(form.order) || 0 }); }}>
                <label className="admin-check"><input type="checkbox" checked={form.featured} onChange={(e) => set('featured', e.target.checked)} /> 메인 첫 화면 돌아가는 배너에 노출</label>
                <div className="admin-form__row">
                    <label>순서 (작을수록 먼저)<input type="number" min="0" max="999" value={form.order} onChange={(e) => set('order', e.target.value)} /></label>
                    <label>시작일 (비우면 바로)<input type="date" value={form.from} onChange={(e) => set('from', e.target.value)} /></label>
                    <label>끝일 (비우면 계속)<input type="date" value={form.until} onChange={(e) => set('until', e.target.value)} /></label>
                </div>
                <div className="admin-form__actions">
                    <button type="submit" className="admin-button is-primary">배너 설정 저장</button>
                    {data.status !== 'DRAFT' && (
                        <button type="button" className={`admin-button ${hidden ? '' : 'is-danger'}`} onClick={() => onStatus(hidden ? 'PUBLISHED' : 'HIDDEN')}>
                            {hidden ? '다시 공개' : '글 숨기기'}
                        </button>
                    )}
                </div>
            </form>
        </section>
    );
};

export default ArticleFeatureForm;
