import React, { useState, useEffect, Suspense, lazy, useCallback } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { useLocation, useNavigate, useSearchParams, Outlet } from "react-router-dom";
import { Box, Snackbar, Alert } from "@mui/material";

import { useColorMode } from "./context/ThemeContext";
import { useToast } from "./context/ToastContext";
import { useBookmarks } from "./hooks/useBookmarks";
import { useComments } from "./hooks/useComments";

import { JSONLDWebSite, JSONLDOrganization } from "./seo/JSONLDSchemas";
import { AmazonStrip } from "./components/layout/AmazonStrip";
import { Header } from "./components/layout/Header";
import { MobileDrawer } from "./components/layout/MobileDrawer";
import { SearchBar } from "./components/layout/SearchBar";
import { BackToTop } from "./components/layout/BackToTop";
import { PushNotificationBanner } from "./components/layout/PushNotificationBanner";
import { ScrollToTop } from "./components/layout/ScrollToTop";

// Lazy load non-critical site-wide widgets (footer, cookie consent, AI assistant)
const Footer = lazy(() => import("./components/Footer"));
const CookieConsent = lazy(() => import("./components/CookieConsent"));
const WorldNewzAssistant = lazy(() => import("./components/layout/WorldNewzAssistant").then(m => ({ default: m.WorldNewzAssistant })));

