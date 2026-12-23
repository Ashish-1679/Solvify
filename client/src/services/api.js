import axios from "axios";

const api = axios.create({
    baseURL:
        import.meta.env.VITE_API_URL ||
        "http://localhost:5000/api"
});

api.interceptors.request.use((config) => {

    const token = localStorage.getItem("token");

    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
});

api.interceptors.response.use(
    (response) => response,

    (error) => {
        const isAuthRequest =
            error.config?.url === "/login" ||
            error.config?.url === "/signUp";

        if (
            error.response?.status === 401 &&
            error.config?.headers?.Authorization &&
            !isAuthRequest
        ) {
            localStorage.removeItem("token");
            localStorage.removeItem("userId");

            if (
                window.location.pathname !== "/login" &&
                window.location.pathname !== "/signup"
            ) {
                window.location.href = "/login";
            }
        }

        return Promise.reject(error);
    }
);

export default api;