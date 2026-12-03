import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { BrowserRouter } from "react-router-dom";
import AppRoutes from "./routes/AppRoutes";
import { clearSession, setSession } from "./store/authSlice";
import { authService } from "./services/authService";

export default function App() {
  const dispatch = useDispatch();
  const token = useSelector((state) => state.auth.token);

  useEffect(() => {
    const handleUnauthorized = () => dispatch(clearSession());
    window.addEventListener("microcredito:unauthorized", handleUnauthorized);
    return () =>
      window.removeEventListener("microcredito:unauthorized", handleUnauthorized);
  }, [dispatch]);

  useEffect(() => {
    let active = true;
    if (token) {
      authService
        .getCurrentUser()
        .then((user) => {
          if (active) dispatch(setSession({ token, user }));
        })
        .catch(() => {
          if (active) dispatch(clearSession());
        });
    }
    return () => {
      active = false;
    };
  }, [dispatch, token]);

  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}
