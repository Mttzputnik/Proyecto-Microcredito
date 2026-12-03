import { createSlice } from "@reduxjs/toolkit";

const SESSION_KEY = "microcredito-session";

function readStoredSession() {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const session = JSON.parse(raw);
    if (
      typeof session?.token !== "string" ||
      !session.token ||
      !session.user ||
      typeof session.user !== "object"
    ) {
      sessionStorage.removeItem(SESSION_KEY);
      return null;
    }
    return session;
  } catch {
    sessionStorage.removeItem(SESSION_KEY);
    return null;
  }
}

const initialSession = readStoredSession();

const authSlice = createSlice({
  name: "auth",
  initialState: {
    user: initialSession?.user || null,
    token: initialSession?.token || null,
    status: initialSession?.token ? "checking" : "anonymous",
  },
  reducers: {
    setSession: (state, action) => {
      state.user = action.payload.user;
      state.token = action.payload.token;
      state.status = "authenticated";
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(action.payload));
    },
    clearSession: (state) => {
      state.user = null;
      state.token = null;
      state.status = "anonymous";
      sessionStorage.removeItem(SESSION_KEY);
    },
  },
});

export const { setSession, clearSession } = authSlice.actions;
export default authSlice.reducer;
