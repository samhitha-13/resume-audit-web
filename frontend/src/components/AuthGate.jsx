import { useEffect, useState } from "react";
import axios from "axios";
import { ShieldCheck, Sparkles, Eye, EyeOff } from "lucide-react";

const API = "http://127.0.0.1:8000/api";

export default function AuthGate({ children }) {
    const [token, setToken] = useState(localStorage.getItem("resumeaudit_token"));
    const [user, setUser] = useState(null);
    const [mode, setMode] = useState("login");
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [checking, setChecking] = useState(Boolean(token));

    useEffect(() => {
        if (!token) {
            setChecking(false);
            return;
        }

        axios.get(`${API}/auth/me`, {
            headers: { Authorization: `Bearer ${token}` },
        })
            .then((response) => setUser(response.data))
            .catch(() => {
                localStorage.removeItem("resumeaudit_token");
                setToken(null);
                setUser(null);
            })
            .finally(() => setChecking(false));
    }, [token]);

    async function handleSubmit(event) {
        event.preventDefault();
        setError("");
        setSuccess("");
        setLoading(true);

        try {
            const endpoint = mode === "login" ? "login" : "register";

            const payload = mode === "login"
                ? { email, password }
                : { name, email, password };

            const response = await axios.post(`${API}/auth/${endpoint}`, payload);

            if (mode === "register") {
                setMode("login");
                setPassword("");
                setShowPassword(false);
                setSuccess("Account created successfully. Please sign in.");
                return;
            }

            const newToken = response.data.access_token;
            localStorage.setItem("resumeaudit_token", newToken);
            setToken(newToken);
            setUser(response.data.user);
        } catch (err) {
            setError(
                err.response?.data?.detail || "Authentication failed. Please try again."
            );
        } finally {
            setLoading(false);
        }
    }

    function logout() {
        localStorage.removeItem("resumeaudit_token");
        setToken(null);
        setUser(null);
        setPassword("");
    }

    if (checking) {
        return <div className="auth-loading">Loading ResumeAudit...</div>;
    }

    if (user) {
        return (
            <div className="authenticated-app">
                <div className="auth-user-bar">
                    <span>Signed in as <strong>{user.name}</strong></span>
                    <button onClick={logout}>Log out</button>
                </div>
                {children}
            </div>
        );
    }

    return (
        <div className="auth-screen">
            <form className="auth-card" onSubmit={handleSubmit}>
                <div className="auth-logo"><ShieldCheck size={25} /></div>
                <div className="auth-eyebrow">
                    <Sparkles size={14} /> RESUME INTELLIGENCE
                </div>

                <h1>{mode === "login" ? "Welcome back" : "Create your account"}</h1>
                <p>Sign in to access your personal resume workspace.</p>

                {mode === "register" && (
                    <label>
                        Full name
                        <input
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="Your name"
                            required
                            minLength={2}
                        />
                    </label>
                )}

                <label>
                    Email address
                    <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        required
                    />
                </label>

                <label>
                    Password
                    <div style={{ position: "relative", display: "flex", alignItems: "center" }}>
                        <input
                            type={showPassword ? "text" : "password"}
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="At least 8 characters"
                            minLength={8}
                            required
                            style={{ width: "100%", paddingRight: "45px" }}
                        />
                        <button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            aria-label={showPassword ? "Hide password" : "Show password"}
                            title={showPassword ? "Hide password" : "Show password"}
                            style={{
                                position: "absolute",
                                right: "10px",
                                background: "transparent",
                                border: "none",
                                cursor: "pointer",
                                display: "flex",
                                alignItems: "center",
                                color: "#6255A5",
                                padding: "5px"
                            }}
                        >
                            {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                        </button>
                    </div>
                </label>

                {error && <div className="auth-error">{error}</div>}
                {success && <div className="auth-success">{success}</div>}

                <button className="auth-submit" disabled={loading}>
                    {loading
                        ? "Please wait..."
                        : mode === "login" ? "Sign in" : "Create account"}
                </button>

                <div className="auth-switch">
                    {mode === "login" ? "New to ResumeAudit?" : "Already have an account?"}
                    <button
                        type="button"
                        onClick={() => {
                            setMode(mode === "login" ? "register" : "login");
                            setError("");
                            setSuccess("");
                            setShowPassword(false);
                        }}
                    >
                        {mode === "login" ? "Create account" : "Sign in"}
                    </button>
                </div>
            </form>
        </div>
    );
}