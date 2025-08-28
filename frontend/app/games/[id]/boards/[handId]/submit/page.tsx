"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { toast } from "react-hot-toast";
import { resultsAPI, gamesAPI, Hand, getErrorMessage } from "@/lib/api";
import { ArrowLeft, Save } from "lucide-react";

interface SubmitResultForm {
  ns_pair: string;
  ew_pair: string;
  contract: string;
  declarer: string;
  result: number;
}

const DEALERS = ["N", "S", "E", "W"];

// Contract grid data structure
const CONTRACT_GRID = [
  {
    suit: "NT",
    name: "No Trump",
    bgColor: "bg-slate-200",
    textColor: "text-slate-800",
    contracts: ["1NT", "2NT", "3NT", "4NT", "5NT", "6NT", "7NT"],
  },
  {
    suit: "♠",
    name: "Spades",
    bgColor: "bg-slate-700",
    textColor: "text-white",
    contracts: ["1♠", "2♠", "3♠", "4♠", "5♠", "6♠", "7♠"],
  },
  {
    suit: "♥",
    name: "Hearts",
    bgColor: "bg-rose-500",
    textColor: "text-white",
    contracts: ["1♥", "2♥", "3♥", "4♥", "5♥", "6♥", "7♥"],
  },
  {
    suit: "♦",
    name: "Diamonds",
    bgColor: "bg-orange-400",
    textColor: "text-white",
    contracts: ["1♦", "2♦", "3♦", "4♦", "5♦", "6♦", "7♦"],
  },
  {
    suit: "♣",
    name: "Clubs",
    bgColor: "bg-slate-300",
    textColor: "text-slate-800",
    contracts: ["1♣", "2♣", "3♣", "4♣", "5♣", "6♣", "7♣"],
  },
];

// Action buttons
const ACTION_BUTTONS = [
  {
    value: "Pass",
    label: "PASS",
    bgColor: "bg-green-600",
    textColor: "text-white",
    isModifier: false,
  },
  {
    value: "X",
    label: "X",
    bgColor: "bg-red-700",
    textColor: "text-white",
    isModifier: true,
  },
  {
    value: "XX",
    label: "XX",
    bgColor: "bg-slate-600",
    textColor: "text-white",
    isModifier: true,
  },
];

