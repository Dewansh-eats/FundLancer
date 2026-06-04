import { useState, useEffect } from "react";
import { Camera, CreditCard, Key, Settings, Shield, Bell } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";

import { useCurrentUser } from "@/hooks/useCurrentUser";
import { useToast } from "@/components/ui/use-toast";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api";

type Tab = "account" | "security" | "notifications" | "preferences" | "billing";

export default function Profile() {
  const [activeTab, setActiveTab] = useState<Tab>("account");
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);
  const [pwNew, setPwNew] = useState("");
  const [pwConfirm, setPwConfirm] = useState("");
  const [pwUpdating, setPwUpdating] = useState(false);
  const [emailAlerts, setEmailAlerts] = useState<boolean>(() => localStorage.getItem('settings.notifications.email') === '1');
  const [smsAlerts, setSmsAlerts] = useState<boolean>(() => localStorage.getItem('settings.notifications.sms') === '1');
  const [theme, setTheme] = useState<string>(() => localStorage.getItem('settings.preferences.theme') || 'light');
  const [language, setLanguage] = useState<string>(() => localStorage.getItem('settings.preferences.language') || 'English');

  const { user, loading } = useCurrentUser();
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const placeholder = "/placeholder.svg";
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    if (user) {
      setName(user.full_name || "");
      setAvatarUrl(user.avatar_url || null);
    }
  }, [user]);

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await api.post("/users/me/avatar", form, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      const updated = res.data as { avatar_url?: string | null };
      setAvatarUrl(updated.avatar_url || null);
      toast({ title: "Avatar updated" });
    } catch (e: any) {
      toast({ variant: "destructive", title: "Failed to upload avatar", description: e?.message ?? "" });
    } finally {
      // reset input so same file can be re-selected if needed
      e.currentTarget.value = "";
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("access_token"); // Clear the access token
    navigate("/login"); //
  };

  const handleSaveAccount = async () => {
    try {
      setSaving(true);
      const res = await api.patch("/users/me", { full_name: name });
      const updated = res.data as { full_name: string | null };
      // Обновляем локальное состояние сразу из ответа
      setName(updated.full_name || "");
      toast({ title: "Profile updated" });
    } catch (e: any) {
      toast({ variant: "destructive", title: "Failed to update profile", description: e?.message ?? "" });
    } finally {
      setSaving(false);
    }
  };

  const handleUpdatePassword = async () => {
    if (!pwNew) {
      alert("Enter new password");
      return;
    }
    if (pwNew !== pwConfirm) {
      alert("Passwords do not match");
      return;
    }
    try {
      setPwUpdating(true);
      await api.patch("/users/me", { password: pwNew });
      toast({ title: "Password updated" });
      setPwNew("");
      setPwConfirm("");
    } catch (e: any) {
      toast({ variant: "destructive", title: "Failed to change password", description: e?.message ?? "" });
    } finally {
      setPwUpdating(false);
    }
  };

  if (loading) {
    return (
      <div className="p-10 space-y-4">
        <div className="h-8 w-40 bg-muted rounded" />
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
          <div className="md:col-span-4 space-y-4">
            <div className="h-64 bg-muted rounded" />
            <div className="h-48 bg-muted rounded" />
          </div>
          <div className="md:col-span-8">
            <div className="h-80 bg-muted rounded" />
          </div>
        </div>
      </div>
    );
  }

  if (!user) {
    return <div className="p-10 text-center text-red-500">Not authenticated</div>;
  }

  return (
    <div className="bg-background py-6">
      <div className="w-full px-6 md:pl-8">
        <h1 className="text-4xl font-bold text-foreground mb-8">User Settings</h1>
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
          <aside className="md:col-span-4 space-y-6">
            <div className="bg-card rounded-xl shadow-md hover:shadow-lg transition-shadow p-6 text-center">
              <div className="relative inline-block">
                <img
                  src={avatarUrl || placeholder}
                  alt="User avatar"
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  onError={(e) => {
                    const target = e.currentTarget as HTMLImageElement;
                    if (target.src !== placeholder) {
                      target.src = placeholder;
                    }
                  }}
                  className="h-32 w-32 rounded-full object-cover ring-4 ring-primary ring-offset-2 transition-transform duration-200 hover:scale-105"
                />
                <label
                  htmlFor="avatarUpload"
                  className="absolute bottom-0 right-0 bg-primary p-2 rounded-full cursor-pointer hover:bg-primary/80 transition-colors"
                >
                  <Camera className="h-6 w-6 text-primary-foreground" />
                </label>
                <input id="avatarUpload" type="file" accept="image/*" onChange={handleAvatarChange} className="hidden" />
              </div>
              <h2 className="mt-4 text-2xl font-semibold text-foreground">{name || user.full_name}</h2>
              <p className="text-muted-foreground">{user.email}</p>
            </div>
            <nav className="bg-card rounded-xl shadow-md p-4 space-y-2 border border-border">
              {[
                { id: "account", label: "Account", icon: Settings },
                { id: "security", label: "Security", icon: Shield },
                { id: "notifications", label: "Notifications", icon: Bell },
                { id: "preferences", label: "Preferences", icon: Key },
                { id: "billing", label: "Billing", icon: CreditCard },
              ].map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id as Tab)}
                    className={`flex items-center w-full gap-3 px-4 py-3 rounded-lg transition-colors ${
                      isActive
                        ? "bg-primary text-primary-foreground"
                        : "hover:bg-muted text-foreground"
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                    <span className="font-medium">{tab.label}</span>
                  </button>
                );
              })}
            </nav>
          </aside>

          <section className="md:col-span-8">
            <div className="bg-card rounded-xl shadow-md p-6 border border-border transition-shadow hover:shadow-lg">
              {activeTab === "account" && (
                <div className="space-y-6">
                  <h3 className="text-2xl font-semibold text-foreground">Account Details</h3>
                  <form className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-foreground">Name</label>
                      <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Your full name" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-foreground">Email</label>
                      <Input value={user.email || ""} readOnly className="opacity-80" />
                    </div>
                    <div className="flex items-center mt-4 gap-3">
                      <Button variant="default" onClick={handleSaveAccount} disabled={saving}>
                        {saving ? "Saving..." : "Save Account"}
                      </Button>
                      <Button
                        variant="destructive"
                        onClick={handleLogout}
                      >
                        Logout
                      </Button>
                    </div>
                  </form>
                </div>
              )}
              {activeTab === "security" && (
                <div className="space-y-6">
                  <h3 className="text-2xl font-semibold text-foreground">Security Settings</h3>
                  <form className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-foreground">New Password</label>
                      <Input type="password" value={pwNew} onChange={(e) => setPwNew(e.target.value)} />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-foreground">Confirm New Password</label>
                      <Input type="password" value={pwConfirm} onChange={(e) => setPwConfirm(e.target.value)} />
                    </div>
                    <Button variant="default" className="mt-4" onClick={handleUpdatePassword} disabled={pwUpdating}>
                      {pwUpdating ? "Updating..." : "Update Password"}
                    </Button>
                  </form>
                </div>
              )}
              {activeTab === "notifications" && (
                <div className="space-y-6">
                  <h3 className="text-2xl font-semibold text-foreground">Notification Preferences</h3>
                  <form className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-foreground">Email Alerts</span>
                      <Switch checked={emailAlerts} onCheckedChange={(v) => setEmailAlerts(v)} />
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-foreground">SMS Notifications</span>
                      <Switch checked={smsAlerts} onCheckedChange={(v) => setSmsAlerts(v)} />
                    </div>
                    <Button
                      variant="default"
                      className="mt-4"
                      onClick={() => {
                        localStorage.setItem('settings.notifications.email', emailAlerts ? '1' : '0');
                        localStorage.setItem('settings.notifications.sms', smsAlerts ? '1' : '0');
                        toast({ title: 'Notification settings saved' });
                      }}
                    >
                      Save Notifications
                    </Button>
                  </form>
                </div>
              )}
              {activeTab === "preferences" && (
                <div className="space-y-6">
                  <h3 className="text-2xl font-semibold text-foreground">App Preferences</h3>
                  <form className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-foreground">Theme</label>
                      <select
                        className="mt-1 w-full border border-border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary transition"
                        value={theme}
                        onChange={(e) => setTheme(e.target.value)}
                      >
                        <option value="light">Light</option>
                        <option value="dark">Dark</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-foreground">Language</label>
                      <select
                        className="mt-1 w-full border border-border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary transition"
                        value={language}
                        onChange={(e) => setLanguage(e.target.value)}
                      >
                        <option value="English">English</option>
                        <option value="Czech">Czech</option>
                        <option value="Russian">Russian</option>
                      </select>
                    </div>
                    <Button
                      variant="default"
                      className="mt-4"
                      onClick={() => {
                        localStorage.setItem('settings.preferences.theme', theme);
                        localStorage.setItem('settings.preferences.language', language);
                        const root = document.documentElement;
                        if (theme === 'dark') root.classList.add('dark');
                        else root.classList.remove('dark');
                        toast({ title: 'Preferences saved' });
                      }}
                    >
                      Save Preferences
                    </Button>
                  </form>
                </div>
              )}
              {activeTab === "billing" && (
                <div className="space-y-6">
                  <h3 className="text-2xl font-semibold text-foreground">Billing & API Keys</h3>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-foreground">Card on File</label>
                      <p className="mt-1 text-muted-foreground">**** **** **** 1234</p>
                      <Button variant="outline" className="mt-2">
                        Update Card
                      </Button>
                    </div>
                    <div className="pt-4 border-t border-border">
                      <h4 className="text-lg font-medium text-foreground mb-2">API Keys</h4>
                      <p className="text-muted-foreground mb-2">Keep your key secret.</p>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          readOnly
                          value="sk-********************************"
                          className="flex-1 border border-border rounded-lg px-3 py-2 bg-muted focus:outline-none"
                        />
                        <Button variant="outline">Copy</Button>
                        <Button variant="destructive">Revoke</Button>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
