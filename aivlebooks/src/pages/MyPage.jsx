import { useState, useEffect } from 'react';
import GenreSection from '../components/GenreSection';

function MyPage({ myLikes = [] }) {
    const [activeTab, setActiveTab] = useState('likes');
    const [prompts, setPrompts] = useState([]);

    // 모달 상태 (열리자마자 제목·내용 편집 가능) 12/9
    const [selectedPrompt, setSelectedPrompt] = useState(null);
    const [editTitle, setEditTitle] = useState('');
    const [editContent, setEditContent] = useState('');
    const [isSaving, setIsSaving] = useState(false);


    useEffect(() => {
        async function loadPrompts() {
            try {
                const res = await fetch("http://localhost:8080/prompts", {
                    credentials: "include",
                });
                if (!res.ok) throw new Error(`프롬프트 조회 실패 (${res.status})`);
                const data = await res.json();
                setPrompts(data);
            } catch (err) {
                console.error(err);
            }
        }

        loadPrompts();
    }, []);

    // 모달 열기 (기존 제목과 내용을 바로 입력창에 세팅)
    const handleOpenModal = (item) => {
        setSelectedPrompt(item);
        setEditTitle(item.title || '');
        setEditContent(item.content || '');
    };

    // 모달 닫기
    const handleCloseModal = () => {
        if (isSaving) return;
        setSelectedPrompt(null);
    };

    // 수정 저장 (PATCH /prompts/{id})
    const handleSaveEdit = async () => {
        if (!selectedPrompt || !editContent.trim() || isSaving) return;

        setIsSaving(true);
        try {
            const res = await fetch(`http://localhost:8080/prompts/${selectedPrompt.id}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                credentials: "include",
                body: JSON.stringify({
                    title: editTitle.trim(),
                    content: editContent.trim(),
                }),
            });
            if (!res.ok) throw new Error(`프롬프트 수정 실패 (${res.status})`);
            const updated = await res.json();

            setPrompts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
            setSelectedPrompt(null);
        } catch (err) {
            console.error(err);
            alert("프롬프트 수정 중 오류가 발생했습니다.");
        } finally {
            setIsSaving(false);
        }
    };

    // 삭제 (DELETE /prompts/{id})
    const handleDelete = async (id) => {
        if (!window.confirm("이 프롬프트를 삭제하시겠습니까?")) return;
        try {
            const res = await fetch(`http://localhost:8080/prompts/${id}`, {
                method: "DELETE",
                credentials: "include",
            });
            if (!res.ok) throw new Error(`프롬프트 삭제 실패 (${res.status})`);

            setPrompts((prev) => prev.filter((p) => p.id !== id));
            if (selectedPrompt?.id === id) {
                setSelectedPrompt(null);
            }
        } catch (err) {
            console.error(err);
            alert("프롬프트 삭제 중 오류가 발생했습니다.");
        }
    };

    // 변경 사항이 있는지 체크 (변경됐을 때만 저장 버튼 활성화)
    const isModified =
        selectedPrompt &&
        (editTitle.trim() !== (selectedPrompt.title || '') ||
            editContent.trim() !== (selectedPrompt.content || ''));



    return (
        <>
            <nav className="mx-auto w-full max-w-[1024px] px-4 pt-16 lg:px-0">
                <h1 className="mb-10 text-left text-[32px] font-normal leading-[1.4] tracking-[-0.05em] text-[#222] md:text-[38px]">
                    마이페이지
                </h1>
                <ul className="flex gap-8 border-b border-[#eee] text-[15px]">
                    <li>
                        <button
                            type="button"
                            onClick={() => setActiveTab('likes')}
                            className={`border-b-2 pb-3 transition-colors ${
                                activeTab === 'likes'
                                    ? 'border-[#222] font-medium text-[#222]'
                                    : 'border-transparent text-[#999] hover:text-[#222]'
                            }`}
                        >
                            좋아요 표시한 도서
                        </button>
                    </li>
                    <li>
                        <button
                            type="button"
                            onClick={() => setActiveTab('prompts')}
                            className={`border-b-2 pb-3 transition-colors ${
                                activeTab === 'prompts'
                                    ? 'border-[#222] font-medium text-[#222]'
                                    : 'border-transparent text-[#999] hover:text-[#222]'
                            }`}
                        >
                            나만의 프롬프트
                        </button>
                    </li>
                    <li>
                        <button
                            type="button"
                            onClick={() => setActiveTab('read')}
                            className={`border-b-2 pb-3 transition-colors ${
                                activeTab === 'read'
                                    ? 'border-[#222] font-medium text-[#222]'
                                    : 'border-transparent text-[#999] hover:text-[#222]'
                            }`}
                        >
                            읽은 도서
                        </button>
                    </li>
                </ul>
            </nav>

            <div className="min-h-[60vh] w-full pb-24 pt-10">
                {activeTab === 'likes' && (
                    myLikes.length > 0 ? (
                        <GenreSection
                            genre={`좋아요한 도서 (${myLikes.length}권)`}
                            books={myLikes}
                        />
                    ) : (
                        <p className="mx-auto max-w-[1024px] border-y border-[#eee] py-24 text-center text-[19px] tracking-[-0.03em] text-[#444]">
                            아직 좋아요한 도서가 없습니다.
                        </p>
                    )
                )}

                {activeTab === 'prompts' && (
                    <section className="mx-auto max-w-[1024px] px-4 lg:px-0">
                        <h2 className="mb-6 text-[20px] font-medium tracking-[-0.03em] text-[#222]">
                            저장된 프롬프트 ({prompts.length}개)
                        </h2>
                        {prompts.length > 0 ? (
                            <ul className="divide-y divide-[#eee] border-y border-[#eee]">
                                {prompts.map((item) => (
                                    <li
                                        key={item.id}
                                        role="button"
                                        tabIndex={0}
                                        onClick={() => handleOpenModal(item)}
                                        onKeyDown={(e) => {
                                            if (e.key === 'Enter' || e.key === ' ') handleOpenModal(item);
                                        }}
                                        className="cursor-pointer px-2 py-6 transition-colors hover:bg-[#fafafa]"
                                    >
                                        <p className="mb-1.5 text-[16px] font-medium text-[#222]">
                                            {item.title || `프롬프트 #${item.id}`}
                                        </p>
                                        <p className="line-clamp-2 text-[14px] leading-relaxed text-[#555]">
                                            {item.content}
                                        </p>
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <p className="border-y border-[#eee] py-24 text-center text-[19px] tracking-[-0.03em] text-[#444]">
                                아직 저장된 프롬프트가 없습니다.
                            </p>
                        )}
                    </section>
                )}

                {activeTab === 'read' && (
                    <p className="mx-auto max-w-[1024px] border-y border-[#eee] py-24 text-center text-[19px] tracking-[-0.03em] text-[#444]">
                        아직 읽은 도서가 없습니다.
                    </p>
                )}
            </div>

            {/* 프롬프트 상세 및 즉시 수정 모달 */}
            {selectedPrompt && (
                <div
                    className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4"
                    onClick={(e) => {
                        if (e.target === e.currentTarget) handleCloseModal();
                    }}
                >
                    <div className="flex max-h-[85dvh] w-full max-w-lg flex-col gap-5 rounded-2xl bg-white p-6 shadow-xl">
                        <div className="flex items-center justify-between border-b border-[#eee] pb-4">
                            <h3 className="text-[18px] font-medium tracking-[-0.03em] text-[#222]">
                                프롬프트 상세 / 수정
                            </h3>
                            <button
                                type="button"
                                onClick={handleCloseModal}
                                disabled={isSaving}
                                className="text-[14px] text-[#888] hover:text-[#222]"
                            >
                                닫기
                            </button>
                        </div>

                        <div className="flex flex-col gap-4 overflow-y-auto">
                            <label className="flex flex-col gap-1.5">
                                <span className="text-[13px] font-medium text-[#555]">제목</span>
                                <input
                                    type="text"
                                    value={editTitle}
                                    onChange={(e) => setEditTitle(e.target.value)}
                                    placeholder="프롬프트 제목을 입력하세요"
                                    disabled={isSaving}
                                    className="rounded-lg border border-[#ddd] px-3.5 py-2.5 text-[15px] text-[#222] focus:border-[#222] focus:outline-none"
                                />
                            </label>

                            <label className="flex flex-col gap-1.5">
                                <span className="text-[13px] font-medium text-[#555]">프롬프트 내용</span>
                                <textarea
                                    rows={7}
                                    value={editContent}
                                    onChange={(e) => setEditContent(e.target.value)}
                                    placeholder="프롬프트 내용을 입력하세요"
                                    disabled={isSaving}
                                    className="rounded-lg border border-[#ddd] p-3.5 text-[14px] leading-relaxed text-[#333] focus:border-[#222] focus:outline-none"
                                />
                            </label>
                        </div>

                        <div className="flex items-center justify-end gap-2 border-t border-[#eee] pt-4 text-[13px]">
                            <button
                                type="button"
                                onClick={() => handleDelete(selectedPrompt.id)}
                                disabled={isSaving}
                                className="rounded-lg border border-[#ddd] px-3.5 py-2 text-red-600 hover:bg-red-50"
                            >
                                삭제
                            </button>
                            <button
                                type="button"
                                onClick={handleSaveEdit}
                                disabled={!isModified || !editContent.trim() || isSaving}
                                className="rounded-lg bg-[#222] px-4 py-2 text-white transition-opacity disabled:cursor-not-allowed disabled:opacity-40"
                            >
                                {isSaving ? '저장 중...' : '저장'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}

export default MyPage;