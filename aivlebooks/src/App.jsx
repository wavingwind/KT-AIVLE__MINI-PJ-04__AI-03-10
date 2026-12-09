import { useState, useEffect, useCallback } from 'react'
import { Routes, Route, Navigate, useNavigate } from "react-router";
import './App.css'

import Header from "./components/Header"
import Main from "./components/Main"
import Footer from "./components/Footer"
import Button from "./components/Button"
import Search from "./pages/Search";

import BookDetailPage from "./pages/BookDetailPage"
import BookCreatePage from "./pages/BookCreatePage";
import MyPage from "./pages/MyPage"
import Login from "./pages/Login"
import SignUp from "./pages/SignUp"

// 모든 요청에 세션 쿠키(JSESSIONID)를 실어 보낸다
// App과 BookRoute가 같이 쓰므로 컴포넌트 밖에 둔다
function api(path, options = {}) {
  return fetch(`http://localhost:8080${path}`, { credentials: "include", ...options })
}

function App() {
  const [sessionStatus, setSessionStatus] = useState("checking")
  const [username, setUsername] = useState(null)

  // 세션 확인: 서버에 /me를 물어본다 (200 로그인, 401 로그아웃)
  const checkSession = useCallback(async () => {
    let nextStatus
    let nextUsername = null

    try {
      const res = await api("/me")
      if (res.ok) {
        const me = await res.json()
        nextUsername = me.username
        nextStatus = "signin"
      } else if (res.status === 401) {
        nextStatus = "signout"
      } else {
        nextStatus = "error"
      }
    } catch {
      nextStatus = "error" // 서버가 꺼져 있는 등 응답 자체가 없을 때
    }

    setUsername(nextUsername)
    setSessionStatus(nextStatus)
  }, []) //end of useCallBack

  // 회원가입: 성공 { ok: true }, 실패 { ok: false, message } (message는 백엔드가 보낸 문구)
  async function handleSignUp({ id, password }) {
    const res = await api("/signup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: id, password }),
    })

    if (res.ok) return { ok: true }
    // 백엔드가 메시지를 못 보낸 경우(서버 다운 등)에만 기본 문구 사용
    return { ok: false, message: (await getErrorMessage(res)) ?? "회원가입을 완료하지 못했습니다." }
  } //end of handleSignup

  // 로그인: Spring Security formLogin은 form-urlencoded로 받는다 (JSON 아님)
  // 성공 { ok: true }, 실패 { ok: false, message } (message는 백엔드 failureHandler가 보낸 문구)
  async function handleLogin({ id, password }) {
    const res = await api("/login", {
      method: "POST",
      body: new URLSearchParams({ username: id, password }),
    })

    if (!res.ok) {
      return { ok: false, message: (await getErrorMessage(res)) ?? "로그인 중 오류가 발생했습니다." }
    }

    const me = await res.json()
    setUsername(me.username)
    setSessionStatus("signin")
    return { ok: true }
  } //end of handleLogin

  // 다른 API에서 401을 받았을 때(세션 만료, 서버 재시작) 로그아웃 상태로 전환
  // handleLogout에서도 쓰므로 handleLogout보다 위에 선언
  const handleSessionExpired = useCallback(() => {
    setUsername(null)
    setSessionStatus("signout")
  }, 
  []) //end of handleSessionExpired

  async function handleLogout() {
    const res = await api("/logout", { method: "POST" })
    // 401이면 이미 세션이 없는 상태이므로 로그아웃된 것으로 처리
    if (!res.ok && res.status !== 401) throw new Error(`로그아웃 실패 (${res.status})`)

    handleSessionExpired()
  } // end of handleLogout

  const refreshSession = useCallback(() => {
    setSessionStatus("checking")
    checkSession()
  }, [checkSession])

  useEffect(() => {
    function handlePageShow(event) {
      if (event.persisted) refreshSession()
    }

    // checkSession의 setState는 /me 응답을 await한 뒤에 실행되므로 동기 호출이 아님 (lint 오탐)
    // eslint-disable-next-line react-hooks/set-state-in-effect
    checkSession()
    window.addEventListener("pageshow", handlePageShow)
    return () => {
      window.removeEventListener("pageshow", handlePageShow)
    }
  }, [checkSession, refreshSession])

  // 에러 응답 body의 message 필드를 꺼낸다 (백엔드는 { "message": "..." } 형식으로 보냄)
  // message가 없으면 null → 호출한 쪽의 기본 문구 사용
  async function getErrorMessage(res) {
    try {
      const body = await res.json()
      return typeof body?.message === "string" ? body.message : null
    } catch {
      return null
    }
  }

  if (sessionStatus === "checking") {
    return <p role="status" className="mt-20 text-center">로그인 상태를 확인하는 중...</p>
  }

  if (sessionStatus === "error") {
    return (
      <main className="mx-auto mt-20 flex w-fit flex-col items-center gap-4">
        <p role="alert">로그인 상태를 확인하지 못했습니다.</p>
        <Button onClick={refreshSession}>다시 시도</Button>
      </main>
    )
  }

  const isLogin = sessionStatus === "signin"

  return (
    <Routes>
      <Route
        path="/login"
        element={isLogin ? <Navigate to="/" replace /> : <Login onLogin={handleLogin} />}
      />
      <Route
        path="/signup"
        element={isLogin ? <Navigate to="/" replace /> : <SignUp onSignUp={handleSignUp} />}
      />
      <Route
        path="*"
        element={<BookRoute
          isLogin={isLogin}
          username={username}
          onLogout={handleLogout}
          onSessionExpired={handleSessionExpired}
        />}
      />
    </Routes>
  )
}

