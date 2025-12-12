import React, { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import samuLogo from "../../assets/logo/samu-logo.png";
import styles from "./AuthPage.module.css";

const AuthPage = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [formData, setFormData] = useState({
    username: "",
    email: "",
    password: "",
  });
  const [formError, setFormError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { login, register, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  // Redirect if already authenticated
  useEffect(() => {
    if (isAuthenticated) {
      const from = location.state?.from?.pathname || "/medicines";
      navigate(from, { replace: true });
    }
  }, [isAuthenticated, navigate, location]);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
    setFormError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError("");
    setIsSubmitting(true);

    try {
      let result;
      if (isLogin) {
        result = await login(formData.username, formData.password);
      } else {
        if (!formData.email) {
          setFormError("Email is required for registration");
          setIsSubmitting(false);
          return;
        }
        result = await register(
          formData.username,
          formData.email,
          formData.password
        );
      }

      if (result.success) {
        const from = location.state?.from?.pathname || "/medicines";
        navigate(from, { replace: true });
      } else {
        setFormError(result.error || "An error occurred");
      }
    } catch (err) {
      setFormError(err.message || "An error occurred");
    } finally {
      setIsSubmitting(false);
    }
  };

  const toggleMode = () => {
    setIsLogin(!isLogin);
    setFormError("");
    setFormData({ username: "", email: "", password: "" });
  };

  return (
    <div className={styles.container}>
      <div className={styles.content}>
        <img src={samuLogo} alt="SAMU Logo" className={styles.logo} />

        <div className={styles.header}>
          <h1 className={styles.title}>
            {isLogin ? "Autentificare" : "Înregistrare"}
          </h1>
          <p className={styles.subtitle}>
            {isLogin
              ? "Conectează-te pentru a accesa medicamentele"
              : "Creează un cont nou pentru a începe"}
          </p>
        </div>

        <form onSubmit={handleSubmit} className={styles.form}>
          <div className={styles.formGroup}>
            <label htmlFor="username" className={styles.label}>
              Nume utilizator
            </label>
            <input
              type="text"
              id="username"
              name="username"
              value={formData.username}
              onChange={handleChange}
              className={styles.input}
              required
              autoComplete="username"
            />
          </div>

          {!isLogin && (
            <div className={styles.formGroup}>
              <label htmlFor="email" className={styles.label}>
                Email
              </label>
              <input
                type="email"
                id="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                className={styles.input}
                required
                autoComplete="email"
              />
            </div>
          )}

          <div className={styles.formGroup}>
            <label htmlFor="password" className={styles.label}>
              Parolă
            </label>
            <input
              type="password"
              id="password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              className={styles.input}
              required
              autoComplete={isLogin ? "current-password" : "new-password"}
              minLength={6}
            />
          </div>

          {formError && <div className={styles.error}>{formError}</div>}

          <button
            type="submit"
            className={styles.submitButton}
            disabled={isSubmitting}
          >
            {isSubmitting
              ? "Se procesează..."
              : isLogin
              ? "Autentificare"
              : "Înregistrare"}
          </button>
        </form>

        <div className={styles.footer}>
          <p className={styles.footerText}>
            {isLogin ? "Nu ai cont?" : "Ai deja cont?"}
            <button
              type="button"
              onClick={toggleMode}
              className={styles.toggleButton}
            >
              {isLogin ? "Înregistrează-te" : "Autentifică-te"}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
};

export default AuthPage;
