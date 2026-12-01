"use client";

import { useCallback, useEffect, useState } from "react";
import { usePlaidLink, PlaidLinkOnSuccess } from "react-plaid-link";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080";

interface PlaidLinkProps {
  onSuccess: () => void;
}

export default function PlaidLink({ onSuccess }: PlaidLinkProps) {
  const [linkToken, setLinkToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch(`${API_URL}/plaid/link-token`, { method: "POST" })
      .then((r) => r.json())
      .then((d) => setLinkToken(d.link_token))
      .catch(() => setError("Failed to initialize account linking."));
  }, []);

  const handleSuccess = useCallback<PlaidLinkOnSuccess>(
    async (public_token) => {
      if (!public_token) return;
      setLoading(true);
      setError(null);
      try {
        await fetch(`${API_URL}/plaid/exchange-token`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ public_token }),
        });
        onSuccess();
      } catch {
        setError("Failed to link account. Please try again.");
      } finally {
        setLoading(false);
      }
    },
    [onSuccess]
  );

  const { open, ready } = usePlaidLink({
    token: linkToken ?? "",
    onSuccess: handleSuccess,
  });

  if (error) {
    return <p className="text-sm text-negative">{error}</p>;
  }

  return (
    <button
      onClick={() => open()}
      disabled={!ready || loading}
      className="px-6 py-3 bg-accent text-canvas font-medium text-sm rounded-lg disabled:opacity-40 hover:opacity-90 transition-opacity"
    >
      {loading ? "Linking…" : "Connect Account"}
    </button>
  );
}
