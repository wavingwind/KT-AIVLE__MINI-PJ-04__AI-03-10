import { useState, useEffect, useCallback, useRef } from 'react'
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

const apiUrl = import.meta.env.VITE_API_URL;
const userId = "guest" //임시 id (백엔드가 시작할 때 만드는 guest 사용자)
const sessionKey = "isLogin"

function getAccountKey(id) {
  return `aivlebooks.demoAccount.${id}`
}

async function getPasswordHash(password, salt) {
  const passwordKey = await crypto.subtle.importKey(
    "raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]
  )
  const hash = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt, iterations: 600000, hash: "SHA-256" },
    passwordKey,
    256
  )

  return btoa(String.fromCharCode(...new Uint8Array(hash)))
}

async function getSession() {
  return sessionStorage.getItem(sessionKey) === "true"
}

async function handleSignUp({ id, password }) {
  if (id === "guest") return false

  const key = getAccountKey(id)
  const salt = crypto.getRandomValues(new Uint8Array(16))
  const hash = await getPasswordHash(password, salt)

  function saveAccount() {
    if (localStorage.getItem(key) !== null) return false

    localStorage.setItem(key, JSON.stringify({ salt: Array.from(salt), hash }))
    return true
  }

  if (navigator.locks) return navigator.locks.request(key, saveAccount)
  return saveAccount()
}

function App() {
  const [sessionStatus, setSessionStatus] = useState("checking")
  const sessionRequestId = useRef(0)

  const checkSession = useCallback(async () => {
    const requestId = ++sessionRequestId.current
    let nextStatus

    try {
      const isLogin = await getSession()
      nextStatus = isLogin ? "signin" : "signout"
    } catch {
      nextStatus = "error"
    }

    if (requestId === sessionRequestId.current) setSessionStatus(nextStatus)
  }, [])

  const refreshSession = useCallback(() => {
    setSessionStatus("checking")
    checkSession()
  }, [checkSession])

  useEffect(() => {
    function handlePageShow(event) {
      if (event.persisted) refreshSession()
    }

    checkSession()
    window.addEventListener("pageshow", handlePageShow)
    return () => {
      sessionRequestId.current += 1
      window.removeEventListener("pageshow", handlePageShow)
    }
  }, [checkSession, refreshSession])

  async function handleLogin({ id, password }) {
    if (id === "guest") {
      if (password !== "guest") return false
    } else {
      const savedAccount = localStorage.getItem(getAccountKey(id))
      if (savedAccount === null) return false

      const { salt, hash } = JSON.parse(savedAccount)
      const passwordHash = await getPasswordHash(password, new Uint8Array(salt))
      if (passwordHash !== hash) return false
    }

    sessionStorage.setItem(sessionKey, "true")
    sessionRequestId.current += 1
    setSessionStatus("signin")
    return true
  }

  async function handleLogout() {
    sessionStorage.removeItem(sessionKey)
    sessionRequestId.current += 1
    setSessionStatus("signout")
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
        element={isLogin ? <BookRoute onLogout={handleLogout} /> : <Navigate to="/login" replace />}
      />
    </Routes>
  )
}

function BookRoute({ onLogout }) {
  const [bookList, setBookList] = useState([])
  const [likesList, setLikesList] = useState([])

  const navigate = useNavigate()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")


  useEffect(() => {
    async function loadPosts() {
      try {
        const res = await fetch(`${apiUrl}/books`);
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
    , []
  )

  const handleAddBook = async (newBook) => {
    try {
      const res = await fetch(`${apiUrl}/books`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...newBook })
      })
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
      const res = await fetch(`${apiUrl}/books/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...modify })
      })
      const updated = await res.json()

      setBookList(prev => prev.map(book => (String(book.id) === String(id) ? updated : book)))
    } catch (err) {
      console.error(err)
      alert("Fail Modify Book")
    }
  }

  const handleViewDetails = async (id) => {
    try {
      const res = await fetch(`${apiUrl}/books/${id}`)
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
    const isConfirmed = window.confirm("정말로 이 도서를 삭제하시겠습니까?");
    if (!isConfirmed) return;
    try {
      await fetch(`${apiUrl}/books/${id}`, {
        method: "DELETE"
      })
      setBookList(bookList.filter((book) => String(book.id) !== String(id)))
      navigate("/");
    } catch (err) {
      console.error(err)
      alert("Fail Delete Book")
    }
  }

  // 좋아요 목록 가져오기
  useEffect(() => {
    async function loadLikes() {
      try {
        const res = await fetch(`${apiUrl}/likes_list/${userId}`);
        if (!res.ok) throw new Error(`좋아요 목록 조회 실패 (${res.status})`)
        const likes = await res.json();

        setLikesList(likes)
      } catch (err) {
        console.error(err)
      }
    }

    loadLikes()
  }, [])

  const likedIds = likesList.map((like) => String(like.bookId))
  const myLikes = bookList.filter((book) => likedIds.includes(String(book.id)))

  //좋아요 토글
  const handleToggleLike = async (bookId) => {
    const existing = likesList.find((like) => String(like.bookId) === String(bookId))

    try {
      if (existing) {
        // 이미 눌렀으면 → 취소
        const res = await fetch(
          `${apiUrl}/likes_list/${userId}/${bookId}`,
          { method: "DELETE" }
        )
        if (!res.ok) throw new Error(`좋아요 취소 실패 (${res.status})`)
        setLikesList((prev) => prev.filter((like) => like.id !== existing.id))
      } else {
        // 안 눌렀으면 → 추가
        const res = await fetch(
          `${apiUrl}/likes_list/${userId}/${bookId}`,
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


  return (
    <>
      <Header onLogout={onLogout} />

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
            element={<BookCreatePage key={book.id} editBook={book} onModifyBook={handleModifyBook} />}
          />
        ))}

        <Route
          path="/books/new"
          element={<BookCreatePage onCreateBook={handleAddBook} />}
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
          element={<MyPage myLikes={myLikes} />} />
      </Routes>

      <Footer />
    </>
  )
}

export default App
