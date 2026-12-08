import { useState } from "react";
import { Link, useLocation } from "react-router";
import Button from "../components/Button";
import Input from "../components/Input";

function Login({ onLogin }) {
    const { state } = useLocation();
    const [id, setId] = useState(state?.signedUpId || "");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);

    async function handleSubmit(e) {
        e.preventDefault();
        setError("");
        setIsSubmitting(true);

        try {
            const isValid = await onLogin({ id: id.trim(), password });
            if (!isValid) {
                setError("아이디 또는 비밀번호를 확인해 주세요.");
            }
        } catch {
            setError("로그인 중 오류가 발생했습니다.");
        } finally {
            setIsSubmitting(false);
        }
    }

    return (
        <form onSubmit={handleSubmit} className="flex flex-col justify-center gap-8 w-full h-[100dvh] max-w-[400px] mx-auto">
            <h1 className="text-[32px] font-normal leading-[1.4] tracking-[-0.05em] text-[#222] md:text-[38px]">로그인</h1>
            <div className="flex flex-col gap-4">
                <Input
                    id="loginId"
                    name="username"
                    title="아이디"
                    value={id}
                    onChange={(e) => setId(e.target.value)}
                    required
                />
                <Input
                    id="loginPassword"
                    name="password"
                    title="비밀번호"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                />
                {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
                <Button type="submit" disabled={isSubmitting}>로그인</Button>
                <Link to="/signup" className="text-center text-sm text-gray-600 underline">회원가입</Link>
            </div>
        </form>
    )
}

export default Login;
