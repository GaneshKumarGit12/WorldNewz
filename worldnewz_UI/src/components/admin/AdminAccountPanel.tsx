import React, { useState, useEffect } from "react";
import {
  Box,
  Card,
  CardContent,
  Typography,
  TextField,
  Button,
  Alert,
  Chip,
  LinearProgress,
  IconButton,
  InputAdornment,
  Divider,
} from "@mui/material";
import VisibilityIcon from "@mui/icons-material/Visibility";
import VisibilityOffIcon from "@mui/icons-material/VisibilityOff";
import LockResetIcon from "@mui/icons-material/LockReset";
import ManageAccountsIcon from "@mui/icons-material/ManageAccounts";
import MailOutlineIcon from "@mui/icons-material/MailOutline";
import {
  adminChangePassword,
  adminUpdateAccount,
} from "../../api/apiClient";
import type { AdminProfileResponse } from "../../api/apiClient";

function computeStrength(password: string): { score: number; label: string; color: "error" | "warning" | "success" } {
  let score = 0;
  if (password.length >= 10) score += 25;
  if (/[A-Z]/.test(password)) score += 20;
  if (/[a-z]/.test(password)) score += 15;
  if (/\d/.test(password)) score += 20;
  if (/[^A-Za-z0-9]/.test(password)) score += 20;
  if (score >= 80) return { score, label: "Strong", color: "success" };
  if (score >= 50) return { score, label: "Fair", color: "warning" };
  return { score, label: "Weak", color: "error" };
}

