export const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:3002";

export type UserRole = "MEMBER" | "ADMIN";

export type UserProfile = {
  id: number;
  username: string;
  email: string;
  fullName: string | null;
  bio: string | null;
  avatarUrl: string | null;
  role: UserRole;
  createdAt?: string;
};

export type IdeaAuthor = {
  id?: number;
  username: string;
  fullName: string | null;
  avatarUrl?: string | null;
};

export type IdeaStatus = "PENDING" | "APPROVED" | "REJECTED" | "ARCHIVED";

export type Idea = {
  id: number;
  userId: number;
  title: string;
  description: string;
  category: string;
  status: IdeaStatus;
  isFeatured: boolean;
  rejectionReason?: string | null;
  createdAt: string;
  publishedAt?: string | null;
  updatedAt?: string;
  user?: IdeaAuthor;
  _count?: {
    votes: number;
    comments: number;
  };
  hasVoted?: boolean;
};

export type CommentItem = {
  id: number;
  userId: number;
  ideaId: number;
  content: string;
  createdAt: string;
  updatedAt: string;
  user?: IdeaAuthor;
  idea?: {
    id: number;
    title: string;
    status: IdeaStatus;
  };
};

export type CommunityStats = {
  ideasCount: number;
  votesCount: number;
  contributorsCount: number;
};

export const CATEGORIES = ["Technology", "Events", "Campus Life"] as const;

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("token");
}

export function setToken(token: string) {
  if (typeof window === "undefined") return;
  localStorage.setItem("token", token);
}

export function clearToken() {
  if (typeof window === "undefined") return;
  localStorage.removeItem("token");
}

export function getErrorMessage(err: unknown, fallback: string): string {
  if (err instanceof Error && err.message.trim()) {
    return err.message;
  }
  return fallback;
}

export async function parseErrorMessage(
  res: Response,
  fallback = "Something went wrong."
): Promise<string> {
  try {
    const text = await res.text();
    if (!text) return fallback;
    const data = JSON.parse(text) as { message?: string | string[] };
    if (Array.isArray(data?.message)) {
      return data.message.join(", ");
    }
    if (typeof data?.message === "string" && data.message.trim()) {
      return data.message;
    }
    return fallback;
  } catch {
    return fallback;
  }
}

function authHeaders(token?: string | null, json = false): HeadersInit {
  const headers: Record<string, string> = {};
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  if (json) {
    headers["Content-Type"] = "application/json";
  }
  return headers;
}

