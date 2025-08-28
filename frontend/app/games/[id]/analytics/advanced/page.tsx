"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { toast } from "react-hot-toast";
import { analyticsAPI, getErrorMessage } from "@/lib/api";
import {
  ArrowLeft,
  BarChart3,
  TrendingUp,
  Target,
  Award,
  Clock,
  Users,
  Shield,
  Zap,
  Activity,
  PieChart,
  LineChart,
} from "lucide-react";

interface AdvancedAnalytics {
  game_info: {
    id: string;
    name: string;
    total_hands: number;
  };
  matchpoint_analytics: {
    total_scores: Record<string, number>;
    pair_stats: Record<string, any>;
    rankings: Array<{ pair: string; score: number }>;
    total_boards: number;
  };
  imp_analytics: {
    total_imps: Record<string, number>;
    pair_stats: Record<string, any>;
    rankings: Array<{ pair: string; score: number }>;
    total_boards: number;
  };
  vulnerability_analysis: Record<string, any>;
  hand_analytics: Array<any>;
}

export default function AdvancedAnalyticsPage() {
  const params = useParams();
  const router = useRouter();
  const gameId = params.id as string;

  const [analytics, setAnalytics] = useState<AdvancedAnalytics | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("overview");

  useEffect(() => {
    fetchAnalytics();
  }, [gameId]);

  const fetchAnalytics = async () => {
    try {
      const response = await analyticsAPI.getAdvancedAnalytics(gameId);
      setAnalytics(response.data);
    } catch (error: any) {
      toast.error(getErrorMessage(error));
      console.error("Error fetching analytics:", error);
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  if (!analytics) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">
            Analytics not found
          </h2>
          <Link href={`/games/${gameId}`} className="btn-primary">
            Back to Game
          </Link>
        </div>
      </div>
    );
  }

  const {
    game_info,
    matchpoint_analytics,
    imp_analytics,
    vulnerability_analysis,
    hand_analytics,
  } = analytics;

  const StatCard = ({ title, value, icon: Icon, color = "blue" }: any) => (
    <div className="bg-white rounded-lg shadow-md p-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-600">{title}</p>
          <p className="text-2xl font-bold text-gray-900">{value}</p>
        </div>
        <div className={`p-3 rounded-full bg-${color}-100`}>
          <Icon className={`w-6 h-6 text-${color}-600`} />
        </div>
      </div>
    </div>
  );

  const PerformanceCard = ({ pair, stats, mode }: any) => (
    <div className="bg-white rounded-lg shadow-md p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gray-900">{pair}</h3>
        <span className="text-sm font-medium text-gray-500">
          {mode === "mp" ? "Matchpoints" : "IMPs"}
        </span>
      </div>
      <div className="space-y-3">
        <div className="flex justify-between">
          <span className="text-sm text-gray-600">Total Score:</span>
          <span className="font-semibold">
            {stats[mode === "mp" ? "total_mp" : "total_imps"].toFixed(1)}
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-sm text-gray-600">Avg per Board:</span>
          <span className="font-semibold">
            {stats[
              mode === "mp" ? "avg_mp_per_board" : "avg_imps_per_board"
            ].toFixed(1)}
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-sm text-gray-600">Best Board:</span>
          <span className="font-semibold text-green-600">
            {stats[mode === "mp" ? "best_board" : "best_board"].toFixed(1)}
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-sm text-gray-600">Worst Board:</span>
          <span className="font-semibold text-red-600">
            {stats[mode === "mp" ? "worst_board" : "worst_board"].toFixed(1)}
          </span>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 py-8">
      <div className="container mx-auto px-4 max-w-7xl">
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
                Advanced Analytics
              </h1>
              <p className="text-gray-600">
                {game_info.name} - {game_info.total_hands} boards
              </p>
            </div>
            <div className="flex space-x-2">
              <Link
                href={`/games/${gameId}/analytics`}
                className="btn-secondary"
              >
                <BarChart3 className="w-4 h-4 mr-2" />
                Basic Analytics
              </Link>
            </div>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="mb-6">
          <nav className="flex space-x-8">
            {[
              { id: "overview", label: "Overview", icon: BarChart3 },
              { id: "performance", label: "Performance", icon: TrendingUp },
              { id: "vulnerability", label: "Vulnerability", icon: Shield },
              { id: "hands", label: "Hand Analysis", icon: Activity },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors ${
                  activeTab === tab.id
                    ? "bg-primary-100 text-primary-700"
                    : "text-gray-500 hover:text-gray-700 hover:bg-gray-100"
                }`}
              >
                <tab.icon className="w-4 h-4 mr-2" />
                {tab.label}
              </button>
            ))}
          </nav>
        </div>

        {/* Overview Tab */}
        {activeTab === "overview" && (
          <div className="space-y-6">
            {/* Key Stats */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <StatCard
                title="Total Boards"
                value={game_info.total_hands}
                icon={Clock}
                color="blue"
              />
              <StatCard
                title="Total Pairs"
                value={Object.keys(matchpoint_analytics.total_scores).length}
                icon={Users}
                color="green"
              />
              <StatCard
                title="Top MP Score"
                value={Math.max(
                  ...Object.values(matchpoint_analytics.total_scores)
                ).toFixed(1)}
                icon={Award}
                color="yellow"
              />
              <StatCard
                title="Top IMP Score"
                value={Math.max(
                  ...Object.values(imp_analytics.total_imps)
                ).toFixed(1)}
                icon={Zap}
                color="purple"
              />
            </div>

            {/* Rankings */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white rounded-lg shadow-md p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                  <BarChart3 className="w-5 h-5 mr-2" />
                  Matchpoint Rankings
                </h3>
                <div className="space-y-3">
                  {matchpoint_analytics.rankings
                    .slice(0, 5)
                    .map((rank, index) => (
                      <div
                        key={rank.pair}
                        className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                      >
                        <div className="flex items-center">
                          <span className="w-8 h-8 bg-primary-100 text-primary-700 rounded-full flex items-center justify-center text-sm font-semibold mr-3">
                            {index + 1}
                          </span>
                          <span className="font-medium">{rank.pair}</span>
                        </div>
                        <span className="font-semibold">
                          {rank.score.toFixed(1)}
                        </span>
                      </div>
                    ))}
                </div>
              </div>

              <div className="bg-white rounded-lg shadow-md p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                  <TrendingUp className="w-5 h-5 mr-2" />
                  IMP Rankings
                </h3>
                <div className="space-y-3">
                  {imp_analytics.rankings.slice(0, 5).map((rank, index) => (
                    <div
                      key={rank.pair}
                      className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                    >
                      <div className="flex items-center">
                        <span className="w-8 h-8 bg-purple-100 text-purple-700 rounded-full flex items-center justify-center text-sm font-semibold mr-3">
                          {index + 1}
                        </span>
                        <span className="font-medium">{rank.pair}</span>
                      </div>
                      <span className="font-semibold">
                        {rank.score.toFixed(1)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Performance Tab */}
        {activeTab === "performance" && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-4">
                  Matchpoint Performance
                </h3>
                <div className="space-y-4">
                  {Object.entries(matchpoint_analytics.pair_stats).map(
                    ([pair, stats]) => (
                      <PerformanceCard
                        key={pair}
                        pair={pair}
                        stats={stats}
                        mode="mp"
                      />
                    )
                  )}
                </div>
              </div>
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-4">
                  IMP Performance
                </h3>
                <div className="space-y-4">
                  {Object.entries(imp_analytics.pair_stats).map(
                    ([pair, stats]) => (
                      <PerformanceCard
                        key={pair}
                        pair={pair}
                        stats={stats}
                        mode="imps"
                      />
                    )
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Vulnerability Tab */}
        {activeTab === "vulnerability" && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {Object.entries(vulnerability_analysis).map(([vuln, data]) => (
                <div key={vuln} className="bg-white rounded-lg shadow-md p-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">
                    {vuln}
                  </h3>
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-600">Hands:</span>
                      <span className="font-semibold">{data.hands}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-600">
                        Avg NS Score:
                      </span>
                      <span className="font-semibold">
                        {data.avg_score_ns.toFixed(1)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-600">
                        Avg EW Score:
                      </span>
                      <span className="font-semibold">
                        {data.avg_score_ew.toFixed(1)}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Hand Analysis Tab */}
        {activeTab === "hands" && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {hand_analytics.map((hand) => (
                <div
                  key={hand.hand_info.board_number}
                  className="bg-white rounded-lg shadow-md p-6"
                >
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">
                    Board {hand.hand_info.board_number}
                  </h3>
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-600">Dealer:</span>
                      <span className="font-semibold">
                        {hand.hand_info.dealer}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-600">
                        Vulnerability:
                      </span>
                      <span className="font-semibold">
                        {hand.hand_info.vulnerability}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-600">Results:</span>
                      <span className="font-semibold">
                        {hand.hand_info.total_results}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-600">
                        Avg NS Score:
                      </span>
                      <span className="font-semibold">
                        {hand.score_analysis.avg_score_ns.toFixed(1)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-600">
                        Avg EW Score:
                      </span>
                      <span className="font-semibold">
                        {hand.score_analysis.avg_score_ew.toFixed(1)}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
