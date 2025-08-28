"use client";

import { useEffect, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import Link from "next/link";
import { toast } from "react-hot-toast";
import { Eye } from "lucide-react";

interface PublicHand {
  id: string;
  game_id: string;
  board_number: number;
  dealer: string;
  vulnerability: string;
  results?: Array<{
    id: string;
    ns_pair: string;
    ew_pair: string;
    contract: string;
    declarer: string;
    result: number;
    score_ns: number;
    score_ew: number;
  }>;
}

interface PublicGame {
  id: string;
  name: string;
  created_by: string;
  created_at: string;
  hands: PublicHand[];
}

export default function PublicGamePage() {
  const params = useParams();
  const search = useSearchParams();
  const gameId = params.id as string;
  const token = search.get("t") || "";

  const [game, setGame] = useState<PublicGame | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      if (!token) {
        toast.error("Missing token");
        setIsLoading(false);
        return;
      }
      try {
        const base = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
        const resp = await fetch(
          `${base}/public/games/${gameId}?t=${encodeURIComponent(token)}`
        );
        if (!resp.ok) throw new Error("Invalid or expired link");
        const data = await resp.json();
        setGame(data);
      } catch (e: any) {
        toast.error(e.message || "Failed to load game");
      } finally {
        setIsLoading(false);
      }
    };
    load();
  }, [gameId, token]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  if (!game) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">
            Public game not available
          </h2>
          <p className="text-gray-600">Your link may be invalid or expired.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 py-8">
      <div className="container mx-auto px-4 max-w-6xl">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-900">{game.name}</h1>
          <p className="text-gray-600">Public View (read-only)</p>
        </div>

        <div className="grid md:grid-cols-3 gap-6 mb-8">
          <div className="card text-center">
            <div className="text-3xl font-bold text-primary-600 mb-2">
              {game.hands.length}
            </div>
            <div className="text-gray-600">Total Boards</div>
          </div>

          <div className="card text-center">
            <div className="text-3xl font-bold text-green-600 mb-2">
              {game.hands.reduce((t, h) => t + (h.results?.length || 0), 0)}
            </div>
            <div className="text-gray-600">Results Submitted</div>
          </div>

          <div className="card text-center">
            <div className="text-3xl font-bold text-purple-600 mb-2">
              {game.hands.filter((h) => (h.results?.length || 0) > 0).length}
            </div>
            <div className="text-gray-600">Boards with Results</div>
          </div>
        </div>

        <div className="mb-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">Boards</h2>
          {game.hands.length === 0 ? (
            <div className="text-center py-12 bg-white rounded-lg border-2 border-dashed border-gray-300">
              <div className="w-16 h-16 bg-gray-200 rounded-full flex items-center justify-center mx-auto mb-4">
                <Eye className="w-8 h-8 text-gray-400" />
              </div>
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                No boards yet
              </h3>
              <p className="text-gray-600">
                This game doesn't have any boards configured
              </p>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {game.hands.map((hand) => (
                <div key={hand.id} className="card">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-xl font-semibold text-gray-900">
                      Board {hand.board_number}
                    </h3>
                    <div className="text-sm text-gray-500">
                      {hand.results?.length || 0} results
                    </div>
                  </div>
                  <div className="space-y-3 mb-4 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Dealer:</span>
                      <span className="font-medium">{hand.dealer}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Vulnerability:</span>
                      <span className="font-medium">{hand.vulnerability}</span>
                    </div>
                  </div>
                  {hand.results && hand.results.length > 0 && (
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="border-b border-gray-200">
                            <th className="text-left py-2 px-2">NS</th>
                            <th className="text-left py-2 px-2">EW</th>
                            <th className="text-left py-2 px-2">Contract</th>
                            <th className="text-left py-2 px-2">Decl</th>
                            <th className="text-right py-2 px-2">Tricks</th>
                            <th className="text-right py-2 px-2">NS</th>
                            <th className="text-right py-2 px-2">EW</th>
                          </tr>
                        </thead>
                        <tbody>
                          {hand.results.map((r) => (
                            <tr key={r.id} className="border-b border-gray-100">
                              <td className="py-2 px-2">{r.ns_pair}</td>
                              <td className="py-2 px-2">{r.ew_pair}</td>
                              <td className="py-2 px-2">{r.contract}</td>
                              <td className="py-2 px-2">{r.declarer}</td>
                              <td className="py-2 px-2 text-right">
                                {r.result}
                              </td>
                              <td className="py-2 px-2 text-right">
                                {r.score_ns}
                              </td>
                              <td className="py-2 px-2 text-right">
                                {r.score_ew}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
