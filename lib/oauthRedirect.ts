"use client";

export function getEmailOAuthRedirectUri(provider: "gmail" | "outlook") {
  return `${window.location.origin}/dashboard/settings?oauth=${provider}`;
}
