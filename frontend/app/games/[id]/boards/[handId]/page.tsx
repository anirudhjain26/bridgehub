"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { toast } from "react-hot-toast";
import { resultsAPI, Hand, gamesAPI, Result } from "@/lib/api";
import { ArrowLeft, Table, ChevronUp, ChevronDown } from "lucide-react";

type SortField =
  | "ns_pair"
  | "ew_pair"
  | "contract"
  | "declarer"
  | "result"
  | "score_ns"
  | "score_ew";
type SortDirection = "asc" | "desc";

export default function BoardResultsPage() {
  const params = useParams();
  const gameId = params.id as string;
  const handId = params.handId as string;

  const [hand, setHand] = useState<Hand | null>(null);
  const [results, setResults] = useState<Result[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [sortField, setSortField] = useState<SortField>("score_ns");
  const [sortDirection, setSortDirection] = useState<SortDirection>("desc");

  useEffect(() => {
    const load = async () => {
      try {
        const gameRes = await gamesAPI.get(gameId);
        const h = gameRes.data.hands.find((x: any) => x.id === handId) as
          | Hand
          | undefined;
        if (h) setHand(h);
        const resRes = await resultsAPI.getHandResults(handId);
        setResults(resRes.data);
      } catch (e) {
        toast.error("Failed to load board results");
      } finally {
        setIsLoading(false);
      }
    };
    load();
  }, [gameId, handId]);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortDirection("desc");
    }
  };

  const getSortedResults = () => {
    return [...results].sort((a, b) => {
      let aValue: any, bValue: any;

      switch (sortField) {
        case "ns_pair":
        case "ew_pair":
        case "contract":
        case "declarer":
          aValue = a[sortField].toLowerCase();
          bValue = b[sortField].toLowerCase();
          break;
        case "result":
        case "score_ns":
        case "score_ew":
          aValue = a[sortField];
          bValue = b[sortField];
          break;
        default:
          return 0;
      }

      if (aValue < bValue) return sortDirection === "asc" ? -1 : 1;
      if (aValue > bValue) return sortDirection === "asc" ? 1 : -1;
      return 0;
    });
  };

  const getSortIcon = (field: SortField) => {
    if (sortField !== field) {
      return <ChevronUp className="w-4 h-4 text-gray-400" />;
    }
    return sortDirection === "asc" ? (
      <ChevronUp className="w-4 h-4 text-primary-600" />
    ) : (
      <ChevronDown className="w-4 h-4 text-primary-600" />
    );
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 py-8">
        <div className="container mx-auto px-4 max-w-4xl">
          {/* Header Skeleton */}
          <div className="mb-6">
            <div className="h-6 w-32 bg-gray-200 rounded animate-pulse mb-4"></div>
            <div className="h-10 w-64 bg-gray-200 rounded animate-pulse mb-2"></div>
            <div className="h-5 w-48 bg-gray-200 rounded animate-pulse"></div>
          </div>

          {/* Table Skeleton */}
          <div className="card">
            <div className="space-y-3">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="flex items-center space-x-4 py-3">
                  <div className="h-6 w-20 bg-gray-200 rounded animate-pulse"></div>
                  <div className="h-6 w-20 bg-gray-200 rounded animate-pulse"></div>
                  <div className="h-6 w-16 bg-gray-200 rounded animate-pulse"></div>
                  <div className="h-6 w-16 bg-gray-200 rounded animate-pulse"></div>
                  <div className="h-6 w-12 bg-gray-200 rounded animate-pulse ml-auto"></div>
                  <div className="h-6 w-16 bg-gray-200 rounded animate-pulse"></div>
                  <div className="h-6 w-16 bg-gray-200 rounded animate-pulse"></div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!hand) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">
            Board not found
          </h2>
          <Link href={`/games/${gameId}`} className="btn-primary">
            Back to Game
          </Link>
        </div>
      </div>
    );
  }

  const sortedResults = getSortedResults();

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 py-8">
      <div className="container mx-auto px-4 max-w-4xl">
        <div className="mb-6">
          <Link
            href={`/games/${gameId}`}
            className="inline-flex items-center text-primary-600 hover:text-primary-700 mb-4"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Game
          </Link>
          <h1 className="text-3xl font-bold text-gray-900">
            Board {hand.board_number} Results
          </h1>
          <p className="text-gray-600 mt-2">
            Dealer: {hand.dealer} • Vulnerability: {hand.vulnerability}
          </p>
        </div>

        <div className="card">
          {results.length === 0 ? (
            <div className="text-center py-10">
              <div className="w-16 h-16 bg-gray-200 rounded-full flex items-center justify-center mx-auto mb-4">
                <Table className="w-8 h-8 text-gray-400" />
              </div>
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                No results yet
              </h3>
              <p className="text-gray-600">
                Be the first to submit a result for this board.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-200">
                    <th className="text-left py-3 px-4">
                      <button
                        onClick={() => handleSort("ns_pair")}
                        className="flex items-center gap-1 hover:text-primary-600 transition-colors"
                      >
                        NS Pair
                        {getSortIcon("ns_pair")}
                      </button>
                    </th>
                    <th className="text-left py-3 px-4">
                      <button
                        onClick={() => handleSort("ew_pair")}
                        className="flex items-center gap-1 hover:text-primary-600 transition-colors"
                      >
                        EW Pair
                        {getSortIcon("ew_pair")}
                      </button>
                    </th>
                    <th className="text-left py-3 px-4">
                      <button
                        onClick={() => handleSort("contract")}
                        className="flex items-center gap-1 hover:text-primary-600 transition-colors"
                      >
                        Contract
                        {getSortIcon("contract")}
                      </button>
                    </th>
                    <th className="text-left py-3 px-4">
                      <button
                        onClick={() => handleSort("declarer")}
                        className="flex items-center gap-1 hover:text-primary-600 transition-colors"
                      >
                        Declarer
                        {getSortIcon("declarer")}
                      </button>
                    </th>
                    <th className="text-right py-3 px-4">
                      <button
                        onClick={() => handleSort("result")}
                        className="flex items-center gap-1 hover:text-primary-600 transition-colors ml-auto"
                      >
                        Tricks
                        {getSortIcon("result")}
                      </button>
                    </th>
                    <th className="text-right py-3 px-4">
                      <button
                        onClick={() => handleSort("score_ns")}
                        className="flex items-center gap-1 hover:text-primary-600 transition-colors ml-auto"
                      >
                        NS Score
                        {getSortIcon("score_ns")}
                      </button>
                    </th>
                    <th className="text-right py-3 px-4">
                      <button
                        onClick={() => handleSort("score_ew")}
                        className="flex items-center gap-1 hover:text-primary-600 transition-colors ml-auto"
                      >
                        EW Score
                        {getSortIcon("score_ew")}
                      </button>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {sortedResults.map((r) => (
                    <tr
                      key={r.id}
                      className="border-b border-gray-100 hover:bg-gray-50 transition-colors"
                    >
                      <td className="py-3 px-4">{r.ns_pair}</td>
                      <td className="py-3 px-4">{r.ew_pair}</td>
                      <td className="py-3 px-4">{r.contract}</td>
                      <td className="py-3 px-4">{r.declarer}</td>
                      <td className="py-3 px-4 text-right">{r.result}</td>
                      <td className="py-3 px-4 text-right">{r.score_ns}</td>
                      <td className="py-3 px-4 text-right">{r.score_ew}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
