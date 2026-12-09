import { useState, useEffect } from 'react';
import GenreSection from '../components/GenreSection';

function MyPage({ myLikes = [] }) {
    const [activeTab, setActiveTab] = useState('likes');
    const [prompts, setPrompts] = useState([]);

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
                                    <li key={item.id} className="py-6">
                                        <p className="mb-1.5 text-[16px] font-medium text-[#222]">
                                            {item.title || `프롬프트 #${item.id}`}
                                        </p>
                                        <p className="whitespace-pre-wrap text-[14px] leading-relaxed text-[#555]">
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
        </>
    );
}

export default MyPage;