// 비로그인 사용자도 목록/상세/검색은 볼 수 있고, 등록/수정/삭제/좋아요/마이페이지는 로그인 필요
function BookRoute({ isLogin, username, onLogout, onSessionExpired }) {
  const [bookList, setBookList] = useState([])
  const [likesList, setLikesList] = useState([])
  const [coverCandidatesByBookId, setCoverCandidatesByBookId] = useState(() => new Map())

  const navigate = useNavigate()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  // api() + 401(세션 만료) 처리: 로그아웃 상태로 돌리고 로그인 페이지로 보낸 뒤, 에러를 던져 각 핸들러의 catch로 보낸다
  // navigate(hook)와 onSessionExpired(props)를 써야 해서 BookRoute 안에 둔다
  const request = useCallback(async (path, options) => {
    const res = await api(path, options)
    if (res.status === 401) {
      onSessionExpired()
      navigate("/login")
      throw new Error("로그인이 필요합니다.")
    }
    return res
  }, [onSessionExpired, navigate])

  // 백엔드 좋아요 API가 /likes_list/{userId} 형태라 로그인한 username을 넣는다
  const likesPath = username ? `/likes_list/${encodeURIComponent(username)}` : null

  useEffect(() => {
    async function loadPosts() {
      try {
        const res = await request("/books");
        if (!res.ok) throw new Error(`도서 목록 조회 실패 (${res.status})`)
        const books = await res.json();

        setBookList(books)
      } catch (err) {
        console.error(err)
        setError("useEffect loadPosts")
      } finally {
        setLoading(false)
      }
    }

    loadPosts()
  }
    , [request]
  )

  const handleCoverCandidatesChange = (bookId, candidateUrls) => {
    setCoverCandidatesByBookId(prev => {
      const next = new Map(prev)
      const id = String(bookId)
      if (candidateUrls.length > 1) next.set(id, candidateUrls)
      else next.delete(id)
      return next
    })
  }

  const handleAddBook = async (newBook) => {
    try {
      const res = await request("/books", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...newBook })
      })
      if (!res.ok) throw new Error(`도서 등록 실패 (${res.status})`)
      const saved = await res.json()

      setBookList([...bookList, saved])
      return saved; // 생성된 책의 id 반환
    } catch (err) {
      console.error(err)
      alert("Fail Add Book")
    }
  }

  const handleModifyBook = async (id, modify) => {
    try {
      const res = await request(`/books/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...modify })
      })
      if (!res.ok) throw new Error(`도서 수정 실패 (${res.status})`)
      const updated = await res.json()

      setBookList(prev => prev.map(book => (String(book.id) === String(id) ? updated : book)))
      return updated
    } catch (err) {
      console.error(err)
      alert("Fail Modify Book")
    }
  }

  const handleViewDetails = async (id) => {
    try {
      const res = await request(`/books/${id}`)
      if (!res.ok) {
        throw new Error("도서 정보를 불러오지 못했습니다.");
      }
      return await res.json()
    } catch (err) {
      console.error(err)
      alert("Fail Load Book")
    }
  }

  const handleDeleteBook = async (id) => {
    if (!isLogin) {
      navigate("/login")
      return
    }
    const isConfirmed = window.confirm("정말로 이 도서를 삭제하시겠습니까?");
    if (!isConfirmed) return;
    try {
      const res = await request(`/books/${id}`, {
        method: "DELETE"
      })
      if (!res.ok) throw new Error(`도서 삭제 실패 (${res.status})`)
      setBookList(bookList.filter((book) => String(book.id) !== String(id)))
      handleCoverCandidatesChange(id, [])
      navigate("/");
    } catch (err) {
      console.error(err)
      alert("Fail Delete Book")
    }
  }

  // 좋아요 목록 가져오기
  useEffect(() => {
    if (!likesPath) return // 비로그인이면 좋아요 목록을 불러오지 않음

    async function loadLikes() {
      try {
        const res = await request(likesPath);
        if (!res.ok) throw new Error(`좋아요 목록 조회 실패 (${res.status})`)
        const likes = await res.json();

        setLikesList(likes)
      } catch (err) {
        console.error(err)
      }
    }

    loadLikes()
  }, [request, likesPath])

  // 로그아웃 직후 남아 있는 이전 사용자의 좋아요가 보이지 않도록 비로그인이면 빈 목록
  const likedIds = isLogin ? likesList.map((like) => String(like.bookId)) : []
  const myLikes = bookList.filter((book) => likedIds.includes(String(book.id)))

  //좋아요 토글
  const handleToggleLike = async (bookId) => {
    if (!isLogin) {
      navigate("/login")
      return
    }
    const existing = likesList.find((like) => String(like.bookId) === String(bookId))

    try {
      if (existing) {
        // 이미 눌렀으면 → 취소
        const res = await request(
          `${likesPath}/${bookId}`,
          { method: "DELETE" }
        )
        if (!res.ok) throw new Error(`좋아요 취소 실패 (${res.status})`)
        setLikesList((prev) => prev.filter((like) => like.id !== existing.id))
      } else {
        // 안 눌렀으면 → 추가
        const res = await request(
          `${likesPath}/${bookId}`,
          { method: "POST" }
        )
        if (!res.ok) throw new Error(`좋아요 추가 실패 (${res.status})`)
        const saved = await res.json()
        setLikesList((prev) => [...prev, saved])
      }
    } catch (err) {
      console.error(err)
      alert("Fail Toggle Like")
    }
  }

  // 프롬프트 백엔드 DB 저장 (UI 노출 없이 조용히 저장만 수행)
  const handleSavePrompt = async (content, bookTitle) => { //마이페이지 프롬프트를 위해 추가 12/9
    if (!isLogin || !username || !content?.trim()) return;

    const formattedTitle = bookTitle?.trim() //추가 12/9: 프롬프트 제목에 책 제목 포함
      ? `<${bookTitle.trim()}>의 프롬프트`    //
      : "";                                   //
    try {
      const res = await request("/prompts", {    //ui 노출을 위해 수정 12/9
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: username,
          title: formattedTitle, // 프롬프트 제목에 책 제목 포함
          content: content.trim(),
        }),
      });
      console.log("POST /prompts 응답:", res.status);
    } catch (err) {
      console.error("프롬프트 저장 실패:", err);
    }
  };

  


  return (
    <>
      <Header isLogin={isLogin} onLogout={onLogout} />

      <Routes>
        <Route
          path="/"
          element={
            <>
              {loading ? (
                <p>불러오는 중...</p>
              ) : error ? (
                <p>에러: {error}</p>
              ) : (
                <>
                  <Main bookList={bookList} />
                </>
              )}
            </>
          }
        />

        <Route
          path="/books/create"
          element={
            <main>
              <h1>도서 등록 페이지</h1>
            </main>
          }
        />

        <Route
          path="/books/:id"
          element={<BookDetailPage onViewDetails={handleViewDetails}
            onDeleteBook={handleDeleteBook}
            myLikes={myLikes}
            onToggleLike={handleToggleLike}
          />}
        />

        {bookList.map(book => (
          <Route
            key={book.id}
            path={`/books/${book.id}/update`}
            element={isLogin
              ? <BookCreatePage
                key={book.id}
                editBook={book}
                onModifyBook={handleModifyBook}
                onSavePrompt={handleSavePrompt}//마이페이지 프롬프트를 위해 추가 12/9
                initialCandidateUrls={coverCandidatesByBookId.get(String(book.id))}
                onCoverCandidatesChange={handleCoverCandidatesChange}
              />
              : <Navigate to="/login" replace />}
          />
        ))}

        <Route
          path="/books/new"
          element={isLogin
            ? <BookCreatePage 
                onCreateBook={handleAddBook} 
                onSavePrompt={handleSavePrompt}//마이페이지 프롬프트를 위해 추가 12/9
                onCoverCandidatesChange={handleCoverCandidatesChange} />
            : <Navigate to="/login" replace />}
        />

        <Route
          path="/books/search"
          element={
            <Search
              books={bookList}
              loading={loading}
              error={error}
            />
          }
        />
        <Route
          path="/mypage"
          element={isLogin ? <MyPage myLikes={myLikes} /> : <Navigate to="/login" replace />} />
      </Routes>

      <Footer />
    </>
  )
}

export default App