export const AdminAccountPanel: React.FC<{
  token: string;
  profile: AdminProfileResponse | null;
  onTokenRefreshed: (newToken: string) => void;
  onProfileChanged: (overrideToken?: string) => void;
}> = ({ token, profile, onTokenRefreshed, onProfileChanged }) => {
  // Change Password state
  const [currentPwd, setCurrentPwd] = useState("");
  const [newPwd, setNewPwd] = useState("");
  const [confirmPwd, setConfirmPwd] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [pwdBusy, setPwdBusy] = useState(false);
  const [pwdMsg, setPwdMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Edit Username & Recovery Email state
  const [acctCurrentPwd, setAcctCurrentPwd] = useState("");
  const [showAcctPwd, setShowAcctPwd] = useState(false);
  const [newUsername, setNewUsername] = useState(profile?.username || "");
  const [newRecoveryEmail, setNewRecoveryEmail] = useState(profile?.recoveryEmail || "");
  const [acctBusy, setAcctBusy] = useState(false);
  const [acctMsg, setAcctMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);

  useEffect(() => {
    if (profile) {
      setNewUsername((prev) => prev || profile.username);
      setNewRecoveryEmail((prev) => prev || profile.recoveryEmail);
    }
  }, [profile]);

  const strength = computeStrength(newPwd);

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwdMsg(null);
    if (newPwd !== confirmPwd) {
      setPwdMsg({ type: "error", text: "New password and confirm password do not match." });
      return;
    }
    setPwdBusy(true);
    try {
      const res = await adminChangePassword(currentPwd, newPwd, confirmPwd, token);
      const nextToken = res.data?.token || token;
      if (res.data?.token) {
        onTokenRefreshed(res.data.token);
      }
      setPwdMsg({ type: "success", text: res.data.message || "Password changed successfully." });
      setCurrentPwd("");
      setNewPwd("");
      setConfirmPwd("");
      onProfileChanged(nextToken);
    } catch (err: any) {
      setPwdMsg({ type: "error", text: err.response?.data?.error || "Failed to update password." });
    } finally {
      setPwdBusy(false);
    }
  };

  const handleUpdateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setAcctMsg(null);
    setAcctBusy(true);
    try {
      const res = await adminUpdateAccount(
        acctCurrentPwd,
        newUsername.trim() || undefined,
        newRecoveryEmail.trim() || undefined,
        token
      );
      const nextToken = res.data?.token || token;
      if (res.data?.token) {
        onTokenRefreshed(res.data.token);
      }
      setAcctMsg({ type: "success", text: res.data.message || "Admin account updated." });
      setAcctCurrentPwd("");
      onProfileChanged(nextToken);
    } catch (err: any) {
      setAcctMsg({ type: "error", text: err.response?.data?.error || "Failed to update account details." });
    } finally {
      setAcctBusy(false);
    }
  };

  return (
    <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", lg: "1fr 1fr" }, gap: 2.5 }}>
      {/* Change Password Card */}
      <Card>
        <CardContent sx={{ p: 3 }}>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1.2, mb: 2 }}>
            <LockResetIcon color="primary" />
            <Box>
              <Typography variant="h6">Change Password</Typography>
              <Typography variant="caption" color="text.secondary">
                Stored salted with PBKDF2-SHA256. Updating revokes all other active sessions.
              </Typography>
            </Box>
          </Box>

          {pwdMsg && <Alert severity={pwdMsg.type} sx={{ mb: 2 }}>{pwdMsg.text}</Alert>}

          <Box component="form" onSubmit={handleChangePassword} sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
            <TextField
              id="admin-current-password"
              label="Current Password"
              type={showPwd ? "text" : "password"}
              value={currentPwd}
              onChange={(e) => setCurrentPwd(e.target.value)}
              required
              size="small"
              autoComplete="new-password"
            />
            <TextField
              id="admin-new-password"
              label="New Password"
              type={showPwd ? "text" : "password"}
              value={newPwd}
              onChange={(e) => setNewPwd(e.target.value)}
              required
              size="small"
              autoComplete="new-password"
              helperText="Min 10 chars with uppercase, lowercase, number, and symbol."
              InputProps={{
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton
                      id="admin-toggle-password-visibility"
                      size="small"
                      onClick={() => setShowPwd((v) => !v)}
                      aria-label={showPwd ? "Hide passwords" : "Show passwords"}
                    >
                      {showPwd ? <VisibilityOffIcon fontSize="small" /> : <VisibilityIcon fontSize="small" />}
                    </IconButton>
                  </InputAdornment>
                ),
              }}
            />
            {newPwd && (
              <Box>
                <Box sx={{ display: "flex", justifyContent: "space-between", mb: 0.5 }}>
                  <Typography variant="caption" color="text.secondary">Strength</Typography>
                  <Typography variant="caption" color={`${strength.color}.main`} sx={{ fontWeight: 700 }}>
                    {strength.label}
                  </Typography>
                </Box>
                <LinearProgress variant="determinate" value={strength.score} color={strength.color} sx={{ height: 6, borderRadius: 3 }} />
              </Box>
            )}
            <TextField
              id="admin-confirm-password"
              label="Confirm New Password"
              type={showPwd ? "text" : "password"}
              value={confirmPwd}
              onChange={(e) => setConfirmPwd(e.target.value)}
              required
              size="small"
              autoComplete="new-password"
              error={confirmPwd.length > 0 && confirmPwd !== newPwd}
              helperText={confirmPwd.length > 0 && confirmPwd !== newPwd ? "Passwords do not match." : " "}
            />
            <Button
              id="admin-change-password-submit"
              type="submit"
              variant="contained"
              disabled={pwdBusy}
            >
              {pwdBusy ? "Updating Password..." : "Update Password"}
            </Button>
          </Box>
        </CardContent>
      </Card>

      {/* Edit Username & Recovery Email Card */}
      <Card>
        <CardContent sx={{ p: 3 }}>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1.2, mb: 2 }}>
            <ManageAccountsIcon color="secondary" />
            <Box>
              <Typography variant="h6">Username & Recovery Email</Typography>
              <Typography variant="caption" color="text.secondary">
                Used for Forgot Username, Forgot Password links, and security change alerts.
              </Typography>
            </Box>
          </Box>

          <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1, mb: 2 }}>
            <Chip
              icon={<MailOutlineIcon />}
              size="small"
              color={profile?.emailDeliveryConfigured ? "success" : "warning"}
              variant="outlined"
              label={`Email Transport: ${profile?.emailTransport || "Not Configured"}`}
            />
            <Chip size="small" variant="outlined" label={`Session v${profile?.tokenVersion ?? 1}`} />
            {profile?.lastLoginAtUtc && (
              <Chip
                size="small"
                variant="outlined"
                label={`Last Login: ${new Date(profile.lastLoginAtUtc).toLocaleString()}`}
              />
            )}
          </Box>

          <Divider sx={{ mb: 2 }} />

          {acctMsg && <Alert severity={acctMsg.type} sx={{ mb: 2 }}>{acctMsg.text}</Alert>}

          <Box component="form" onSubmit={handleUpdateAccount} sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
            <TextField
              id="admin-edit-username"
              label="Administrator Username"
              value={newUsername}
              onChange={(e) => setNewUsername(e.target.value)}
              size="small"
              placeholder={profile?.username}
            />
            <TextField
              id="admin-edit-recovery-email"
              label="Recovery Email (e.g. Gmail)"
              type="email"
              value={newRecoveryEmail}
              onChange={(e) => setNewRecoveryEmail(e.target.value)}
              size="small"
              placeholder={profile?.recoveryEmail || "your_email@gmail.com"}
            />
            <TextField
              id="admin-account-current-password"
              label="Confirm Current Password"
              type={showAcctPwd ? "text" : "password"}
              value={acctCurrentPwd}
              onChange={(e) => setAcctCurrentPwd(e.target.value)}
              required
              size="small"
              autoComplete="new-password"
              InputProps={{
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton
                      id="admin-toggle-account-pwd-visibility"
                      size="small"
                      onClick={() => setShowAcctPwd((v) => !v)}
                      aria-label={showAcctPwd ? "Hide password" : "Show password"}
                    >
                      {showAcctPwd ? <VisibilityOffIcon fontSize="small" /> : <VisibilityIcon fontSize="small" />}
                    </IconButton>
                  </InputAdornment>
                ),
              }}
            />
            <Button
              id="admin-save-account-submit"
              type="submit"
              variant="contained"
              color="secondary"
              disabled={acctBusy}
            >
              {acctBusy ? "Saving..." : "Save Account Details"}
            </Button>
          </Box>
        </CardContent>
      </Card>
    </Box>
  );
};