export async function getIdeas(params?: {
  search?: string;
  category?: string;
  sort?: "recent" | "popular";
}): Promise<Idea[]> {
  const query = new URLSearchParams();
  if (params?.search?.trim()) query.set("search", params.search.trim());
  if (params?.category && params.category !== "All") {
    query.set("category", params.category);
  }
  if (params?.sort) query.set("sort", params.sort);

  const qs = query.toString();
  const response = await fetch(`${API_URL}/ideas${qs ? `?${qs}` : ""}`, {
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(await parseErrorMessage(response, "Failed to fetch ideas"));
  }

  return response.json();
}

export async function getStats(): Promise<CommunityStats> {
  const response = await fetch(`${API_URL}/ideas/stats`, {
    cache: "no-store",
  });

  if (!response.ok) {
    return { ideasCount: 0, votesCount: 0, contributorsCount: 0 };
  }

  return response.json();
}

export async function getIdeaById(
  id: number,
  token?: string | null
): Promise<Idea> {
  const response = await fetch(`${API_URL}/ideas/${id}`, {
    headers: authHeaders(token),
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(await parseErrorMessage(response, "Unable to load idea"));
  }

  return response.json();
}

export async function getMyIdeas(token: string): Promise<Idea[]> {
  const response = await fetch(`${API_URL}/ideas/mine`, {
    headers: authHeaders(token),
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(
      await parseErrorMessage(response, "Unable to load your ideas")
    );
  }

  return response.json();
}

export async function createIdea(
  token: string,
  payload: { title: string; description: string; category: string }
): Promise<Idea> {
  const response = await fetch(`${API_URL}/ideas`, {
    method: "POST",
    headers: authHeaders(token, true),
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw new Error(
      await parseErrorMessage(response, "Unable to submit idea")
    );
  }

  return response.json();
}

export async function updateIdea(
  token: string,
  id: number,
  payload: { title?: string; description?: string; category?: string }
): Promise<Idea> {
  const response = await fetch(`${API_URL}/ideas/${id}`, {
    method: "PATCH",
    headers: authHeaders(token, true),
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw new Error(
      await parseErrorMessage(response, "Unable to update idea")
    );
  }

  return response.json();
}

export async function deleteIdea(token: string, id: number): Promise<void> {
  const response = await fetch(`${API_URL}/ideas/${id}`, {
    method: "DELETE",
    headers: authHeaders(token),
  });

  if (!response.ok) {
    throw new Error(
      await parseErrorMessage(response, "Unable to delete idea")
    );
  }
}

export async function toggleVote(
  token: string,
  ideaId: number,
  currentlyVoted: boolean
): Promise<{ voted: boolean; voteCount: number }> {
  const response = await fetch(`${API_URL}/ideas/${ideaId}/vote`, {
    method: currentlyVoted ? "DELETE" : "POST",
    headers: authHeaders(token),
  });

  if (!response.ok) {
    throw new Error(
      await parseErrorMessage(response, "Unable to update vote")
    );
  }

  return response.json();
}

export async function getComments(
  ideaId: number,
  token?: string | null
): Promise<CommentItem[]> {
  const response = await fetch(`${API_URL}/comments/${ideaId}`, {
    headers: authHeaders(token),
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(
      await parseErrorMessage(response, "Unable to load comments")
    );
  }

  return response.json();
}

export async function createComment(
  token: string,
  ideaId: number,
  content: string
): Promise<CommentItem> {
  const response = await fetch(`${API_URL}/comments/${ideaId}`, {
    method: "POST",
    headers: authHeaders(token, true),
    body: JSON.stringify({ content }),
  });

  if (!response.ok) {
    throw new Error(
      await parseErrorMessage(response, "Unable to post comment")
    );
  }

  return response.json();
}

export async function updateComment(
  token: string,
  commentId: number,
  content: string
): Promise<CommentItem> {
  const response = await fetch(`${API_URL}/comments/${commentId}`, {
    method: "PATCH",
    headers: authHeaders(token, true),
    body: JSON.stringify({ content }),
  });

  if (!response.ok) {
    throw new Error(
      await parseErrorMessage(response, "Unable to update comment")
    );
  }

  return response.json();
}

export async function deleteComment(
  token: string,
  commentId: number
): Promise<void> {
  const response = await fetch(`${API_URL}/comments/${commentId}`, {
    method: "DELETE",
    headers: authHeaders(token),
  });

  if (!response.ok) {
    throw new Error(
      await parseErrorMessage(response, "Unable to delete comment")
    );
  }
}

export async function loginUser(payload: {
  email: string;
  password: string;
}): Promise<{ access_token: string; user: UserProfile }> {
  const response = await fetch(`${API_URL}/auth/login`, {
    method: "POST",
    headers: authHeaders(null, true),
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw new Error(
      await parseErrorMessage(response, "Invalid email or password")
    );
  }

  return response.json();
}

export async function registerUser(payload: {
  username: string;
  email: string;
  password: string;
  fullName?: string;
}): Promise<UserProfile> {
  const response = await fetch(`${API_URL}/users/register`, {
    method: "POST",
    headers: authHeaders(null, true),
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw new Error(
      await parseErrorMessage(response, "Registration failed")
    );
  }

  return response.json();
}

export async function getProfile(token: string): Promise<UserProfile> {
  const response = await fetch(`${API_URL}/users/profile`, {
    headers: authHeaders(token),
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(
      await parseErrorMessage(response, "Unable to load profile")
    );
  }

  return response.json();
}

export async function updateProfile(
  token: string,
  payload: {
    username?: string;
    fullName?: string;
    bio?: string;
    avatarUrl?: string;
  }
): Promise<UserProfile> {
  const response = await fetch(`${API_URL}/users/profile`, {
    method: "PATCH",
    headers: authHeaders(token, true),
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw new Error(
      await parseErrorMessage(response, "Unable to update profile")
    );
  }

  return response.json();
}

export async function getAdminIdeas(
  token: string,
  status?: string
): Promise<Idea[]> {
  const qs = status ? `?status=${encodeURIComponent(status)}` : "";
  const response = await fetch(`${API_URL}/ideas/admin/all${qs}`, {
    headers: authHeaders(token),
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(
      await parseErrorMessage(response, "Unable to load admin ideas")
    );
  }

  return response.json();
}

export async function adminActionIdea(
  token: string,
  id: number,
  action: "approve" | "reject" | "archive" | "feature" | "unfeature",
  reason?: string
): Promise<Idea> {
  const method = action === "unfeature" ? "DELETE" : "POST";
  const path = action === "unfeature" ? "feature" : action;

  const response = await fetch(`${API_URL}/ideas/${id}/${path}`, {
    method,
    headers: authHeaders(token, action === "reject"),
    ...(action === "reject" ? { body: JSON.stringify({ reason }) } : {}),
  });

  if (!response.ok) {
    throw new Error(
      await parseErrorMessage(response, `Failed to ${action} idea`)
    );
  }

  return response.json();
}

export async function getAdminComments(token: string): Promise<CommentItem[]> {
  const response = await fetch(`${API_URL}/comments/admin/all`, {
    headers: authHeaders(token),
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(
      await parseErrorMessage(response, "Unable to load comments")
    );
  }

  return response.json();
}
