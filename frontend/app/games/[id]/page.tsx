"use client";

import { useState, useEffect, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { toast } from "react-hot-toast";
import { gamesAPI, Hand, Result, getErrorMessage } from "@/lib/api";
import {
  Plus,
  BarChart3,
  ArrowLeft,
  Eye,
  Edit,
  Share2,
  X,
  Trash2,
  AlertTriangle,
  TrendingUp,
} from "lucide-react";

interface GameWithHands {
  id: string;
  name: string;
  created_by: string;
  created_at: string;
  hands: Hand[];
}

interface Board {
  board_number: number;
  dealer: string;
  vulnerability: string;
}

const DEALERS = ["N", "S", "E", "W"];
const VULNERABILITIES = ["None", "NS", "EW", "Both"];

export default function GameDashboardPage() {
  const params = useParams();
  const router = useRouter();
  const gameId = params.id as string;

  const [game, setGame] = useState<GameWithHands | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [showAddBoard, setShowAddBoard] = useState(false);
  const [showDeleteBoard, setShowDeleteBoard] = useState(false);
  const [boardToDelete, setBoardToDelete] = useState<Hand | null>(null);
  const [newBoard, setNewBoard] = useState<Board>({
    board_number: 1,
    dealer: "N",
    vulnerability: "None",
  });
  const [isAddingBoard, setIsAddingBoard] = useState(false);
  const [isDeletingBoard, setIsDeletingBoard] = useState(false);
  const wsRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    if (gameId) {
      fetchGame();
      // WebSocket connect
      const url = `ws://localhost:8000/ws/games/${gameId}`;
      const ws = new WebSocket(url);
      ws.onmessage = (evt) => {
        try {
          const msg = JSON.parse(evt.data);
          if (msg.type === "result_created") {
            fetchGame();
          }
        } catch {}
      };
      ws.onerror = () => {};
      ws.onclose = () => {};
      wsRef.current = ws;
      return () => {
        ws.close();
      };
    }
  }, [gameId]);

  const fetchGame = async () => {
    try {
      const response = await gamesAPI.get(gameId);
      setGame(response.data as GameWithHands);
    } catch (error: any) {
      toast.error("Failed to fetch game");
      console.error("Error fetching game:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleAddBoard = async () => {
    if (!game) return;

    setIsAddingBoard(true);
    try {
      // Update board number to be next in sequence
      const boardToAdd = {
        ...newBoard,
        board_number: game.hands.length + 1,
      };

      await gamesAPI.createHands(gameId, [boardToAdd]);
      toast.success("Board added successfully!");
      setShowAddBoard(false);
      setNewBoard({ board_number: 1, dealer: "N", vulnerability: "None" });
      fetchGame(); // Refresh the game data
    } catch (error: any) {
      toast.error("Failed to add board");
      console.error("Error adding board:", error);
    } finally {
      setIsAddingBoard(false);
    }
  };

  const handleDeleteBoard = async () => {
    if (!boardToDelete) return;

    setIsDeletingBoard(true);
    try {
      // Check if board has results
      if (
        (boardToDelete as any).results &&
        (boardToDelete as any).results.length > 0
      ) {
        toast.error("Cannot delete board with existing results");
        setShowDeleteBoard(false);
        setBoardToDelete(null);
        return;
      }

      // Delete the board using the backend API
      await gamesAPI.deleteHand(boardToDelete.id);
      toast.success("Board deleted successfully!");
      setShowDeleteBoard(false);
      setBoardToDelete(null);
      fetchGame(); // Refresh the game data
    } catch (error: any) {
      toast.error(getErrorMessage(error));
      console.error("Error deleting board:", error);
    } finally {
      setIsDeletingBoard(false);
    }
  };

  const confirmDeleteBoard = (hand: Hand) => {
    setBoardToDelete(hand);
    setShowDeleteBoard(true);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const handleShare = async () => {
    if (!game) return;

    try {
      const resp = await fetch(
        `${
          process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"
        }/games/${gameId}/share`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${localStorage.getItem("token") || ""}`,
          },
        }
      );
      if (!resp.ok) throw new Error("Failed to create share link");
      const data = await resp.json();
      const publicUrl = `${window.location.origin}${data.url}`;
      await navigator.clipboard.writeText(publicUrl);
      toast.success("Public link copied to clipboard");
    } catch (e: any) {
      toast.error(e.message || "Failed to create share link");
    }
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

          {/* Action Buttons Skeleton */}
          <div className="flex flex-wrap gap-4 mb-8">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="h-10 w-32 bg-gray-200 rounded animate-pulse"
              ></div>
            ))}
          </div>

          {/* Stats Grid Skeleton */}
          <div className="grid md:grid-cols-4 gap-6 mb-8">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="card text-center">
                <div className="h-12 w-20 bg-gray-200 rounded animate-pulse mx-auto mb-2"></div>
                <div className="h-4 w-24 bg-gray-200 rounded animate-pulse mx-auto"></div>
              </div>
            ))}
          </div>

          {/* Boards Grid Skeleton */}
          <div className="mb-8">
            <div className="h-8 w-48 bg-gray-200 rounded animate-pulse mb-6"></div>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div key={i} className="card">
                  <div className="h-6 w-24 bg-gray-200 rounded animate-pulse mb-4"></div>
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <div className="h-4 w-16 bg-gray-200 rounded animate-pulse"></div>
                      <div className="h-4 w-20 bg-gray-200 rounded animate-pulse"></div>
                    </div>
                    <div className="flex justify-between">
                      <div className="h-4 w-20 bg-gray-200 rounded animate-pulse"></div>
                      <div className="h-4 w-16 bg-gray-200 rounded animate-pulse"></div>
                    </div>
                    <div className="h-8 w-full bg-gray-200 rounded animate-pulse"></div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!game) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">
            Game not found
          </h2>
          <Link href="/games" className="btn-primary">
            Back to Games
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 py-8">
      <div className="container mx-auto px-4 max-w-6xl">
        {/* Header */}
        <div className="mb-8">
          <Link
            href="/games"
            className="inline-flex items-center text-primary-600 hover:text-primary-700 mb-4"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Games
          </Link>

          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">
                {game.name}
              </h1>
              <p className="text-gray-600">
                {game.hands?.length || 0} boards • Created{" "}
                {new Date(game.created_at).toLocaleDateString()}
              </p>
            </div>
            <div className="flex space-x-3">
              <Link
                href={`/games/${gameId}/analytics`}
                className="btn-secondary flex items-center"
              >
                <BarChart3 className="w-4 h-4 mr-2" />
                Analytics
              </Link>
              <Link
                href={`/games/${gameId}/analytics/advanced`}
                className="btn-primary flex items-center"
              >
                <TrendingUp className="w-4 h-4 mr-2" />
                Advanced Analytics
              </Link>
              <button
                onClick={handleShare}
                className="btn-secondary flex items-center"
              >
                <Share2 className="w-4 h-4 mr-2" />
                Share
              </button>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap gap-4 mb-8">
          <button
            onClick={() => setShowAddBoard(true)}
            className="btn-primary flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            Add Board
          </button>
        </div>

        {/* Add Board Modal */}
        {showAddBoard && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg p-6 w-full max-w-md">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-900">
                  Add New Board
                </h3>
                <button
                  onClick={() => setShowAddBoard(false)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Dealer
                  </label>
                  <select
                    value={newBoard.dealer}
                    onChange={(e) =>
                      setNewBoard({ ...newBoard, dealer: e.target.value })
                    }
                    className="input-field"
                  >
                    {DEALERS.map((dealer) => (
                      <option key={dealer} value={dealer}>
                        {dealer}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Vulnerability
                  </label>
                  <select
                    value={newBoard.vulnerability}
                    onChange={(e) =>
                      setNewBoard({
                        ...newBoard,
                        vulnerability: e.target.value,
                      })
                    }
                    className="input-field"
                  >
                    {VULNERABILITIES.map((vuln) => (
                      <option key={vuln} value={vuln}>
                        {vuln}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex space-x-3 pt-4">
                  <button
                    type="button"
                    onClick={() => setShowAddBoard(false)}
                    className="btn-secondary flex-1"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleAddBoard}
                    disabled={isAddingBoard}
                    className="btn-primary flex-1 disabled:opacity-50"
                  >
                    {isAddingBoard ? "Adding..." : "Add Board"}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Delete Board Confirmation Modal */}
        {showDeleteBoard && boardToDelete && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg p-6 w-full max-w-md">
              <div className="flex items-center gap-3 mb-4">
                {(boardToDelete as any).results &&
                (boardToDelete as any).results.length > 0 ? (
                  <div className="w-10 h-10 bg-red-100 rounded-full flex items-center justify-center">
                    <AlertTriangle className="w-5 h-5 text-red-600" />
                  </div>
                ) : (
                  <div className="w-10 h-10 bg-orange-100 rounded-full flex items-center justify-center">
                    <Trash2 className="w-5 h-5 text-orange-600" />
                  </div>
                )}
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">
                    {(boardToDelete as any).results &&
                    (boardToDelete as any).results.length > 0
                      ? "Cannot Delete Board"
                      : "Delete Board"}
                  </h3>
                  <p className="text-sm text-gray-600">
                    Board {boardToDelete.board_number}
                  </p>
                </div>
              </div>

              {(boardToDelete as any).results &&
              (boardToDelete as any).results.length > 0 ? (
                <div className="mb-6">
                  <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                    <div className="flex items-start gap-3">
                      <AlertTriangle className="w-5 h-5 text-red-600 mt-0.5 flex-shrink-0" />
                      <div>
                        <h4 className="font-medium text-red-800 mb-1">
                          Board has {(boardToDelete as any).results.length}{" "}
                          result(s)
                        </h4>
                        <p className="text-sm text-red-700">
                          You cannot delete a board that already has results
                          submitted. All results must be removed first.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="mb-6">
                  <p className="text-gray-600">
                    Are you sure you want to delete this board? This action
                    cannot be undone.
                  </p>
                </div>
              )}

              <div className="flex space-x-3">
                <button
                  type="button"
                  onClick={() => {
                    setShowDeleteBoard(false);
                    setBoardToDelete(null);
                  }}
                  className="btn-secondary flex-1"
                >
                  {(boardToDelete as any).results &&
                  (boardToDelete as any).results.length > 0
                    ? "Close"
                    : "Cancel"}
                </button>
                {(!(boardToDelete as any).results ||
                  (boardToDelete as any).results.length === 0) && (
                  <button
                    onClick={handleDeleteBoard}
                    disabled={isDeletingBoard}
                    className="btn-danger flex-1 disabled:opacity-50"
                  >
                    {isDeletingBoard ? "Deleting..." : "Delete Board"}
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Stats Grid */}
        <div className="grid md:grid-cols-4 gap-6 mb-8">
          <div className="card text-center">
            <div className="text-3xl font-bold text-primary-600 mb-2">
              {game.hands.length}
            </div>
            <div className="text-gray-600">Total Boards</div>
          </div>

          <div className="card text-center">
            <div className="text-3xl font-bold text-green-600 mb-2">
              {game.hands.reduce((total, hand) => {
                return total + ((hand as any).results?.length || 0);
              }, 0)}
            </div>
            <div className="text-gray-600">Results Submitted</div>
          </div>

          <div className="card text-center">
            <div className="text-3xl font-bold text-purple-600 mb-2">
              {
                game.hands.filter(
                  (hand) => ((hand as any).results?.length || 0) > 0
                ).length
              }
            </div>
            <div className="text-gray-600">Boards with Results</div>
          </div>

          <div className="card text-center">
            <div className="text-3xl font-bold text-orange-600 mb-2">
              {
                game.hands.filter(
                  (hand) => ((hand as any).results?.length || 0) === 0
                ).length
              }
            </div>
            <div className="text-gray-600">Pending Boards</div>
          </div>
        </div>

        {/* Boards */}
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">Boards</h2>
          {game.hands.length === 0 ? (
            <div className="text-center py-12 bg-white rounded-lg border-2 border-dashed border-gray-300">
              <div className="w-16 h-16 bg-gray-200 rounded-full flex items-center justify-center mx-auto mb-4">
                <Plus className="w-8 h-8 text-gray-400" />
              </div>
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                No boards yet
              </h3>
              <p className="text-gray-600">
                Add your first board to get started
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
                    <div className="flex items-center gap-2">
                      <div className="text-sm text-gray-500">
                        {(hand as any).results?.length || 0} results
                      </div>
                      <button
                        onClick={() => confirmDeleteBoard(hand)}
                        className="text-red-600 hover:text-red-700 p-1 transition-colors"
                        title="Delete board"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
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
                  <div className="flex space-x-2">
                    <Link
                      href={`/games/${gameId}/boards/${hand.id}`}
                      className="btn-secondary flex-1 flex items-center justify-center gap-2"
                    >
                      <Eye className="w-4 h-4" />
                      View Results
                    </Link>
                    <Link
                      href={`/games/${gameId}/boards/${hand.id}/submit`}
                      className="btn-primary flex-1 flex items-center justify-center gap-2"
                    >
                      <Edit className="w-4 h-4" />
                      Submit
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
