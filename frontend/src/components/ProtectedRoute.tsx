import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { Spinner } from "./Spinner";

export function ProtectedRoute() {
    const { user, isLoading } = useAuth();
    if (isLoading) return <main id="main-content" tabIndex={-1}><Spinner /></main>;
    return user ? <Outlet /> : <Navigate to="/welcome" replace />; 
}