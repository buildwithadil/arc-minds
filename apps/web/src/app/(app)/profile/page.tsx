"use client";
import { useState, FormEvent } from "react";
import { useAuth } from "@/lib/auth";
import { api, ApiError } from "@/lib/api";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Badge } from "@/components/ui/Badge";
import { useToast } from "@/components/ui/Toast";

const ROLE_BADGE: Record<string, "info" | "warning" | "neutral"> = {
  admin: "info",
  supervisor: "warning",
  officer: "neutral",
};

export default function ProfilePage() {
  const { officer } = useAuth();
  const { toast } = useToast();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [saving, setSaving] = useState(false);

  const handleChangePassword = async (e: FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) { toast("New passwords do not match", "error"); return; }
    if (newPassword.length < 8) { toast("New password must be at least 8 characters", "error"); return; }
    setSaving(true);
    try {
      await api.auth.changePassword(currentPassword, newPassword);
      toast("Password changed successfully", "success");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      toast(err instanceof ApiError ? err.message : "Failed to change password", "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto space-y-6 animate-fade-in">
      <div>
        <h1 className="text-title text-[var(--color-text)]">Profile</h1>
        <p className="text-footnote mt-1">Your account details and security settings</p>
      </div>

      {/* Account card */}
      <Card className="space-y-5">
        <h2 className="text-caption">Account Information</h2>
        <div className="flex items-center gap-4">
          <div
            className="w-14 h-14 rounded-full flex items-center justify-center flex-shrink-0 text-[var(--color-brand)]"
            style={{ background: "var(--color-brand-tint)" }}
          >
            <span className="text-xl font-bold">
              {officer?.name?.charAt(0)?.toUpperCase() || "O"}
            </span>
          </div>
          <div>
            <p className="text-[17px] font-semibold text-[var(--color-text)]">{officer?.name}</p>
            <p className="text-footnote">{officer?.email}</p>
          </div>
        </div>
        <div
          className="grid grid-cols-2 gap-4 pt-4"
          style={{ borderTop: "1px solid var(--color-separator)" }}
        >
          <div>
            <p className="text-caption mb-1">Role</p>
            <Badge variant={ROLE_BADGE[officer?.role || "officer"] || "neutral"} className="capitalize">
              {officer?.role}
            </Badge>
          </div>
          <div>
            <p className="text-caption mb-1">Officer ID</p>
            <p className="text-[11px] font-mono text-[var(--color-text-tertiary)]">{officer?.id}</p>
          </div>
        </div>
      </Card>

      {/* Change password */}
      <Card className="space-y-4">
        <h2 className="text-caption">Change Password</h2>
        <form onSubmit={handleChangePassword} className="space-y-4">
          <Input
            label="Current Password"
            type="password"
            value={currentPassword}
            onChange={e => setCurrentPassword(e.target.value)}
            required
            autoComplete="current-password"
            placeholder="••••••••"
          />
          <Input
            label="New Password"
            type="password"
            value={newPassword}
            onChange={e => setNewPassword(e.target.value)}
            required
            autoComplete="new-password"
            placeholder="Minimum 8 characters"
          />
          <Input
            label="Confirm New Password"
            type="password"
            value={confirmPassword}
            onChange={e => setConfirmPassword(e.target.value)}
            required
            autoComplete="new-password"
            placeholder="Repeat new password"
          />
          <Button type="submit" loading={saving}>Update Password</Button>
        </form>
      </Card>
    </div>
  );
}
