const BASE_URL = process.env.EXPO_PUBLIC_API_BASE_URL ?? "http://localhost:3000";

export class ApiError extends Error {
    constructor(
        public readonly statusCode: number,
        message: string
    ) {
        super(message);
        this.name = "ApiError";
    }
}

async function request<T>(
    path: string,
    init: RequestInit = {},
    token?: string
): Promise<T> {
    const headers: Record<string, string> = {
        "Content-Type": "application/json",
        ...(init.headers as Record<string, string> ?? {}),
    };

    if (token) {
        headers["Authorization"] = `Bearer ${token}`;
    }

    const response = await fetch(`${BASE_URL}${path}`, {
        ...init,
        headers,
    });

    if (!response.ok) {
        let message = `HTTP ${response.status}`;
        try {
            const body = await response.json() as { message?: string };
            if (body.message) message = body.message;
        } catch {
            // ignore parse errors
        }
        throw new ApiError(response.status, message);
    }

    return response.json() as Promise<T>;
}

export const apiClient = {
    get: <T>(path: string, token?: string) =>
        request<T>(path, { method: "GET" }, token),

    post: <T>(path: string, body: unknown, token?: string) =>
        request<T>(path, { method: "POST", body: JSON.stringify(body) }, token),

    put: <T>(path: string, body: unknown, token?: string) =>
        request<T>(path, { method: "PUT", body: JSON.stringify(body) }, token),

    patch: <T>(path: string, body: unknown, token?: string) =>
        request<T>(path, { method: "PATCH", body: JSON.stringify(body) }, token),

    delete: <T>(path: string, token?: string) =>
        request<T>(path, { method: "DELETE" }, token),
};
