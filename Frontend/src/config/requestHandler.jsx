import axios from "axios";

const getCookie = (name) => {
	const value = `; ${document.cookie}`;
	const parts = value.split(`; ${name}=`);
	if (parts.length === 2) return parts.pop().split(";").shift();
};

const api = axios.create({
	baseURL: "http://localhost:5000/api/v1",
	withCredentials: true,
});

api.interceptors.request.use(
	(config) => {
		if (config.method !== "get") {
			const csrfToken = getCookie("csrfToken");
			if (csrfToken) {
				config.headers["x-csrf-token"] = csrfToken;
			}
		}
		return config;
	},
	(error) => Promise.reject(error),
);

let isRefreshing = false;
let isRefreshingCsrf = false;
let failedQueue = [];
let failedQueueCsrf = [];

const processQueue = (error, token = null) => {
	failedQueue.forEach((prom) => {
		if (error) {
			prom.reject(error);
		} else {
			prom.resolve(token);
		}
	});
	failedQueue = [];
};

const csrfProcessQueue = (error, token = null) => {
	failedQueueCsrf.forEach((prom) => {
		if (error) {
			prom.reject(error);
		} else {
			prom.resolve(token);
		}
	});
	failedQueueCsrf = [];
};

api.interceptors.response.use(
	(response) => response,

	async (err) => {
		const originalRequest = err.config;

		console.log("🔥 Interceptor Error:", err);
		console.log("🔥 Status:", err.response?.status);
		console.log("🔥 URL:", err.config?.url);

		if (
			err.response &&
			[401, 403].includes(err.response.status) &&
			!originalRequest._retry &&
			!originalRequest.url.includes("/api/v1/users/refreshtoken")
		) {
			const errorCode = err.response.data?.code || "";

			if (errorCode.startsWith("CSRF_")) {
				if (isRefreshingCsrf) {
					return new Promise((resolve, reject) => {
						failedQueueCsrf.push({ resolve, reject });
					}).then(() => api(originalRequest));
				}

				originalRequest._retry = true;
				isRefreshingCsrf = true;

				try {
					await api.post("auth/refresh-csrf");
					csrfProcessQueue(null);
					return api(originalRequest);
				} catch (error) {
					csrfProcessQueue(error);
					console.log(
						"Failed to Refresh csrf TOken and retured a error with Promise",
					);
					return Promise.reject(error);
				} finally {
					isRefreshingCsrf = false;
				}
			}

			if (isRefreshing) {
				return new Promise((resolve, reject) => {
					failedQueue.push({ resolve, reject });
				}).then(() => api(originalRequest));
			}

			originalRequest._retry = true;
			isRefreshing = true;

			try {
				await api.post("users/refreshtoken");
				processQueue(null);

				return api(originalRequest);
			} catch (error) {
				processQueue(error);

				localStorage.removeItem("token");

				return Promise.reject(error);
			} finally {
				isRefreshing = false;
			}
		}

		return Promise.reject(err);
	},
);

export default api;