export default function SubmitResultPage() {
  const params = useParams();
  const router = useRouter();
  const gameId = params.id as string;
  const handId = params.handId as string;

  const [hand, setHand] = useState<Hand | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedContract, setSelectedContract] = useState<string>("");
  const [selectedModifier, setSelectedModifier] = useState<string>("");

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<SubmitResultForm>();

  const contract = watch("contract");

  useEffect(() => {
    if (handId) {
      fetchHand();
    }
  }, [handId]);

  const fetchHand = async () => {
    try {
      // We need to get the hand details from the game
      const response = await gamesAPI.get(gameId);
      const handData = (response.data as any).hands?.find(
        (h: Hand) => h.id === handId
      );
      if (handData) {
        setHand(handData);
      }
    } catch (error: any) {
      toast.error("Failed to fetch hand details");
      console.error("Error fetching hand:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleContractSelect = (contractValue: string) => {
    setSelectedContract(contractValue);
    // Clear modifier when selecting a new contract
    setSelectedModifier("");
    setValue("contract", contractValue);
  };

  const handleModifierSelect = (modifierValue: string) => {
    if (modifierValue === "Pass") {
      // Pass is standalone, clear contract and modifier
      setSelectedContract("");
      setSelectedModifier("");
      setValue("contract", "Pass");
    } else {
      // X or XX are modifiers
      setSelectedModifier(modifierValue);
      const finalContract = selectedContract + modifierValue;
      setValue("contract", finalContract);
    }
  };

  const getFinalContract = () => {
    if (selectedModifier && selectedContract) {
      return selectedContract + selectedModifier;
    }
    return selectedContract;
  };

  const onSubmit = async (data: SubmitResultForm) => {
    if (data.contract === "Pass") {
      data.result = 0;
    }

    setIsSubmitting(true);
    try {
      await resultsAPI.submit(handId, data);
      toast.success("Result submitted successfully!");
      router.push(`/games/${gameId}`);
    } catch (error: any) {
      toast.error(getErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  if (!hand) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">
            Hand not found
          </h2>
          <Link href={`/games/${gameId}`} className="btn-primary">
            Back to Game
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 py-8">
      <div className="container mx-auto px-4 max-w-4xl">
        {/* Header */}
        <div className="mb-8">
          <Link
            href={`/games/${gameId}`}
            className="inline-flex items-center text-primary-600 hover:text-primary-700 mb-4"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Game
          </Link>

          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Submit Result
          </h1>
          <p className="text-gray-600">
            Board {hand.board_number} - Dealer: {hand.dealer} - Vulnerability:{" "}
            {hand.vulnerability}
          </p>
        </div>

        {/* Submit Form */}
        <div className="card">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <label
                  htmlFor="ns_pair"
                  className="block text-sm font-medium text-gray-700 mb-2"
                >
                  NS Pair
                </label>
                <input
                  {...register("ns_pair", {
                    required: "NS pair is required",
                    pattern: {
                      value: /^[A-Z][0-9]$/,
                      message: "Use format like A1, B2, etc.",
                    },
                  })}
                  type="text"
                  id="ns_pair"
                  className="input-field"
                  placeholder="e.g., A1"
                />
                {errors.ns_pair && (
                  <p className="mt-1 text-sm text-red-600">
                    {errors.ns_pair.message}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="ew_pair"
                  className="block text-sm font-medium text-gray-700 mb-2"
                >
                  EW Pair
                </label>
                <input
                  {...register("ew_pair", {
                    required: "EW pair is required",
                    pattern: {
                      value: /^[A-Z][0-9]$/,
                      message: "Use format like A1, B2, etc.",
                    },
                  })}
                  type="text"
                  id="ew_pair"
                  className="input-field"
                  placeholder="e.g., B2"
                />
                {errors.ew_pair && (
                  <p className="mt-1 text-sm text-red-600">
                    {errors.ew_pair.message}
                  </p>
                )}
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              {/* Contract Selection */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-4">
                  Contract
                </label>

                {/* Contract Grid */}
                <div className="bg-slate-800 rounded-lg p-4">
                  <div className="grid grid-cols-5 gap-2 mb-4">
                    {CONTRACT_GRID.map((suit) => (
                      <div key={suit.suit} className="space-y-1">
                        {suit.contracts.map((contractValue) => (
                          <button
                            key={contractValue}
                            type="button"
                            onClick={() => handleContractSelect(contractValue)}
                            className={`w-full h-10 rounded-md font-semibold text-sm transition-all duration-200 hover:scale-105 hover:shadow-lg ${
                              suit.bgColor
                            } ${suit.textColor} ${
                              selectedContract === contractValue
                                ? "ring-2 ring-yellow-400 ring-offset-2 ring-offset-slate-800"
                                : ""
                            }`}
                          >
                            {contractValue}
                          </button>
                        ))}
                      </div>
                    ))}
                  </div>

                  {/* Action Buttons */}
                  <div className="flex gap-2">
                    {ACTION_BUTTONS.map((action) => (
                      <button
                        key={action.value}
                        type="button"
                        onClick={() => handleModifierSelect(action.value)}
                        disabled={action.isModifier && !selectedContract}
                        className={`flex-1 h-12 rounded-md font-bold text-sm transition-all duration-200 hover:scale-105 hover:shadow-lg ${
                          action.bgColor
                        } ${action.textColor} ${
                          selectedModifier === action.value
                            ? "ring-2 ring-yellow-400 ring-offset-2 ring-offset-slate-800"
                            : ""
                        } ${
                          action.isModifier && !selectedContract
                            ? "opacity-50 cursor-not-allowed"
                            : ""
                        }`}
                      >
                        {action.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Hidden input for form validation */}
                <input
                  {...register("contract", {
                    required: "Contract is required",
                  })}
                  type="hidden"
                />

                {errors.contract && (
                  <p className="mt-1 text-sm text-red-600">
                    {errors.contract.message}
                  </p>
                )}

                {getFinalContract() && (
                  <p className="mt-2 text-sm text-gray-600">
                    Selected:{" "}
                    <span className="font-semibold">{getFinalContract()}</span>
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="declarer"
                  className="block text-sm font-medium text-gray-700 mb-2"
                >
                  Declarer
                </label>
                <select
                  {...register("declarer", {
                    required: "Declarer is required",
                  })}
                  id="declarer"
                  className="input-field"
                >
                  <option value="">Select declarer</option>
                  {DEALERS.map((dealer) => (
                    <option key={dealer} value={dealer}>
                      {dealer}
                    </option>
                  ))}
                </select>
                {errors.declarer && (
                  <p className="mt-1 text-sm text-red-600">
                    {errors.declarer.message}
                  </p>
                )}
              </div>
            </div>

            {contract && contract !== "Pass" && (
              <div>
                <label
                  htmlFor="result"
                  className="block text-sm font-medium text-gray-700 mb-2"
                >
                  Result (tricks made)
                </label>
                <input
                  {...register("result", {
                    required: "Result is required",
                    min: {
                      value: 0,
                      message: "Result cannot be negative",
                    },
                    max: {
                      value: 13,
                      message: "Result cannot exceed 13",
                    },
                  })}
                  type="number"
                  id="result"
                  className="input-field"
                  placeholder="e.g., 10"
                  min="0"
                  max="13"
                />
                {errors.result && (
                  <p className="mt-1 text-sm text-red-600">
                    {errors.result.message}
                  </p>
                )}
                <p className="mt-1 text-sm text-gray-500">
                  Enter the number of tricks actually made (0-13)
                </p>
              </div>
            )}

            {/* Submit Button */}
            <div className="flex justify-end space-x-4">
              <Link href={`/games/${gameId}`} className="btn-secondary">
                Cancel
              </Link>
              <button
                type="submit"
                disabled={isSubmitting}
                className="btn-primary disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              >
                <Save className="w-4 h-4" />
                {isSubmitting ? "Submitting..." : "Submit Result"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
