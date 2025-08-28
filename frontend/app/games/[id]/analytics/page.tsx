"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { toast } from "react-hot-toast";
import {
  analyticsAPI,
  gamesAPI,
  GameAnalytics,
  Game,
  gamesAPI as gAPI,
} from "@/lib/api";
import {
  ArrowLeft,
  Trophy,
  BarChart3,
  Users,
  Target,
  Download,
  Sigma,
  ChevronUp,
  ChevronDown,
} from "lucide-react";

type SortField = "rank" | "pair" | "total" | "average";
type SortDirection = "asc" | "desc";

export default function AnalyticsPage() {
  const params = useParams();
  const router = useRouter();
  const gameId = params.id as string;

  const [analytics, setAnalytics] = useState<GameAnalytics | null>(null);
  const [game, setGame] = useState<Game | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [mode, setMode] = useState<"mp" | "imps">("mp");
  const [sortField, setSortField] = useState<SortField>("rank");
  const [sortDirection, setSortDirection] = useState<SortDirection>("asc");

  useEffect(() => {
    if (gameId) {
      fetchData();
    }
  }, [gameId, mode]);

  const fetchData = async () => {
    try {
      const [analyticsResponse, gameResponse] = await Promise.all([
        analyticsAPI.getGameAnalytics(gameId, mode),
        gamesAPI.get(gameId),
      ]);

      setAnalytics(analyticsResponse.data);
      setGame(gameResponse.data);
    } catch (error: any) {
      toast.error("Failed to fetch analytics");
      console.error("Error fetching analytics:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDownloadCsv = async () => {
    try {
      await gAPI.downloadCsv(gameId);
    } catch (e) {
      toast.error("Failed to download CSV");
    }
  };

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortDirection("asc");
    }
  };

  const getSortedPairs = () => {
    if (!analytics) return [];

    return [...analytics.pairs].sort((a, b) => {
      let aValue: any, bValue: any;

      switch (sortField) {
        case "rank":
          aValue = a.rank;
          bValue = b.rank;
          break;
        case "pair":
          aValue = a.pair.toLowerCase();
          bValue = b.pair.toLowerCase();
          break;
        case "total":
          aValue = a.total_mp;
          bValue = b.total_mp;
          break;
        case "average":
          aValue = a.total_mp / analytics.total_boards;
          bValue = b.total_mp / analytics.total_boards;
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
        <div className="container mx-auto px-4 max-w-6xl">
          {/* Header Skeleton */}
          <div className="mb-8">
            <div className="h-6 w-32 bg-gray-200 rounded animate-pulse mb-4"></div>
            <div className="h-10 w-64 bg-gray-200 rounded animate-pulse mb-2"></div>
            <div className="h-5 w-48 bg-gray-200 rounded animate-pulse"></div>
          </div>

          {/* Summary Stats Skeleton */}
          <div className="grid md:grid-cols-3 gap-6 mb-8">
            {[1, 2, 3].map((i) => (
              <div key={i} className="card text-center">
                <div className="h-12 w-20 bg-gray-200 rounded animate-pulse mx-auto mb-2"></div>
                <div className="h-4 w-24 bg-gray-200 rounded animate-pulse mx-auto"></div>
              </div>
            ))}
          </div>

          {/* Table Skeleton */}
          <div className="card">
            <div className="h-8 w-48 bg-gray-200 rounded animate-pulse mb-6"></div>
            <div className="space-y-3">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="flex items-center space-x-4 py-3">
                  <div className="h-6 w-16 bg-gray-200 rounded animate-pulse"></div>
                  <div className="h-6 w-24 bg-gray-200 rounded animate-pulse"></div>
                  <div className="h-6 w-20 bg-gray-200 rounded animate-pulse ml-auto"></div>
                  <div className="h-6 w-20 bg-gray-200 rounded animate-pulse"></div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!analytics || !game) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">
            Analytics not available
          </h2>
          <Link href={`/games/${gameId}`} className="btn-primary">
            Back to Game
          </Link>
        </div>
      </div>
    );
  }

  const getRankIcon = (rank: number) => {
    switch (rank) {
      case 1:
        return <Trophy className="w-5 h-5 text-yellow-500" />;
      case 2:
        return <Trophy className="w-5 h-5 text-gray-400" />;
      case 3:
        return <Trophy className="w-5 h-5 text-amber-600" />;
      default:
        return <Target className="w-5 h-5 text-gray-400" />;
    }
  };

  const sortedPairs = getSortedPairs();

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 py-8">
      <div className="container mx-auto px-4 max-w-6xl">
        {/* Header */}
        <div className="mb-8">
          <Link
            href={`/games/${gameId}`}
            className="inline-flex items-center text-primary-600 hover:text-primary-700 mb-4"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Game
          </Link>

          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">
                Game Analytics
              </h1>
              <p className="text-gray-600">
                {game.name} - Performance Statistics
              </p>
            </div>

            <div className="flex items-center gap-3">
              <div className="bg-white border border-gray-200 rounded-lg p-1 flex">
                <button
                  onClick={() => setMode("mp")}
                  className={`px-3 py-1 rounded-md text-sm ${
                    mode === "mp"
                      ? "bg-primary-600 text-white"
                      : "text-gray-700"
                  }`}
                >
                  MP
                </button>
                <button
                  onClick={() => setMode("imps")}
                  className={`px-3 py-1 rounded-md text-sm ${
                    mode === "imps"
                      ? "bg-primary-600 text-white"
                      : "text-gray-700"
                  }`}
                >
                  IMPs
                </button>
              </div>
              <button
                onClick={handleDownloadCsv}
                className="btn-secondary flex items-center gap-2"
              >
                <Download className="w-4 h-4" />
                Export CSV
              </button>
            </div>
          </div>
        </div>

        {/* Summary Stats */}
        <div className="grid md:grid-cols-3 gap-6 mb-8">
          <div className="card text-center">
            <div className="text-3xl font-bold text-primary-600 mb-2">
              {analytics.total_boards}
            </div>
            <div className="text-gray-600">Total Boards</div>
          </div>

          <div className="card text-center">
            <div className="text-3xl font-bold text-green-600 mb-2">
              {analytics.pairs.length}
            </div>
            <div className="text-gray-600">Participating Pairs</div>
          </div>

          <div className="card text-center">
            <div className="text-3xl font-bold text-purple-600 mb-2">
              {analytics.pairs.length > 0
                ? Math.max(...analytics.pairs.map((p) => p.total_mp)).toFixed(1)
                : "0"}
            </div>
            <div className="text-gray-600">
              Top Score ({mode.toUpperCase()})
            </div>
          </div>
        </div>

        {/* Pair Rankings */}
        <div className="card">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-gray-900">Pair Rankings</h2>
            <div className="flex items-center gap-2 text-sm text-gray-600">
              <Users className="w-4 h-4" />
              {analytics.pairs.length} pairs
            </div>
          </div>

          {analytics.pairs.length === 0 ? (
            <div className="text-center py-12">
              <div className="w-16 h-16 bg-gray-200 rounded-full flex items-center justify-center mx-auto mb-4">
                <BarChart3 className="w-8 h-8 text-gray-400" />
              </div>
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                No results yet
              </h3>
              <p className="text-gray-600">
                Submit results for boards to see rankings
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-200">
                    <th className="text-left py-3 px-4 font-medium text-gray-900">
                      <button
                        onClick={() => handleSort("rank")}
                        className="flex items-center gap-1 hover:text-primary-600 transition-colors"
                      >
                        Rank
                        {getSortIcon("rank")}
                      </button>
                    </th>
                    <th className="text-left py-3 px-4 font-medium text-gray-900">
                      <button
                        onClick={() => handleSort("pair")}
                        className="flex items-center gap-1 hover:text-primary-600 transition-colors"
                      >
                        Pair
                        {getSortIcon("pair")}
                      </button>
                    </th>
                    <th className="text-right py-3 px-4 font-medium text-gray-900">
                      <button
                        onClick={() => handleSort("total")}
                        className="flex items-center gap-1 hover:text-primary-600 transition-colors ml-auto"
                      >
                        Total {mode.toUpperCase()}
                        {getSortIcon("total")}
                      </button>
                    </th>
                    <th className="text-right py-3 px-4 font-medium text-gray-900">
                      <button
                        onClick={() => handleSort("average")}
                        className="flex items-center gap-1 hover:text-primary-600 transition-colors ml-auto"
                      >
                        Avg / Board
                        {getSortIcon("average")}
                      </button>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {sortedPairs.map((pair) => (
                    <tr
                      key={pair.pair}
                      className="border-b border-gray-100 hover:bg-gray-50 transition-colors"
                    >
                      <td className="py-4 px-4">
                        <div className="flex items-center gap-3">
                          {getRankIcon(pair.rank)}
                          <span className="font-medium text-gray-900">
                            #{pair.rank}
                          </span>
                        </div>
                      </td>
                      <td className="py-4 px-4">
                        <span className="font-medium text-gray-900">
                          {pair.pair}
                        </span>
                      </td>
                      <td className="py-4 px-4 text-right">
                        <span className="font-bold text-lg text-gray-900">
                          {pair.total_mp.toFixed(1)}
                        </span>
                      </td>
                      <td className="py-4 px-4 text-right">
                        <span className="text-gray-600">
                          {(pair.total_mp / analytics.total_boards).toFixed(2)}
                        </span>
                      </td>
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
