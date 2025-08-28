"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { toast } from "react-hot-toast";
import { gamesAPI, getErrorMessage } from "@/lib/api";
import { Plus, Trash2 } from "lucide-react";

interface CreateGameForm {
  name: string;
}

interface Board {
  board_number: number;
  dealer: string;
  vulnerability: string;
}

const DEALERS = ["N", "S", "E", "W"];
const VULNERABILITIES = ["None", "NS", "EW", "Both"];

export default function CreateGamePage() {
  const [isLoading, setIsLoading] = useState(false);
  const [boards, setBoards] = useState<Board[]>([
    { board_number: 1, dealer: "N", vulnerability: "None" },
  ]);
  const router = useRouter();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<CreateGameForm>();

  const addBoard = () => {
    const nextBoardNumber = boards.length + 1;
    setBoards([
      ...boards,
      {
        board_number: nextBoardNumber,
        dealer: "N",
        vulnerability: "None",
      },
    ]);
  };

  const removeBoard = (index: number) => {
    if (boards.length > 1) {
      const newBoards = boards.filter((_, i) => i !== index);
      // Renumber boards
      const renumberedBoards = newBoards.map((board, i) => ({
        ...board,
        board_number: i + 1,
      }));
      setBoards(renumberedBoards);
    }
  };

  const updateBoard = (
    index: number,
    field: keyof Board,
    value: string | number
  ) => {
    const newBoards = [...boards];
    newBoards[index] = { ...newBoards[index], [field]: value };
    setBoards(newBoards);
  };

  const onSubmit = async (data: CreateGameForm) => {
    if (boards.length === 0) {
      toast.error("Please add at least one board");
      return;
    }

    setIsLoading(true);
    try {
      // Create the game
      const gameResponse = await gamesAPI.create({ name: data.name });
      const gameId = gameResponse.data.id;

      // Create the boards
      await gamesAPI.createHands(gameId, boards);

      toast.success("Game created successfully!");
      router.push(`/games/${gameId}`);
    } catch (error: any) {
      toast.error(getErrorMessage(error));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 py-8">
      <div className="container mx-auto px-4 max-w-4xl">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-primary-100 rounded-full mb-4">
            <Plus className="w-8 h-8 text-primary-600" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Create New Game
          </h1>
          <p className="text-gray-600">
            Set up a new bridge game with custom boards and scoring
          </p>
        </div>

        {isLoading ? (
          <div className="card">
            <div className="space-y-6">
              <div>
                <div className="h-4 w-24 bg-gray-200 rounded animate-pulse mb-2"></div>
                <div className="h-10 w-full bg-gray-200 rounded animate-pulse"></div>
              </div>
              <div>
                <div className="h-6 w-32 bg-gray-200 rounded animate-pulse mb-4"></div>
                <div className="space-y-4">
                  {[1, 2, 3].map((i) => (
                    <div
                      key={i}
                      className="border border-gray-200 rounded-lg p-4"
                    >
                      <div className="grid md:grid-cols-3 gap-4">
                        <div className="h-10 bg-gray-200 rounded animate-pulse"></div>
                        <div className="h-10 bg-gray-200 rounded animate-pulse"></div>
                        <div className="h-10 bg-gray-200 rounded animate-pulse"></div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              <div className="h-10 w-full bg-gray-200 rounded animate-pulse"></div>
            </div>
          </div>
        ) : (
          <div className="card">
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
              <div>
                <label
                  htmlFor="name"
                  className="block text-sm font-medium text-gray-700 mb-2"
                >
                  Game Name
                </label>
                <input
                  {...register("name", {
                    required: "Game name is required",
                    minLength: {
                      value: 3,
                      message: "Game name must be at least 3 characters",
                    },
                  })}
                  type="text"
                  id="name"
                  className="input-field"
                  placeholder="Enter game name (e.g., Club Championship)"
                />
                {errors.name && (
                  <p className="mt-1 text-sm text-red-600">
                    {errors.name.message}
                  </p>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between mb-4">
                  <label className="block text-sm font-medium text-gray-700">
                    Game Boards
                  </label>
                  <button
                    type="button"
                    onClick={addBoard}
                    className="btn-secondary flex items-center gap-2 text-sm"
                  >
                    <Plus className="w-4 h-4" />
                    Add Board
                  </button>
                </div>

                <div className="space-y-4">
                  {boards.map((board, index) => (
                    <div
                      key={index}
                      className="border border-gray-200 rounded-lg p-4 bg-gray-50"
                    >
                      <div className="flex items-center justify-between mb-3">
                        <h4 className="font-medium text-gray-900">
                          Board {board.board_number}
                        </h4>
                        {boards.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeBoard(index)}
                            className="text-red-600 hover:text-red-700 p-1"
                            title="Remove board"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>

                      <div className="grid md:grid-cols-3 gap-4">
                        <div>
                          <label className="block text-xs font-medium text-gray-600 mb-1">
                            Dealer
                          </label>
                          <select
                            value={board.dealer}
                            onChange={(e) =>
                              updateBoard(index, "dealer", e.target.value)
                            }
                            className="input-field text-sm"
                          >
                            {DEALERS.map((dealer) => (
                              <option key={dealer} value={dealer}>
                                {dealer}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-gray-600 mb-1">
                            Vulnerability
                          </label>
                          <select
                            value={board.vulnerability}
                            onChange={(e) =>
                              updateBoard(
                                index,
                                "vulnerability",
                                e.target.value
                              )
                            }
                            className="input-field text-sm"
                          >
                            {VULNERABILITIES.map((vuln) => (
                              <option key={vuln} value={vuln}>
                                {vuln}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="flex items-end">
                          <div className="w-full h-10 bg-gray-100 rounded border border-gray-200 flex items-center justify-center text-sm text-gray-500">
                            Board {board.board_number}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <button type="submit" className="btn-primary w-full">
                Create Game
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
