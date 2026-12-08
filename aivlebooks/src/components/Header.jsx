import { Link } from "react-router";
import { useState } from "react";

function Header({ isLogin, onLogout }) {
    const [modal, setModal] = useState(false);
    const [isLoggingOut, setIsLoggingOut] = useState(false);
    const [logoutError, setLogoutError] = useState("");

    async function handleLogout() {
        setIsLoggingOut(true);
        setLogoutError("");

        try {
            await onLogout();
        } catch {
            setLogoutError("로그아웃에 실패했습니다. 다시 시도해 주세요.");
        } finally {
            setIsLoggingOut(false);
        }
    }

    return (
        <header className="sticky top-0 z-50 w-full border-b border-[#eee] bg-white/95 backdrop-blur-md">
            <div className="mx-auto flex h-[76px] w-full max-w-[1024px] items-center justify-between px-4 lg:px-0">

                <Link
                    to="/"
                    className="flex items-center gap-5"
                >
                    <span className="text-[27px] font-semibold tracking-[-0.07em] text-[#222]">
                        aivle<span className="font-light">books</span>
                        <span className="text-[#28b5ad]">.</span>
                    </span>
                </Link>

                <nav
                    className="flex items-center gap-3 hidden sm:flex"
                >
                    <Link
                        to="/books/search"
                        title="도서 검색"
                        className="flex h-[40px] w-[40px] items-center justify-center text-[#555]"
                    >
                        <svg
                            width="21"
                            height="21"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.6"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        >
                            <circle cx="11" cy="11" r="7" />
                            <path d="m20 20-4-4" />
                        </svg>
                    </Link>

                    {/* 도서 등록 */}
                    <Link
                        to="/books/new"
                        className="
                            group flex h-[40px] items-center gap-2
                            border border-[#ddd] px-4
                            text-[13px] font-medium text-[#555]
                            transition-all duration-200
                            hover:border-[#333] hover:bg-[#333]
                            hover:text-white
                        "
                    >
                        <svg
                            width="16"
                            height="16"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        >
                            <path d="M12 20h9" />
                            <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L9 17l-4 1 1-4Z" />
                        </svg>

                        <span>도서 등록</span>
                    </Link>
                    <Link
                        to="/mypage"
                        className="flex h-[40px] items-center px-2 text-[13px] font-medium text-[#555] hover:text-[#111]"
                    >
                        마이페이지
                    </Link>
                    {isLogin ? (
                        <div className="relative">
                            <button
                                type="button"
                                onClick={handleLogout}
                                disabled={isLoggingOut}
                                className="flex h-[40px] cursor-pointer items-center px-2 text-[13px] font-medium text-[#555] hover:text-[#111] disabled:cursor-not-allowed disabled:opacity-60"
                            >
                                {isLoggingOut ? "로그아웃 중..." : "로그아웃"}
                            </button>
                            {logoutError && (
                                <p role="alert" className="absolute top-full right-0 mt-1 w-max max-w-[200px] rounded bg-white p-2 text-xs text-red-700 shadow">
                                    {logoutError}
                                </p>
                            )}
                        </div>
                    ) : (
                        <Link
                            to="/login"
                            className="flex h-[40px] items-center px-2 text-[13px] font-medium text-[#555] hover:text-[#111]"
                        >
                            로그인
                        </Link>
                    )}
                </nav>
                <button type="button" aria-label="메뉴 열기" className="max-sm:flex sm:hidden" onClick={() => setModal(true)}>
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" height="24px" width="24px" fill="#1f1f1f"><path d="M3,18V16H21v2H3Zm0-5V11H21v2H3ZM3,8V6H21V8H3Z" /></svg>
                </button>
                {modal && (
                    <div className="fixed">
                        <div className="flex justify-end fixed inset-0 z-50 w-[100vw] h-[100vh] bg-black/40"  onClick={() => setModal(false)}></div>
                        <ul className="fixed top-0 right-0 z-100 bg-white w-[80vw] h-[100vh] max-w-[200px] py-4">
                            <li>
                                <Link
                                    to="/books/search"
                                    title="도서 검색"
                                    className="flex h-[40px] items-center gap-2 px-4 text-[13px] font-medium text-[#555]"
                                >
                                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" height="24px" width="24px" fill="#1f1f1f"><path d="M19.6,21l-6.3-6.3q-0.75,0.6-1.72,0.95T9.5,16q-2.72,0-4.61-1.89Q3,12.23 3,9.5Q3,6.77 4.89,4.89T9.5,3t4.61,1.89T16,9.5q0,1.1-0.35,2.07T14.7,13.3L21,19.6L19.6,21ZM9.5,14q1.88,0 3.19-1.31T14,9.5T12.69,6.31T9.5,5T6.31,6.31T5,9.5t1.31,3.19T9.5,14Z" /></svg>
                                    <span>도서 검색</span>
                                </Link>
                                <Link
                                    to="/books/new"
                                    className="flex h-[40px] items-center gap-2 px-4 text-[13px] font-medium text-[#555]"
                                >
                                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" height="24px" width="24px" fill="#1f1f1f"><path d="M10.05,21l2-2H22v2H10.05ZM5,19H6.43L16.2,9.23L14.78,7.8L5,17.58V19ZM3,21V16.75L16.2,3.57q0.28-0.28 0.65-0.43T17.63,3q0.4,0 0.76,0.16T19.05,3.6L20.43,5q0.28,0.3 0.43,0.66T21,6.4q0,0.4-0.14,0.76T20.43,7.82L7.25,21H3ZM19,6.4L17.6,5L19,6.4ZM15.48,8.52L14.78,7.8L16.2,9.23l-0.72-0.7Z" /></svg>

                                    <span>도서 등록</span>
                                </Link>
                                <Link
                                    to="/mypage"
                                    className="flex h-[40px] items-center gap-2 px-4 text-[13px] font-medium text-[#555]"
                                >
                                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" height="24px" width="24px" fill="#1f1f1f"><path d="M9.18,10.83Q8,9.65 8,8T9.18,5.18T12,4t2.83,1.18T16,8t-1.17,2.82T12,12T9.18,10.83ZM4,20V17.2q0-0.85 0.44-1.56q0.44-0.71 1.16-1.09q1.55-0.78 3.15-1.16T12,13t3.25,0.39t3.15,1.16q0.72,0.38 1.16,1.09T20,17.2V20H4Zm2-2H18V17.2q0-0.27-0.14-0.5q-0.14-0.22-0.36-0.35q-1.35-0.68-2.72-1.01T12,15T9.23,15.34T6.5,16.35Q6.28,16.48 6.14,16.7Q6,16.93 6,17.2V18Zm7.41-8.59Q14,8.82 14,8T13.41,6.59T12,6T10.59,6.59Q10,7.18 10,8t0.59,1.41T12,10t1.41-0.59ZM12,8Zm0,10Z" /></svg>
                                    <span>마이페이지</span>
                                </Link>
                            </li>
                            <li>
                                {isLogin ? (
                                    <>
                                        <button
                                            type="button"
                                            onClick={handleLogout}
                                            disabled={isLoggingOut}
                                            className="flex h-[40px] w-full cursor-pointer items-center px-4 text-[13px] font-medium text-[#555] hover:text-[#111] disabled:cursor-not-allowed disabled:opacity-60"
                                        >
                                            {isLoggingOut ? "로그아웃 중..." : "로그아웃"}
                                        </button>
                                        {logoutError && <p role="alert" className="px-4 pb-2 text-xs text-red-700">{logoutError}</p>}
                                    </>
                                ) : (
                                    <Link
                                        to="/login"
                                        className="flex h-[40px] w-full items-center px-4 text-[13px] font-medium text-[#555] hover:text-[#111]"
                                    >
                                        로그인
                                    </Link>
                                )}
                            </li>
                        </ul>
                    </div>
                )}
            </div>
        </header>
    )
}
export default Header
