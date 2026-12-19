import React from "react";

const paths = {
  overview: "M3 3h8v8H3z M13 3h8v5h-8z M13 10h8v11h-8z M3 13h8v8H3z",
  subjects: "M4 4h16v16H4z M8 8h8 M8 12h8 M8 16h5",
  instructors: "M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2 M10 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8 M20 8v6 M23 11h-6",
  academic: "M4 5h16v15H4z M8 3v4 M16 3v4 M4 10h16",
  categories: "M4 6h16 M4 12h16 M4 18h16 M8 6v.01 M8 12v.01 M8 18v.01",
  classlists: "M8 6h13 M8 12h13 M8 18h13 M3 6h.01 M3 12h.01 M3 18h.01",
  strategies: "M12 3v18 M3 12h18 M5.6 5.6l12.8 12.8 M18.4 5.6 5.6 18.4",
  profile: "M20 21a8 8 0 0 0-16 0 M12 13a5 5 0 1 0 0-10 5 5 0 0 0 0 10",
  settings: "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8 M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-1.7 2.9-.2-.1a1.7 1.7 0 0 0-1.8.1l-.2.1h-3.4l-.1-.2a1.7 1.7 0 0 0-1.5-1l-.2.1-3-1.7.1-.2a1.7 1.7 0 0 0-.1-1.8l-.1-.2v-3.4l.2-.1a1.7 1.7 0 0 0 1-1.5l-.1-.2 1.7-3 .2.1a1.7 1.7 0 0 0 1.8-.1l.2-.1h3.4l.1.2a1.7 1.7 0 0 0 1.5 1l.2-.1 3 1.7-.1.2a1.7 1.7 0 0 0 .1 1.8l.1.2z",
};
function Icon({ name }) {
  return <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={paths[name] || paths.overview} /></svg>;
}
export default function AppSidebar({ role = "Workspace", active = "overview", onNavigate, onSignOut, onSwitchPortal, switchLabel = "Switch portal", items = [] }) {
  const workspace = items.length ? items : [{ id: "overview", label: "Dashboard", icon: "overview" }];
  return <aside className="wst-sidebar">
    <div className="wst-sidebar-brand"><div className="wst-sidebar-mark">WST</div><div><strong>WST LMS</strong><span>{role}</span></div></div>
    <div className="wst-sidebar-group"><span className="wst-sidebar-label">WORKSPACE</span>
      {workspace.map((item) => <button key={item.id} type="button" className={`wst-sidebar-link ${active === item.id ? "active" : ""}`} onClick={() => onNavigate(item.id)}><Icon name={item.icon}/><span>{item.label}</span></button>)}
    </div>
    <div className="wst-sidebar-bottom"><span className="wst-sidebar-label">ACCOUNT</span>
      <button type="button" className={`wst-sidebar-link ${active === "profile" ? "active" : ""}`} onClick={() => onNavigate("profile")}><Icon name="profile"/><span>My Profile</span></button>
      <button type="button" className={`wst-sidebar-link ${active === "settings" ? "active" : ""}`} onClick={() => onNavigate("settings")}><Icon name="settings"/><span>Settings</span></button>
      {onSwitchPortal && <button type="button" className="wst-sidebar-signout" onClick={onSwitchPortal}>{switchLabel}</button>}{onSignOut && <button type="button" className="wst-sidebar-signout" onClick={onSignOut}>Sign out</button>}
    </div>
  </aside>;
}
