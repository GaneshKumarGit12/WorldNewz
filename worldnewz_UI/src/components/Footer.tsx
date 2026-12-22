import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { Link, useLocation } from "react-router-dom";
import MuiLink from "@mui/material/Link";
import Divider from "@mui/material/Divider";
import IconButton from "@mui/material/IconButton";
import YouTubeIcon from "@mui/icons-material/YouTube";
import XIcon from "@mui/icons-material/X";
import FacebookIcon from "@mui/icons-material/Facebook";
import LinkedInIcon from "@mui/icons-material/LinkedIn";
import InstagramIcon from "@mui/icons-material/Instagram";
import TextField from "@mui/material/TextField";
import Button from "@mui/material/Button";
import InputAdornment from "@mui/material/InputAdornment";
import EmailIcon from "@mui/icons-material/Email";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import CircularProgress from "@mui/material/CircularProgress";
import Alert from "@mui/material/Alert";
import { useState, useEffect, useRef } from "react";
import { subscribeNewsletter } from "../api/apiClient";

const Footer: React.FC = () => {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [message, setMessage] = useState("");
  const location = useLocation();

  useEffect(() => {
    setStatus("idle");
    setMessage("");
  }, [location.pathname]);

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed) {
      setStatus("error");
      setMessage("Please enter your email address.");
      return;
    }
    const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!regex.test(trimmed)) {
      setStatus("error");
      setMessage("Please enter a valid email address.");
      return;
    }

    setStatus("loading");
    setMessage("");

    try {
      await subscribeNewsletter(trimmed, "", "Direct");
      setStatus("success");
      setMessage("Verification email sent! Check your inbox to activate your subscription.");
      setEmail("");
    } catch (err: any) {
      setStatus("error");
      setMessage(err.response?.data?.error || "Failed to subscribe. Please try again.");
    }
  };

  const handleGoogleCredentialResponse = async (response: any) => {
    try {
      setStatus("loading");
      setMessage("");
      // Decode JWT token safely
      const base64Url = response.credential.split(".")[1];
      const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
      const jsonPayload = decodeURIComponent(
        atob(base64)
          .split("")
          .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
          .join("")
      );
      const profile = JSON.parse(jsonPayload);
      
      const userEmail = profile.email;
      const userName = profile.name || "Subscriber";
      
      await subscribeNewsletter(userEmail, userName, "Google");
      setStatus("success");
      setMessage(`Thank you ${userName}! You have successfully subscribed to the newsletter with ${userEmail}.`);
      setEmail("");
    } catch (err: any) {
      setStatus("error");
      setMessage(err.response?.data?.error || "Failed to subscribe using Google Account. Please try manually.");
    }
  };

  const credentialCallbackRef = useRef(handleGoogleCredentialResponse);
  useEffect(() => {
    credentialCallbackRef.current = handleGoogleCredentialResponse;
  }, [handleGoogleCredentialResponse]);

  useEffect(() => {
    let resizeTimeout: any = null;
    let observer: IntersectionObserver | null = null;
    let loadedScript: HTMLScriptElement | null = null;
    let scriptLoadHandler: (() => void) | null = null;
    let initialized = false;

    const renderGoogleButton = () => {
      const googleObj = (window as any).google;
      const btnContainer = document.getElementById("google-subscribe-btn");
      if (!btnContainer) return;

      const isLocalhost = window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1";
      if (import.meta.env.DEV && isLocalhost) {
        btnContainer.innerHTML = `
          <button type="button" id="local-gsi-btn" style="display:inline-flex;align-items:center;justify-content:center;gap:10px;width:100%;max-width:380px;height:40px;border-radius:20px;border:none;background:#1a73e8;color:#ffffff;font-weight:600;font-size:13.5px;cursor:pointer;font-family:var(--sans, sans-serif);box-shadow:0 2px 6px rgba(26,115,232,0.3);transition:background 0.2s;">
            <svg width="18" height="18" viewBox="0 0 24 24" style="flex-shrink:0;"><path fill="#ffffff" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/><path fill="#ffffff" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="#ffffff" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/><path fill="#ffffff" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/></svg>
            <span>Subscribe with Google</span>
          </button>
        `;
        const btnElement = document.getElementById("local-gsi-btn");
        if (btnElement) {
          btnElement.onclick = () => {
            credentialCallbackRef.current({
              credential: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJlbWFpbCI6ImRldkB3b3JsZG5ld3pzLmluIiwibmFtZSI6IkxvY2FsIERldiBSZWFkZXIifQ.signature"
            });
          };
        }
        return;
      }

      if (googleObj) {
        btnContainer.innerHTML = "";
        const containerWidth = btnContainer.getBoundingClientRect().width || 380;
        const buttonWidth = Math.max(196, Math.min(380, Math.floor(containerWidth)));

        if (!(window as any).__google_gsi_initialized) {
          googleObj.accounts.id.initialize({
            client_id: "39502935670-j17fuc8sb87tv7ds2efs97crcdu1vrbm.apps.googleusercontent.com",
            ux_mode: "popup",
            auto_select: false,
            itp_support: true,
            use_fedcm_for_prompt: true,
            callback: (res: any) => credentialCallbackRef.current(res),
          });
          try {
            googleObj.accounts.id.cancel();
          } catch {
            // Ignore cancel errors if prompt not active
          }
          (window as any).__google_gsi_initialized = true;
        }

        googleObj.accounts.id.renderButton(btnContainer, {
          theme: "filled_blue",
          size: "medium",
          text: "signup_with",
          shape: "pill",
          width: buttonWidth
        });
      }
    };

    const handleResize = () => {
      clearTimeout(resizeTimeout);
      resizeTimeout = setTimeout(() => {
        renderGoogleButton();
      }, 250);
    };

    const startGsiLoad = () => {
      if (initialized) return;
      initialized = true;
      const isLocalhost = window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1";
      if ((import.meta.env.DEV && isLocalhost) || (window as any).google) {
        renderGoogleButton();
        window.addEventListener("resize", handleResize);
        return;
      }

      loadedScript = document.getElementById("google-gsi-client") as HTMLScriptElement | null;
      if (!loadedScript) {
        loadedScript = document.createElement("script");
        loadedScript.id = "google-gsi-client";
        loadedScript.src = "https://accounts.google.com/gsi/client";
        loadedScript.async = true;
        loadedScript.defer = true;
        document.body.appendChild(loadedScript);
      }

      scriptLoadHandler = () => {
        renderGoogleButton();
        window.addEventListener("resize", handleResize);
      };
      loadedScript.addEventListener("load", scriptLoadHandler);
    };

    // Defer Google Sign-In script until footer approaches viewport (improves initial TBT/INP)
    const target = document.getElementById("google-subscribe-btn");
    if (target && "IntersectionObserver" in window) {
      observer = new IntersectionObserver(
        (entries) => {
          if (entries.some((e) => e.isIntersecting)) {
            startGsiLoad();
            observer?.disconnect();
          }
        },
        { rootMargin: "300px" }
      );
      observer.observe(target);
    } else {
      startGsiLoad();
    }

    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", handleResize);
      clearTimeout(resizeTimeout);
      if (loadedScript && scriptLoadHandler) {
        loadedScript.removeEventListener("load", scriptLoadHandler);
      }
    };
  }, []);
  return (
    <Box
      component="footer"
      aria-label="Site footer"
      sx={{
        mt: 6,
        py: 5,
        px: 0,
        backgroundColor: "var(--color-surface-container-low)",
        color: "var(--color-ink-secondary)",
        borderTop: "1px solid var(--color-border-divider)",
        transition: "var(--transition-theme)",
      }}
    >
      <Box
        className="wrap"
        sx={{
          maxWidth: "1440px",
          margin: "0 auto",
          px: { xs: 2, sm: 3, md: 4 },
        }}
      >
        {/* ─── Newsletter Signup section ─── */}
      <Box
        sx={{
          mb: 4,
          p: { xs: 3, md: 4 },
          borderRadius: "4px",
          backgroundColor: "var(--color-surface-container)",
          border: "1px solid var(--color-border-divider)",
          display: "flex",
          flexDirection: { xs: "column", md: "row" },
          justifyContent: "space-between",
          alignItems: "center",
          gap: 3,
          transition: "var(--transition-theme)",
        }}
      >
        <Box sx={{ maxWidth: 550, textAlign: { xs: "center", md: "left" } }}>
          <Typography variant="h6" sx={{ fontWeight: 600, fontFamily: "var(--font-serif-headline)", color: "var(--color-ink-primary)", mb: 0.5, letterSpacing: "-0.01em" }}>
            Subscribe to the WorldNewzs Newsletter
          </Typography>
          <Typography variant="body2" sx={{ color: "var(--color-ink-secondary)", lineHeight: 1.5, fontFamily: "var(--font-sans-body)" }}>
            Get curated editorial briefings, breaking news alerts, and premium factual analysis delivered directly to your inbox daily.
          </Typography>
        </Box>

        <Box 
          component="form" 
          onSubmit={handleSubscribe} 
          sx={{ 
            width: { xs: "100%", md: "auto" }, 
            display: "flex", 
            flexDirection: "column", 
            gap: 1.5,
            minWidth: { md: 380 }
          }}
        >
          <Box sx={{ display: "flex", gap: 1, width: "100%" }}>
            <TextField
              id="newsletter-email-input"
              name="email"
              placeholder="Your email address"
              variant="outlined"
              size="small"
              fullWidth
              autoComplete="email"
              inputProps={{ "aria-label": "Your email address" }}
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (status === "error") setStatus("idle");
              }}
              disabled={status === "loading" || status === "success"}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <EmailIcon sx={{ color: "#7C86A0", fontSize: 18 }} />
                  </InputAdornment>
                ),
                sx: {
                  color: "var(--color-ink-primary, #ffffff)",
                  backgroundColor: "var(--color-surface-container, #10172A)",
                  borderRadius: 1,
                  fontFamily: "var(--sans)",
                  "& fieldset": { borderColor: "var(--color-border-divider, #2E3A58)" },
                  "&:hover fieldset": { borderColor: "var(--color-border-neutral, #4C5670) !important" },
                  "&.Mui-focused fieldset": { borderColor: "var(--red, #B7222B) !important" },
                }
              }}
            />
            <Button
              id="btn-newsletter-subscribe"
              type="submit"
              variant="contained"
              disabled={status === "loading" || status === "success"}
              sx={{
                borderRadius: 1,
                px: 3,
                textTransform: "none",
                fontWeight: 600,
                backgroundColor: "var(--red, #B7222B)",
                color: "white",
                boxShadow: "none",
                minWidth: 110,
                fontFamily: "var(--sans)",
                "&:hover": {
                  backgroundColor: "var(--red-deep, #8E1B22)",
                },
                "&.Mui-disabled": {
                  backgroundColor: status === "success" ? "#22c55e" : "rgba(255,255,255,0.12)",
                  color: status === "success" ? "white" : "rgba(255,255,255,0.3)"
                }
              }}
            >
              {status === "loading" ? (
                <CircularProgress size={20} color="inherit" />
              ) : status === "success" ? (
                <CheckCircleIcon sx={{ fontSize: 20 }} />
              ) : (
                "Subscribe"
              )}
            </Button>
          </Box>

          {status !== "success" && (
            <>
              <Box sx={{ display: "flex", alignItems: "center", my: 0.5 }}>
                <Divider sx={{ flexGrow: 1, borderColor: "rgba(255,255,255,0.08)" }} />
                <Typography variant="caption" sx={{ px: 1.5, color: "#7C86A0", fontSize: 10, textTransform: "uppercase", letterSpacing: 1, fontFamily: "var(--mono)" }}>
                  or
                </Typography>
                <Divider sx={{ flexGrow: 1, borderColor: "rgba(255,255,255,0.08)" }} />
              </Box>

              <Box 
                id="google-subscribe-btn" 
                sx={{ 
                  width: "100%", 
                  display: "flex", 
                  justifyContent: "center",
                  minHeight: 40,
                  "& iframe": {
                    borderRadius: "4px"
                  }
                }} 
              />
            </>
          )}

          {status === "error" && (
            <Alert 
              severity="error" 
              variant="outlined" 
              sx={{ 
                py: 0, 
                px: 1.5,
                borderColor: "rgba(244,67,54,0.3)",
                color: "#f44336",
                "& .MuiAlert-icon": { color: "#f44336", mr: 1, fontSize: 18 }
              }}
            >
              {message}
            </Alert>
          )}

          {status === "success" && (
            <Alert 
              severity="success" 
              variant="outlined" 
              sx={{ 
                py: 0, 
                px: 1.5,
                borderColor: "rgba(76,175,80,0.3)",
                color: "#4caf50",
                "& .MuiAlert-icon": { color: "#4caf50", mr: 1, fontSize: 18 }
              }}
            >
              {message}
            </Alert>
          )}
        </Box>
      </Box>

      <Divider sx={{ borderColor: "var(--color-border-divider, #1E293B)", mb: 4 }} />
      <Box 
        sx={{ 
          display: "flex", 
          flexDirection: { xs: "column", md: "row" }, 
          justifyContent: "space-between", 
          alignItems: { xs: "center", md: "center" },
          gap: 3,
          mb: 3
        }}
      >
        {/* Left Side: Brand & Structured Multi-Column Directory */}
        <Box sx={{ display: "flex", flexDirection: "column", width: "100%", mb: 2 }}>
          <Box component={Link} to="/" sx={{ textDecoration: "none", display: "flex", alignItems: "baseline", gap: 1, mb: 2.5 }}>
            <Typography variant="h6" sx={{ fontWeight: 700, fontFamily: "var(--serif, 'Source Serif 4', Georgia, serif)", color: "var(--color-ink-primary, white)", letterSpacing: "-0.01em", fontSize: "24px" }}>
              WorldNew<Typography component="span" sx={{ color: "var(--red, #B7222B)", fontFamily: "inherit", fontWeight: 700, fontSize: "inherit" }}>z</Typography>s
            </Typography>
          </Box>

          <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "repeat(2, 1fr)", md: "repeat(4, 1fr)" }, gap: 3 }}>
            {/* Column 1: Core News Pillars */}
            <Box>
              <Typography sx={{ color: "var(--color-ink-primary, #FFFFFF)", fontWeight: 700, fontSize: "0.9rem", mb: 1.5, fontFamily: "var(--sans)" }}>
                News Pillars
              </Typography>
              <Box sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
                {[
                  { label: "Top Discover", to: "/" },
                  { label: "Politics", to: "/politics" },
                  { label: "Technology & AI", to: "/technology" },
                  { label: "Business & Markets", to: "/business" },
                  { label: "Science & Health", to: "/science-health" },
                  { label: "Sports Scores", to: "/sports" },
                  { label: "Local News", to: "/local-news" },
                  { label: "Podcasts & Videos", to: "/podcasts-videos" },
                  { label: "Trending News", to: "/trending" },
                ].map((l) => (
                  <MuiLink key={l.to} component={Link} to={l.to} underline="hover" sx={{ color: "var(--color-ink-secondary, #9AA2B4)", "&:hover": { color: "var(--color-ink-primary, #FFFFFF)" }, fontSize: "0.82rem", fontFamily: "var(--sans)" }}>
                    {l.label}
                  </MuiLink>
                ))}
              </Box>
            </Box>

            {/* Column 2: Lifestyle & Culture */}
            <Box>
              <Typography sx={{ color: "var(--color-ink-primary, #FFFFFF)", fontWeight: 700, fontSize: "0.9rem", mb: 1.5, fontFamily: "var(--sans)" }}>
                Lifestyle & Culture
              </Typography>
              <Box sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
                {[
                  { label: "Money & Finance", to: "/money" },
                  { label: "Lifestyle & Wellness", to: "/lifestyle" },
                  { label: "Education & Careers", to: "/education" },
                  { label: "Opinion & Editorials", to: "/opinion" },
                  { label: "Travel Guides", to: "/travel" },
                  { label: "Food & Recipes", to: "/food" },
                  { label: "Weather Forecast", to: "/weather" },
                  { label: "Entertainment", to: "/entertainment" },
                  { label: "Cartoons & Satire", to: "/cartoons" },
                  { label: "Online Services", to: "/services" },
                ].map((l) => (
                  <MuiLink key={l.to} component={Link} to={l.to} underline="hover" sx={{ color: "var(--color-ink-secondary, #9AA2B4)", "&:hover": { color: "var(--color-ink-primary, #FFFFFF)" }, fontSize: "0.82rem", fontFamily: "var(--sans)" }}>
                    {l.label}
                  </MuiLink>
                ))}
              </Box>
            </Box>

            {/* Column 3: Interactive Utilities */}
            <Box>
              <Typography sx={{ color: "var(--color-ink-primary, #FFFFFF)", fontWeight: 700, fontSize: "0.9rem", mb: 1.5, fontFamily: "var(--sans)" }}>
                Interactive Utilities
              </Typography>
              <Box sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
                {[
                  { label: "Stock Market Tracker", to: "/stocks" },
                  { label: "Badge Trivia Quiz", to: "/badge-quiz" },
                  { label: "Quiz History", to: "/quiz-history" },
                  { label: "Opinion Polls", to: "/polls" },
                  { label: "Polls History", to: "/polls-history" },
                  { label: "Jobs Board", to: "/jobs" },
                  { label: "Movies Database", to: "/movies" },
                  { label: "Transportation Routes", to: "/transportation" },
                  { label: "NewsBot AI Assistant", to: "/chatbot" },
                  { label: "Deals & Shopping", to: "/amazon-products" },
                  { label: "Play Games Arcade", to: "/play-games" },
                  { label: "Trending Videos", to: "/trending-videos" },
                  { label: "Saved Bookmarks", to: "/bookmarks" },
                ].map((l) => (
                  <MuiLink key={l.to} component={Link} to={l.to} underline="hover" sx={{ color: "var(--color-ink-secondary, #9AA2B4)", "&:hover": { color: "var(--color-ink-primary, #FFFFFF)" }, fontSize: "0.82rem", fontFamily: "var(--sans)" }}>
                    {l.label}
                  </MuiLink>
                ))}
              </Box>
            </Box>

            {/* Column 4: Editorial & Legal */}
            <Box>
              <Typography sx={{ color: "var(--color-ink-primary, #FFFFFF)", fontWeight: 700, fontSize: "0.9rem", mb: 1.5, fontFamily: "var(--sans)" }}>
                Editorial & Company
              </Typography>
              <Box sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
                {[
                  { label: "Editorial Briefings", to: "/editorial-briefings" },
                  { label: "Editorial Guidelines", to: "/editorial-guidelines" },
                  { label: "About WorldNewzs", to: "/about" },
                  { label: "Contact Editorial Desk", to: "/contact" },
                  { label: "Privacy Policy", to: "/privacy-policy" },
                  { label: "Terms & Conditions", to: "/terms" },
                  { label: "Content Disclaimer", to: "/disclaimer" },
                  { label: "RSS Feed", to: "/rss/discover", isExternal: true, type: "application/rss+xml", rel: "alternate" },
                ].map((l) => (
                  <MuiLink key={l.to} {...(l.isExternal ? { href: l.to, type: l.type, rel: l.rel } : { component: Link, to: l.to })} underline="hover" sx={{ color: "var(--color-ink-secondary, #9AA2B4)", "&:hover": { color: "var(--color-ink-primary, #FFFFFF)" }, fontSize: "0.82rem", fontFamily: "var(--sans)" }}>
                    {l.label}
                  </MuiLink>
                ))}
              </Box>
            </Box>
          </Box>
        </Box>

        {/* Right Side: Social Media Icons */}
        <Box sx={{ display: "flex", gap: 1 }}>
          <IconButton 
            id="btn-social-youtube"
            component="a"
            href="https://www.youtube.com/@ganeshkumar56"
            target="_blank"
            rel="noopener noreferrer"
            sx={{ color: "#9AA2B4", "&:hover": { color: "var(--red)" } }} 
            aria-label="YouTube"
          >
            <YouTubeIcon />
          </IconButton>
          <IconButton 
            id="btn-social-x"
            component="a"
            href="https://x.com/ganeshkumard1"
            target="_blank"
            rel="noopener noreferrer"
            sx={{ color: "#9AA2B4", "&:hover": { color: "#FFFFFF" } }} 
            aria-label="X (Twitter)"
          >
            <XIcon />
          </IconButton>
          <IconButton 
            id="btn-social-facebook"
            component="a"
            href="https://www.facebook.com/profile.php?id=61589266599006"
            target="_blank"
            rel="noopener noreferrer"
            sx={{ color: "#9AA2B4", "&:hover": { color: "#FFFFFF" } }} 
            aria-label="Facebook"
          >
            <FacebookIcon />
          </IconButton>
          <IconButton 
            id="btn-social-linkedin"
            component="a"
            href="https://www.linkedin.com/in/ganesh-kumar-devarasetty-b4743621/recent-activity/all/"
            target="_blank"
            rel="noopener noreferrer"
            sx={{ color: "#9AA2B4", "&:hover": { color: "#FFFFFF" } }} 
            aria-label="LinkedIn"
          >
            <LinkedInIcon />
          </IconButton>
          <IconButton 
            id="btn-social-instagram"
            component="a"
            href="https://www.instagram.com/ganeshkumard12/"
            target="_blank"
            rel="noopener noreferrer"
            sx={{ color: "#9AA2B4", "&:hover": { color: "var(--red)" } }} 
            aria-label="Instagram"
          >
            <InstagramIcon />
          </IconButton>
        </Box>
      </Box>

      <Divider sx={{ borderColor: "var(--color-border-divider, #1E293B)", mb: 2, mt: 2 }} />
      <Typography variant="caption" sx={{ color: "#7C86A0", display: "block", textAlign: "center", mb: 0.5, fontFamily: "var(--mono)" }}>
        © {new Date().getFullYear()} WorldNewzs. Reporting, verified. Built for local validation & newsroom integrity.
      </Typography>
      <Typography variant="caption" sx={{ color: "#5C6474", display: "block", textAlign: "center", fontFamily: "var(--mono)", fontSize: "10.5px" }}>
        Independent editorial standards • Privacy-first platform • Strict AdSense content-commerce isolation
      </Typography>
      </Box>
    </Box>
  );
};

export default Footer;