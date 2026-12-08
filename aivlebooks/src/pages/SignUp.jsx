import { useState } from "react";
import { Link, useNavigate } from "react-router";
import Button from "../components/Button";
import Input from "../components/Input";

function SignUp({ onSignUp }) {
    const [id, setId] = useState("");
    const [password, setPassword] = useState("");
    const [passwordConfirm, setPasswordConfirm] = useState("");
    const [error, setError] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);
    const navigate = useNavigate();

    async function handleSubmit(e) {
        e.preventDefault();
        const trimmedId = id.trim();

        if (!trimmedId || !password.trim()) {
            setError("아이디와 비밀번호를 입력해 주세요.");
            return;
        }

        if (password !== passwordConfirm) {
            setError("비밀번호가 일치하지 않습니다.");
            return;
        }

        setError("");
        setIsSubmitting(true);

        try {
            const registered = await onSignUp({ id: trimmedId, password });
            if (!registered) {
                setError("이미 사용 중인 아이디입니다.");
                return;
            }

            navigate("/login", { replace: true, state: { signedUpId: trimmedId } });
        } catch {
            setError("회원가입을 완료하지 못했습니다.");
        } finally {
            setIsSubmitting(false);
        }
    }

    return (
        <form onSubmit={handleSubmit} className="flex flex-col justify-center gap-8 w-full h-[100dvh] max-w-[400px] mx-auto">
            <h1 className="text-[32px] font-normal leading-[1.4] tracking-[-0.05em] text-[#222] md:text-[38px]">회원가입</h1>
            <div className="flex flex-col gap-4">
                <Input
                    id="signUpId"
                    name="username"
                    title="아이디"
                    value={id}
                    onChange={(e) => setId(e.target.value)}
                    required
                />
                <Input
                    id="signUpPassword"
                    name="password"
                    title="비밀번호"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                />
                <Input
                    id="signUpPasswordConfirm"
                    name="passwordConfirm"
                    title="비밀번호 확인"
                    type="password"
                    value={passwordConfirm}
                    onChange={(e) => setPasswordConfirm(e.target.value)}
                    required
                />
                {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
                <Button type="submit" disabled={isSubmitting}>
                    {isSubmitting ? "가입 중..." : "회원가입"}
                </Button>
                <Link to="/login" className="self-center text-sm text-gray-600 underline">로그인으로 돌아가기</Link>
            </div>
        </form>
    )
}

export default SignUp;
