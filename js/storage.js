const KEY = "raky-ky-prefs-v2";

export const loadPrefs = () => {
  if (!window.localStorage) return {};
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return {};
    const data = JSON.parse(raw);
    return {
      leaderLast: data.leaderLast || "",
      leaderFirst: data.leaderFirst || "",
      site: data.site || "",
    };
  } catch (err) {
    return {};
  }
};

export const savePrefs = (next) => {
  if (!window.localStorage) return;
  const current = loadPrefs();
  const merged = {
    leaderLast: next.leaderLast ?? current.leaderLast ?? "",
    leaderFirst: next.leaderFirst ?? current.leaderFirst ?? "",
    site: next.site ?? current.site ?? "",
  };
  try {
    localStorage.setItem(KEY, JSON.stringify(merged));
  } catch (err) {
    // ignore
  }
};
