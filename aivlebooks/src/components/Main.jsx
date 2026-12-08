import GenreSection from "./GenreSection"

import { useState, useEffect } from "react"

function Main({ bookList }) {

    const fictionBooks = bookList.filter(book => book.category === "소설")
    const scienceBooks = bookList.filter(book => book.category === "과학")
    const humanitiesBooks = bookList.filter(book => book.category === "인문")
    const historyBooks = bookList.filter(book => book.category === "역사")
    const artBooks = bookList.filter(book => book.category === "예술")
    const etcBooks = bookList.filter(book => book.category === "기타");
    
    return (
        <main className="flex flex-col gap-8 my-8">
            <GenreSection genre="소설" books={fictionBooks}/>
            <GenreSection genre="과학" books={scienceBooks}/>
            <GenreSection genre="인문" books={humanitiesBooks}/>
            <GenreSection genre="역사" books={historyBooks}/>
            <GenreSection genre="예술" books={artBooks}/>
            <GenreSection genre="기타" books={etcBooks} />
        </main>
    )
}

export default Main
