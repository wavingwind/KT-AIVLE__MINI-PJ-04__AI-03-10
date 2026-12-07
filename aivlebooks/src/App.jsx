import { useState, useEffect } from 'react'
import { Routes, Route, useNavigate } from "react-router";
import './App.css'

import Header from "./components/Header"
import Main from "./components/Main"
import Footer from "./components/Footer"
import Button from './components/Button'
import Input from './components/Input'
import Search from "./pages/Search";

import BookDetailPage from "./pages/BookDetailPage"
import BookCreatePage from "./pages/BookCreatePage";
import MyPage from "./pages/MyPage"

const userId = "test" //임시 id

function App() {
  const [count, setCount] = useState(0)
  const [book_list, setBookList] = useState([])
  const [likes_list, setLikesList] = useState([]) //my_page에서 추가
  
  const navigate = useNavigate()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")


  useEffect(() => {
    async function loadPosts() {
      try {
        const res = await fetch("http://localhost:8080/books");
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
      const now = new Date().toISOString();
      const res = await fetch("http://localhost:8080/books", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...newBook, createdAt: now, updatedAt: now })
      })
      const saved = await res.json()

      setBookList([...book_list, saved])
      return saved; // 생성된 책의 id 반환
    } catch (err) {
      console.error(err)
      alert("Fail Add Book")
    }
  }

  const handleModifyBook = async (id, modify) => {
    try {
      const res = await fetch(`http://localhost:8080/books/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...modify, updatedAt: new Date().toISOString() })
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
      const res = await fetch(`http://localhost:8080/books/${id}`)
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
      await fetch(`http://localhost:8080/books/${id}`, {
        method: "DELETE"
      })
      setBookList(book_list.filter((book) => String(book.id) !== String(id)))
      navigate("/");
    } catch (err) {
      console.error(err)
      alert("Fail Delete Book")
    }
  }

  //likes_list 테이블 가져오기
  // useEffect(() => {
  //     async function loadLikes() {
  //         try {
  //             const res = await fetch(`http://localhost:8080/likes_list?userId=${userId}`);
  //             const likes = await res.json();

  //             setLikesList(likes)
  //         } catch (err) {
  //             console.error(err)
  //         }
  //     }

  //     loadLikes()
  // }
  //     , []
  // )

  // const likedIds = likes_list.map((like) => String(like.bookId))     //my_page에서 추가
  // const my_likes = book_list.filter((book) => likedIds.includes(String(book.id)))

  // //좋아요 토글
  // const handleToggleLike = async (bookId) => {
  //   const existing = likes_list.find((like) => String(like.bookId) === String(bookId))

  //   try {
  //     if (existing) {
  //       // 이미 눌렀으면 → 취소
  //       const res = await fetch(`http://localhost:8080/likes_list/${existing.id}`, { method: "DELETE" })
  //        if (!res.ok) throw new Error(`좋아요 취소 실패 (${res.status})`)
  //       setLikesList((prev) => prev.filter((like) => like.id !== existing.id))
  //     } else {
  //       // 안 눌렀으면 → 추가
  //       const res = await fetch("http://localhost:8080/likes_list", {
  //         method: "POST",
  //         headers: { "Content-Type": "application/json" },
  //         body: JSON.stringify({ userId, bookId, createdAt: new Date().toISOString() })
  //       })
  //       if (!res.ok) throw new Error(`좋아요 추가 실패 (${res.status})`)
  //       const saved = await res.json()
  //       setLikesList((prev) => [...prev, saved])
  //     }
  //   } catch (err) {
  //     console.error(err)
  //     alert("Fail Toggle Like")
  //   }
  // }

  
  return (
    <>
      <Header />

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
                  <Main book_list={book_list} />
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
                                  //  my_likes={my_likes} 
                                  //  onToggleLike={handleToggleLike}
                                   />}
        />

        {book_list.map(book => (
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
              books={book_list}
              loading={loading}
              error={error}
            />
          }
        />
        <Route 
          path="/mypage" 
          element={<MyPage 
          // my_likes={my_likes}
          />} />
      </Routes>

      <Footer />
    </>
  );

}

export default App