const App: React.FC = () => {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerCategoriesOpen, setDrawerCategoriesOpen] = useState(false);
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const menuOpen = Boolean(anchorEl);
  const [showPushBanner, setShowPushBanner] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [searchTerm, setSearchTerm] = useState(() => searchParams.get("q") ?? "");
  const [prevLocationKey, setPrevLocationKey] = useState(location.key);
  if (location.key !== prevLocationKey) {
    setPrevLocationKey(location.key);
    setSearchTerm(searchParams.get("q") ?? "");
  }
  const [showBackToTop, setShowBackToTop] = useState(false);
  const { mode, toggleMode } = useColorMode();
  const { showToast } = useToast();
  const { bookmarks } = useBookmarks();
  const { getAllComments } = useComments();

  // Optimized Comments retrieval: calculate count on mount or when engagement updates
  const totalComments = getAllComments().length;

  const [hideSearchInGame, setHideSearchInGame] = useState(() => localStorage.getItem("dvcubie_hide_search") !== "false");
  const [hideBadgesInGame, setHideBadgesInGame] = useState(() => localStorage.getItem("dvcubie_hide_badges") !== "false");

  useEffect(() => {
    const handleSettingsChange = () => {
      setHideSearchInGame(localStorage.getItem("dvcubie_hide_search") !== "false");
      setHideBadgesInGame(localStorage.getItem("dvcubie_hide_badges") !== "false");
    };

    window.addEventListener("dvcubie-settings-changed", handleSettingsChange);
    handleSettingsChange();

    return () => {
      window.removeEventListener("dvcubie-settings-changed", handleSettingsChange);
    };
  }, []);

  // Lock body scroll on game path
  useEffect(() => {
    if (location.pathname === "/games/dvcubie2026") {
      document.body.style.overflow = "hidden";
      document.documentElement.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
      document.documentElement.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
      document.documentElement.style.overflow = "";
    };
  }, [location.pathname]);

  const [verificationSnackbar, setVerificationSnackbar] = useState<{ open: boolean; message: string; severity: "success" | "error" }>({ 
    open: false, 
    message: "", 
    severity: "success" 
  });


  // Listen for subscription verification parameters
  useEffect(() => {
    const verified = searchParams.get("subscription_verified");
    if (verified) {
      if (verified === "true") {
        setVerificationSnackbar({
          open: true,
          message: "Email successfully verified! Your subscription to WorldNewzs newsletter is now active.",
          severity: "success"
        });
      } else {
        const errorMsg = searchParams.get("error") === "invalid_token" ? "Invalid or expired verification token." : "Verification failed.";
        setVerificationSnackbar({
          open: true,
          message: `Verification Failed: ${errorMsg}`,
          severity: "error"
        });
      }
      
      const url = new URL(window.location.href);
      url.searchParams.delete("subscription_verified");
      url.searchParams.delete("error");
      window.history.replaceState({}, document.title, url.pathname + url.search);
    }
  }, [searchParams]);

  useEffect(() => {
    const onScroll = () => setShowBackToTop(window.scrollY > 400);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // GA4 Route-Change Tracking
  useEffect(() => {
    const gtag = (window as any).gtag;
    if (typeof gtag === "function") {
      gtag("config", "G-JD24Y5Y78Z", {
        page_path: location.pathname + location.search,
      });
    }
  }, [location]);


  // Push Notifications Banner Display Logic
  useEffect(() => {
    if (typeof window !== "undefined" && "Notification" in window) {
      const permission = Notification.permission;
      const isDismissed = localStorage.getItem("worldnewzs_push_dismissed") === "true";
      if (permission === "default" && !isDismissed) {
        const timer = setTimeout(() => {
          setShowPushBanner(true);
        }, 4000);
        return () => clearTimeout(timer);
      }
    }
  }, []);

  const handleMenuClick = useCallback((event: React.MouseEvent<HTMLButtonElement>) => {
    setAnchorEl(event.currentTarget);
  }, []);

  const handleMenuClose = useCallback(() => {
    setAnchorEl(null);
  }, []);

  const handleSearchChange = useCallback((event: ChangeEvent<HTMLInputElement>) => {
    setSearchTerm(event.target.value);
  }, []);

  const performSearch = useCallback((value: string, category?: string) => {
    const trimmed = value.trim();
    if (!trimmed) {
      if (category) {
        navigate(`/search?category=${encodeURIComponent(category)}`);
      } else {
        navigate("/search");
      }
      return;
    }
    navigate(`/gsearch?q=${encodeURIComponent(trimmed)}`);
  }, [navigate]);

  const handleSearchSubmit = useCallback((event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    performSearch(searchTerm);
  }, [searchTerm, performSearch]);

  const handleVoiceSearch = useCallback(() => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) { showToast("Voice search is not supported in this browser.", "warning"); return; }
    const recognition = new SpeechRecognition();
    recognition.lang = "en-US";
    recognition.interimResults = false;
    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      setSearchTerm(transcript);
      performSearch(transcript);
    };
    recognition.onerror = () => console.warn("Voice search failed");
    recognition.start();
  }, [performSearch, showToast]);

  const handleCopilotSearch = useCallback(() => {
    performSearch(searchTerm || "latest news");
  }, [searchTerm, performSearch]);

  const handleEnablePush = useCallback(() => {
    if (typeof window !== "undefined" && "Notification" in window) {
      Notification.requestPermission().then((permission) => {
        if (permission === "granted") {
          new Notification("WorldNewzs", {
            body: "You have successfully subscribed to breaking news alerts!",
            icon: "/logo-transparent.svg",
          });
        }
        localStorage.setItem("worldnewzs_push_dismissed", "true");
        setShowPushBanner(false);
      });
    }
  }, []);

  const handleDismissPush = useCallback(() => {
    localStorage.setItem("worldnewzs_push_dismissed", "true");
    setShowPushBanner(false);
  }, []);

  const handleBackToTop = useCallback(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const isDark = mode === "dark";
  const isAdminRoute = location.pathname === "/admin" || location.pathname.startsWith("/admin/");
  const hideAmazonStrip =
    isAdminRoute ||
    location.pathname === "/amazon-products" ||
    location.pathname === "/amazon-proudcts" ||
    location.pathname === "/deals";

  return (
    <Box sx={{ display: "flex", flexDirection: "column", minHeight: "100vh", bgcolor: "background.default" }}>
      <a
        href="#main-content"
        className="skip-to-content"
      >
        Skip to content
      </a>
      <ScrollToTop />
      <JSONLDWebSite />
      <JSONLDOrganization />

      {/* Deals Strip (hidden on the Deals Hub and Admin Portal) */}
      {!hideAmazonStrip && <AmazonStrip />}

      {/* Header AppBar (hidden on standalone Admin Portal to eliminate wasted chrome) */}
      {!isAdminRoute && (
        <Header
          isDark={isDark}
          toggleMode={toggleMode}
          bookmarksCount={bookmarks.length}
          totalComments={totalComments}
          hideBadgesInGame={hideBadgesInGame}
          onMenuClick={handleMenuClick}
          onMenuClose={handleMenuClose}
          anchorEl={anchorEl}
          menuOpen={menuOpen}
          onDrawerOpen={() => setDrawerOpen(true)}
        />
      )}

      {/* Mobile Drawer */}
      {!isAdminRoute && (
        <MobileDrawer
          open={drawerOpen}
          onClose={() => setDrawerOpen(false)}
          categoriesOpen={drawerCategoriesOpen}
          onCategoriesToggle={() => setDrawerCategoriesOpen(!drawerCategoriesOpen)}
          isDark={isDark}
        />
      )}

      {/* Sticky Search bar and category chips */}
      {!isAdminRoute && (
        <SearchBar
          searchTerm={searchTerm}
          onSearchChange={handleSearchChange}
          onSearchSubmit={handleSearchSubmit}
          onVoiceSearch={handleVoiceSearch}
          onCopilotSearch={handleCopilotSearch}
          isDark={isDark}
          hideSearchInGame={hideSearchInGame}
          hideBadgesInGame={hideBadgesInGame}
        />
      )}

      {/* Page Content */}
      <Box
        component="main"
        id="main-content"
        tabIndex={-1}
        aria-label="Main content"
        sx={{ flexGrow: 1, width: "100%", display: "flex", flexDirection: "column", bgcolor: "background.default" }}
      >
        <Outlet context={{ searchTerm }} />
      </Box>

      {/* Footer and Cookie Banner (hidden on Admin Portal) */}
      {!isAdminRoute && (
        <Suspense fallback={null}>
          <Footer />
        </Suspense>
      )}
      {!isAdminRoute && (
        <Suspense fallback={null}>
          <CookieConsent />
        </Suspense>
      )}

      {/* Push Notifications Banner */}
      {!isAdminRoute && showPushBanner && (
        <PushNotificationBanner
          onEnable={handleEnablePush}
          onDismiss={handleDismissPush}
          isDark={isDark}
        />
      )}

      {/* Back to Top */}
      {!isAdminRoute && <BackToTop show={showBackToTop} onClick={handleBackToTop} />}

      {/* Global Site-Wide Assistant Widget (Hidden inside fullscreen DVCubie2026 arena and Admin Portal) */}
      {!isAdminRoute && location.pathname !== "/games/dvcubie2026" && (
        <Suspense fallback={null}>
          <WorldNewzAssistant />
        </Suspense>
      )}

      {/* Subscription Status Alerts */}
      <Snackbar
        open={verificationSnackbar.open}
        autoHideDuration={6000}
        onClose={() => setVerificationSnackbar(prev => ({ ...prev, open: false }))}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      >
        <Alert 
          onClose={() => setVerificationSnackbar(prev => ({ ...prev, open: false }))} 
          severity={verificationSnackbar.severity} 
          sx={{ width: "100%", borderRadius: 3, fontWeight: 700 }}
        >
          {verificationSnackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
};

export default App;