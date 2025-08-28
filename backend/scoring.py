from typing import List, Dict, Tuple, Any
from models import Hand, Result
from sqlalchemy.orm import Session
from collections import defaultdict
import statistics


class BridgeScorer:
    """Bridge scoring logic for duplicate bridge"""

    @staticmethod
    def calculate_score(
        contract: str, declarer: str, tricks: int, vulnerability: str
    ) -> Tuple[int, int]:
        """
        Calculate the score for a contract result

        Returns:
            Tuple of (score_ns, score_ew)
        """
        # Parse contract
        level = int(contract[0])
        suit = contract[1] if len(contract) > 1 else "NT"
        doubled = "x" in contract
        redoubled = "xx" in contract

        # Determine if NS or EW is declarer
        ns_declarer = declarer in ["N", "S"]

        # Calculate tricks needed
        tricks_needed = 6 + level

        # Calculate overtricks/undertricks
        if tricks >= tricks_needed:
            # Made contract
            score = BridgeScorer._calculate_made_contract(
                level, suit, tricks - tricks_needed, doubled, redoubled, vulnerability
            )
        else:
            # Failed contract
            score = BridgeScorer._calculate_failed_contract(
                level, tricks_needed - tricks, doubled, redoubled, vulnerability
            )

        if ns_declarer:
            return score, -score
        else:
            return -score, score

    @staticmethod
    def _calculate_made_contract(
        level: int,
        suit: str,
        overtricks: int,
        doubled: bool,
        redoubled: bool,
        vulnerability: str,
    ) -> int:
        """Calculate score for made contract"""
        # Base score
        if suit == "NT":
            base_score = 40 + (level - 1) * 30
        elif suit in ["H", "S"]:
            base_score = 30 + (level - 1) * 30
        else:  # C, D
            base_score = 20 + (level - 1) * 20

        # Game bonus
        if base_score >= 100:
            if vulnerability == "Both" or (vulnerability in ["NS", "EW"]):
                game_bonus = 500
            else:
                game_bonus = 300
        else:
            game_bonus = 50

        # Overtrick bonus
        if doubled:
            if vulnerability == "Both" or (vulnerability in ["NS", "EW"]):
                overtrick_bonus = overtricks * 200
            else:
                overtrick_bonus = overtricks * 100
        elif redoubled:
            if vulnerability == "Both" or (vulnerability in ["NS", "EW"]):
                overtrick_bonus = overtricks * 400
            else:
                overtrick_bonus = overtricks * 200
        else:
            if suit in ["H", "S"]:
                overtrick_bonus = overtricks * 30
            elif suit in ["C", "D"]:
                overtrick_bonus = overtricks * 20
            else:  # NT
                overtrick_bonus = overtricks * 30

        # Slam bonuses
        slam_bonus = 0
        if level == 6:  # Small slam
            if vulnerability == "Both" or (vulnerability in ["NS", "EW"]):
                slam_bonus = 750
            else:
                slam_bonus = 500
        elif level == 7:  # Grand slam
            if vulnerability == "Both" or (vulnerability in ["NS", "EW"]):
                slam_bonus = 1500
            else:
                slam_bonus = 1000

        # Double/redouble bonuses
        double_bonus = 0
        if doubled:
            double_bonus = 50
        elif redoubled:
            double_bonus = 100

        return base_score + game_bonus + overtrick_bonus + slam_bonus + double_bonus

    @staticmethod
    def _calculate_failed_contract(
        undertricks: int, doubled: bool, redoubled: bool, vulnerability: str
    ) -> int:
        """Calculate penalty for failed contract"""
        if doubled:
            if vulnerability == "Both" or (vulnerability in ["NS", "EW"]):
                return undertricks * 200
            else:
                return undertricks * 100
        elif redoubled:
            if vulnerability == "Both" or (vulnerability in ["NS", "EW"]):
                return undertricks * 400
            else:
                return undertricks * 200
        else:
            if vulnerability == "Both" or (vulnerability in ["NS", "EW"]):
                return undertricks * 100
            else:
                return undertricks * 50

    @staticmethod
    def calculate_matchpoints(hand_id: int, db: Session) -> Dict[str, float]:
        """Calculate matchpoints for all pairs on a specific hand"""
        results = db.query(Result).filter(Result.hand_id == hand_id).all()

        if not results:
            return {}

        if len(results) == 1:
            return {result.ns_pair: 0.0 for result in results}

        # Calculate matchpoints
        pair_scores = {}
        for result in results:
            pair_scores[result.ns_pair] = 0.0
            pair_scores[result.ew_pair] = 0.0

        # Compare each pair against others
        for i, result1 in enumerate(results):
            for j, result2 in enumerate(results):
                if i != j:
                    # NS vs NS comparison
                    if result1.score_ns > result2.score_ns:
                        pair_scores[result1.ns_pair] += 1.0
                    elif result1.score_ns == result2.score_ns:
                        pair_scores[result1.ns_pair] += 0.5

                    # EW vs EW comparison
                    if result1.score_ew > result2.score_ew:
                        pair_scores[result1.ew_pair] += 1.0
                    elif result1.score_ew == result2.score_ew:
                        pair_scores[result1.ew_pair] += 0.5

        return pair_scores

    @staticmethod
    def get_simple_game_analytics(
        game_id: int, db: Session, mode: str = "mp"
    ) -> Dict[str, Any]:
        """Get simple analytics in the old format for backward compatibility"""
        hands = db.query(Hand).filter(Hand.game_id == game_id).all()

        if mode == "imps":
            totals = BridgeScorer.get_game_analytics_imps(game_id, db)
        else:
            # Calculate total matchpoints
            total_scores = {}
            for hand in hands:
                hand_scores = BridgeScorer.calculate_matchpoints(hand.id, db)
                for pair, score in hand_scores.items():
                    if pair not in total_scores:
                        total_scores[pair] = 0.0
                    total_scores[pair] += score
            totals = total_scores

        # Convert to list and sort by score
        pair_scores = []
        for pair, score in totals.items():
            pair_scores.append({"pair": pair, "total_mp": score, "rank": 0})

        # Sort by score and assign ranks
        pair_scores.sort(key=lambda x: x["total_mp"], reverse=True)
        for i, pair_score in enumerate(pair_scores):
            pair_score["rank"] = i + 1

        # Get total boards
        total_boards = len(hands)

        return {"game_id": game_id, "pairs": pair_scores, "total_boards": total_boards}

    @staticmethod
    def get_game_analytics(
        game_id: int, db: Session, mode: str = "mp"
    ) -> Dict[str, Any]:
        """Get comprehensive game analytics"""
        hands = db.query(Hand).filter(Hand.game_id == game_id).all()

        if mode == "imps":
            return BridgeScorer._get_imps_analytics(hands, db)
        else:
            return BridgeScorer._get_mp_analytics(hands, db)

    @staticmethod
    def _get_mp_analytics(hands: List[Hand], db: Session) -> Dict[str, Any]:
        """Calculate matchpoint analytics"""
        total_scores = {}
        pair_stats = defaultdict(
            lambda: {
                "total_mp": 0.0,
                "boards_played": 0,
                "avg_mp_per_board": 0.0,
                "best_board": 0.0,
                "worst_board": 0.0,
                "boards_above_50": 0,
                "boards_below_50": 0,
            }
        )

        for hand in hands:
            hand_scores = BridgeScorer.calculate_matchpoints(hand.id, db)
            max_mp = max(hand_scores.values()) if hand_scores else 0

            for pair, score in hand_scores.items():
                if pair not in total_scores:
                    total_scores[pair] = 0.0
                total_scores[pair] += score

                pair_stats[pair]["total_mp"] += score
                pair_stats[pair]["boards_played"] += 1
                pair_stats[pair]["best_board"] = max(
                    pair_stats[pair]["best_board"], score
                )
                pair_stats[pair]["worst_board"] = (
                    min(pair_stats[pair]["worst_board"], score)
                    if pair_stats[pair]["worst_board"] != 0
                    else score
                )

                # Calculate percentage
                if max_mp > 0:
                    percentage = (score / max_mp) * 100
                    if percentage > 50:
                        pair_stats[pair]["boards_above_50"] += 1
                    else:
                        pair_stats[pair]["boards_below_50"] += 1

        # Calculate averages
        for pair in pair_stats:
            if pair_stats[pair]["boards_played"] > 0:
                pair_stats[pair]["avg_mp_per_board"] = (
                    pair_stats[pair]["total_mp"] / pair_stats[pair]["boards_played"]
                )

        # Sort by total score
        sorted_pairs = sorted(total_scores.items(), key=lambda x: x[1], reverse=True)

        return {
            "total_scores": total_scores,
            "pair_stats": dict(pair_stats),
            "rankings": [
                {"pair": pair, "score": score} for pair, score in sorted_pairs
            ],
            "total_boards": len(hands),
        }

    @staticmethod
    def _get_imps_analytics(hands: List[Hand], db: Session) -> Dict[str, Any]:
        """Calculate IMP analytics"""
        total_imps = {}
        pair_stats = defaultdict(
            lambda: {
                "total_imps": 0.0,
                "boards_played": 0,
                "avg_imps_per_board": 0.0,
                "best_board": 0.0,
                "worst_board": 0.0,
                "positive_boards": 0,
                "negative_boards": 0,
            }
        )

        for hand in hands:
            results = db.query(Result).filter(Result.hand_id == hand.id).all()
            if not results:
                continue

            avg_ns = sum(r.score_ns for r in results) / len(results)

            for r in results:
                diff = int(r.score_ns - avg_ns)
                imps = BridgeScorer._imps_from_diff(diff)

                if r.ns_pair not in total_imps:
                    total_imps[r.ns_pair] = 0.0
                if r.ew_pair not in total_imps:
                    total_imps[r.ew_pair] = 0.0

                total_imps[r.ns_pair] += imps
                total_imps[r.ew_pair] -= imps

                # Update stats
                pair_stats[r.ns_pair]["total_imps"] += imps
                pair_stats[r.ns_pair]["boards_played"] += 1
                pair_stats[r.ns_pair]["best_board"] = max(
                    pair_stats[r.ns_pair]["best_board"], imps
                )
                pair_stats[r.ns_pair]["worst_board"] = (
                    min(pair_stats[r.ns_pair]["worst_board"], imps)
                    if pair_stats[r.ns_pair]["worst_board"] != 0
                    else imps
                )

                if imps > 0:
                    pair_stats[r.ns_pair]["positive_boards"] += 1
                else:
                    pair_stats[r.ns_pair]["negative_boards"] += 1

                # EW pair stats
                pair_stats[r.ew_pair]["total_imps"] -= imps
                pair_stats[r.ew_pair]["boards_played"] += 1
                pair_stats[r.ew_pair]["best_board"] = max(
                    pair_stats[r.ew_pair]["best_board"], -imps
                )
                pair_stats[r.ew_pair]["worst_board"] = (
                    min(pair_stats[r.ew_pair]["worst_board"], -imps)
                    if pair_stats[r.ew_pair]["worst_board"] != 0
                    else -imps
                )

                if -imps > 0:
                    pair_stats[r.ew_pair]["positive_boards"] += 1
                else:
                    pair_stats[r.ew_pair]["negative_boards"] += 1

        # Calculate averages
        for pair in pair_stats:
            if pair_stats[pair]["boards_played"] > 0:
                pair_stats[pair]["avg_imps_per_board"] = (
                    pair_stats[pair]["total_imps"] / pair_stats[pair]["boards_played"]
                )

        # Sort by total IMPs
        sorted_pairs = sorted(total_imps.items(), key=lambda x: x[1], reverse=True)

        return {
            "total_imps": total_imps,
            "pair_stats": dict(pair_stats),
            "rankings": [
                {"pair": pair, "score": score} for pair, score in sorted_pairs
            ],
            "total_boards": len(hands),
        }

    @staticmethod
    def get_detailed_hand_analytics(hand_id: int, db: Session) -> Dict[str, Any]:
        """Get detailed analytics for a specific hand"""
        hand = db.query(Hand).filter(Hand.id == hand_id).first()
        if not hand:
            return {}

        results = db.query(Result).filter(Result.hand_id == hand_id).all()
        if not results:
            return {}

        # Basic stats
        total_results = len(results)
        contracts_played = [r.contract for r in results]
        declarers = [r.declarer for r in results]
        tricks_made = [r.result for r in results]
        scores_ns = [r.score_ns for r in results]
        scores_ew = [r.score_ew for r in results]

        # Contract analysis
        contract_stats = defaultdict(int)
        for contract in contracts_played:
            contract_stats[contract] += 1

        # Suit analysis
        suit_stats = defaultdict(int)
        for contract in contracts_played:
            if contract == "Pass":
                suit_stats["Pass"] += 1
            else:
                suit = contract[1] if len(contract) > 1 else "NT"
                suit_stats[suit] += 1

        # Level analysis
        level_stats = defaultdict(int)
        for contract in contracts_played:
            if contract != "Pass":
                level = int(contract[0])
                level_stats[level] += 1

        # Vulnerability analysis
        vulnerability_stats = {
            "ns_vulnerable": 0,
            "ew_vulnerable": 0,
            "both_vulnerable": 0,
            "neither_vulnerable": 0,
        }

        if hand.vulnerability == "NS":
            vulnerability_stats["ns_vulnerable"] = total_results
        elif hand.vulnerability == "EW":
            vulnerability_stats["ew_vulnerable"] = total_results
        elif hand.vulnerability == "Both":
            vulnerability_stats["both_vulnerable"] = total_results
        else:
            vulnerability_stats["neither_vulnerable"] = total_results

        # Score distribution
        score_ranges = {
            "very_high": 0,  # > 600
            "high": 0,  # 400-600
            "medium": 0,  # 100-400
            "low": 0,  # 0-100
            "negative": 0,  # < 0
        }

        for score in scores_ns:
            if score > 600:
                score_ranges["very_high"] += 1
            elif score > 400:
                score_ranges["high"] += 1
            elif score > 100:
                score_ranges["medium"] += 1
            elif score > 0:
                score_ranges["low"] += 1
            else:
                score_ranges["negative"] += 1

        # Performance metrics
        avg_score_ns = statistics.mean(scores_ns) if scores_ns else 0
        avg_score_ew = statistics.mean(scores_ew) if scores_ew else 0
        std_score_ns = statistics.stdev(scores_ns) if len(scores_ns) > 1 else 0
        std_score_ew = statistics.stdev(scores_ew) if len(scores_ew) > 1 else 0

        return {
            "hand_info": {
                "board_number": hand.board_number,
                "dealer": hand.dealer,
                "vulnerability": hand.vulnerability,
                "total_results": total_results,
            },
            "contract_analysis": {
                "contract_distribution": dict(contract_stats),
                "suit_distribution": dict(suit_stats),
                "level_distribution": dict(level_stats),
            },
            "vulnerability_analysis": vulnerability_stats,
            "score_analysis": {
                "score_ranges": score_ranges,
                "avg_score_ns": avg_score_ns,
                "avg_score_ew": avg_score_ew,
                "std_score_ns": std_score_ns,
                "std_score_ew": std_score_ew,
                "min_score_ns": min(scores_ns) if scores_ns else 0,
                "max_score_ns": max(scores_ns) if scores_ns else 0,
                "min_score_ew": min(scores_ew) if scores_ew else 0,
                "max_score_ew": max(scores_ew) if scores_ew else 0,
            },
            "performance_metrics": {
                "avg_tricks": statistics.mean(tricks_made) if tricks_made else 0,
                "tricks_range": {
                    "min": min(tricks_made) if tricks_made else 0,
                    "max": max(tricks_made) if tricks_made else 0,
                },
            },
        }

    @staticmethod
    def get_vulnerability_analysis(game_id: int, db: Session) -> Dict[str, Any]:
        """Analyze performance by vulnerability"""
        hands = db.query(Hand).filter(Hand.game_id == game_id).all()

        vulnerability_data = {
            "NS": {
                "hands": 0,
                "avg_score_ns": 0,
                "avg_score_ew": 0,
                "total_score_ns": 0,
                "total_score_ew": 0,
            },
            "EW": {
                "hands": 0,
                "avg_score_ns": 0,
                "avg_score_ew": 0,
                "total_score_ns": 0,
                "total_score_ew": 0,
            },
            "Both": {
                "hands": 0,
                "avg_score_ns": 0,
                "avg_score_ew": 0,
                "total_score_ns": 0,
                "total_score_ew": 0,
            },
            "Neither": {
                "hands": 0,
                "avg_score_ns": 0,
                "avg_score_ew": 0,
                "total_score_ns": 0,
                "total_score_ew": 0,
            },
        }

        for hand in hands:
            results = db.query(Result).filter(Result.hand_id == hand.id).all()
            if not results:
                continue

            vuln_key = (
                hand.vulnerability
                if hand.vulnerability in vulnerability_data
                else "Neither"
            )

            vulnerability_data[vuln_key]["hands"] += 1

            for result in results:
                vulnerability_data[vuln_key]["total_score_ns"] += result.score_ns
                vulnerability_data[vuln_key]["total_score_ew"] += result.score_ew

        # Calculate averages
        for vuln in vulnerability_data:
            if vulnerability_data[vuln]["hands"] > 0:
                vulnerability_data[vuln]["avg_score_ns"] = (
                    vulnerability_data[vuln]["total_score_ns"]
                    / vulnerability_data[vuln]["hands"]
                )
                vulnerability_data[vuln]["avg_score_ew"] = (
                    vulnerability_data[vuln]["total_score_ew"]
                    / vulnerability_data[vuln]["hands"]
                )

        return vulnerability_data

    @staticmethod
    def _imps_from_diff(diff: int) -> int:
        """Convert point difference to IMPs using standard table."""
        d = abs(diff)
        table = [
            (20, 1),
            (50, 2),
            (90, 3),
            (130, 4),
            (170, 5),
            (220, 6),
            (270, 7),
            (320, 8),
            (370, 9),
            (430, 10),
            (500, 11),
            (600, 12),
            (750, 13),
            (900, 14),
            (1100, 15),
            (1300, 16),
            (1500, 17),
            (1750, 18),
            (2000, 19),
            (2250, 20),
            (2500, 21),
            (3000, 22),
            (3500, 23),
            (4000, 24),
        ]
        imps = 0
        for threshold, val in table:
            if d <= threshold:
                imps = val
                break
        else:
            imps = 24
        return imps if diff >= 0 else -imps

    @staticmethod
    def get_game_analytics_imps(game_id: int, db: Session) -> Dict[str, float]:
        """Calculate IMPs per pair by comparing each NS result to board datum (average NS score)."""
        hands = db.query(Hand).filter(Hand.game_id == game_id).all()
        total_imps: Dict[str, float] = {}
        for hand in hands:
            results = db.query(Result).filter(Result.hand_id == hand.id).all()
            if not results:
                continue
            avg_ns = sum(r.score_ns for r in results) / len(results)
            for r in results:
                diff = int(r.score_ns - avg_ns)
                imps = BridgeScorer._imps_from_diff(diff)
                total_imps[r.ns_pair] = total_imps.get(r.ns_pair, 0.0) + imps
                total_imps[r.ew_pair] = total_imps.get(r.ew_pair, 0.0) - imps
        return total_imps
