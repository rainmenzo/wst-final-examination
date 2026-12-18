import { useEffect, useState } from "react";
import { supabase } from "./lib/supabase";

const initials = (name) => (name || "User").trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("");

export default function AccountCenter({ role = "Account", profile = null, onBack, title = "Profile & Settings", showAppearance = true }) {
  const [user, setUser] = useState(null);
  const [photo, setPhoto] = useState("");
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [theme, setTheme] = useState(() => {
    try { return localStorage.getItem("wst-theme") || document.documentElement.dataset.theme || "dark"; }
    catch { return "dark"; }
  });

  useEffect(() => {
    let active = true;
    supabase.auth.getUser().then(({ data }) => {
      if (!active) return;
      const current = data?.user || null;
      setUser(current);
      setPhoto(current?.user_metadata?.avatar_url || "");
    });
    return () => { active = false; };
  }, []);

  const changeTheme = (next) => {
    setTheme(next);
    document.documentElement.dataset.theme = next;
    document.documentElement.style.colorScheme = next;
    try { localStorage.setItem("wst-theme", next); } catch {}
  };

  const uploadPhoto = async (event) => {
    const file = event.target.files?.[0];
    if (!file || !user) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) { setError("Choose a JPG, PNG, or WebP image."); event.target.value = ""; return; }
    if (file.size > 5 * 1024 * 1024) { setError("Image must be 5 MB or smaller."); event.target.value = ""; return; }
    setUploading(true); setError(""); setMessage("");
    try {
      const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
      const path = `${user.id}/avatar.${ext}`;
      const { error: uploadError } = await supabase.storage.from("profile-photos").upload(path, file, { upsert: true, contentType: file.type });
      if (uploadError) throw uploadError;
      const { data: publicData } = supabase.storage.from("profile-photos").getPublicUrl(path);
      const avatarUrl = publicData.publicUrl;
      const { error: updateError } = await supabase.auth.updateUser({ data: { avatar_url: avatarUrl } });
      if (updateError) throw updateError;
      setPhoto(avatarUrl); setMessage("Profile picture updated.");
    } catch (err) {
      setError(err.message || "Unable to upload profile picture.");
    } finally { setUploading(false); event.target.value = ""; }
  };

  const name = profile?.name || user?.user_metadata?.full_name || user?.user_metadata?.name || user?.email || "Account";
  return (
    <section className="account-center">
      <div className="account-center-heading">
        <div><p className="account-center-eyebrow">{role.toUpperCase()} ACCOUNT</p><h1>{title}</h1><p>Manage your profile picture and display preferences.</p></div>
        <button type="button" className="account-center-back" onClick={onBack}>Back to workspace</button>
      </div>
      <div className="account-center-grid">
        <article className="account-center-card account-profile-card">
          <h2>Profile</h2>
          <div className="account-avatar-wrap">
            {photo ? <img className="account-avatar" src={photo} alt="Profile" /> : <div className="account-avatar account-avatar-fallback">{initials(name)}</div>}
            <div><strong>{name}</strong><span>{profile?.email || user?.email || "Signed-in account"}</span><small>{profile?.department || role}</small></div>
          </div>
          <label className="account-upload-button">
            {uploading ? "Uploading…" : "Change profile picture"}
            <input type="file" accept="image/*" onChange={uploadPhoto} disabled={uploading || !user} />
          </label>
          <p className="account-helper">JPG, PNG, or WebP · Maximum 5 MB.</p>
          {error && <p className="account-error" role="alert">{error}</p>}
          {message && <p className="account-success" role="status">{message}</p>}
        </article>
        {showAppearance && <article className="account-center-card">
          <h2>Appearance</h2>
          <p>Choose the display theme for your workspace.</p>
          <div className="account-theme-options">
            <button type="button" className={theme === "light" ? "selected" : ""} onClick={() => changeTheme("light")}><span className="theme-preview light-preview" />Light mode</button>
            <button type="button" className={theme === "dark" ? "selected" : ""} onClick={() => changeTheme("dark")}><span className="theme-preview dark-preview" />Dark mode</button>
          </div>
          <p className="account-helper">Your selection is saved on this device.</p>
        </article>}
      </div>
    </section>
  );
}
