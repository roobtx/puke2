import random
import itertools
import re

# --- Data Representation (Same as before) ---
TARGET_CARD_VALUES = [
    42, 40, 36, 35, 32, 30, 28, 27, 25, 24, 21, 20, 18, 16, 15, 14, 12, 10,
    81, 72, 64, 63, 56, 54, 49, 48, 45
]
SUITS = {'Red': 3, 'Blue': 2, 'Black': 1}
RANKS = [str(i) for i in range(2, 10)] + ['Joker']

class ToolCard:
    def __init__(self, suit, rank):
        self.suit = suit
        self.rank = rank
        self.value = 0 if rank == 'Joker' else int(rank)

    def __repr__(self):
        return f"{self.suit} {self.rank}"

class Player:
    def __init__(self, name, is_bot=False):
        self.name = name
        self.won_cards = []
        self.is_bot = is_bot

    @property
    def score(self):
        return len(self.won_cards)

class KarmaCardGame:
    def __init__(self, players_config):
        print("Setting up the '乘除法卡玛牌' game...")
        self.players = [Player(name, is_bot) for name, is_bot in players_config]
        self.target_deck = list(TARGET_CARD_VALUES)
        
        self.tool_deck = [ToolCard(suit, rank) for suit in SUITS for rank in RANKS]
        random.shuffle(self.target_deck)
        random.shuffle(self.tool_deck)

        self.targets_on_table = []
        self.tools_on_table = []
        self.used_tool_cards = []

    def setup_round(self):
        print("\n" + "="*10 + " NEW ROUND " + "="*10)
        while len(self.targets_on_table) < 4 and self.target_deck:
            self.targets_on_table.append(self.target_deck.pop())
        
        # Add tool cards to the table (e.g., up to 5)
        while len(self.tools_on_table) < 5 and self.tool_deck:
             self.tools_on_table.append(self.tool_deck.pop())
        
        if not self.tool_deck and self.used_tool_cards:
            print("Tool card deck is empty. Reshuffling used cards...")
            self.tool_deck = self.used_tool_cards
            random.shuffle(self.tool_deck)
            self.used_tool_cards = []

    def display_state(self):
        print("\n" + "-"*30)
        print(f"🎯 Targets on table: {sorted(self.targets_on_table)}")
        sorted_tools = sorted(self.tools_on_table, key=lambda c: (c.suit, c.value))
        print(f"🛠️  Tools on table: {[str(c) for c in sorted_tools]}")
        for player in self.players:
            print(f"  - {player.name}'s Score: {player.score}")
        print("-"*30)
        
    def find_first_solution(self):
        """Finds the first possible solution and returns the components."""
        for k in [2, 3]:
            if len(self.tools_on_table) < k: continue
            
            for tool_combo in itertools.permutations(self.tools_on_table, k):
                joker_indices = [i for i, card in enumerate(tool_combo) if card.rank == 'Joker']
                joker_value_combos = itertools.product(range(2, 10), repeat=len(joker_indices))

                for joker_values in joker_value_combos:
                    nums = [card.value for card in tool_combo]
                    final_nums = []
                    joker_val_iter = iter(joker_values)
                    for card in tool_combo:
                        if card.rank == 'Joker':
                            final_nums.append(next(joker_val_iter))
                        else:
                            final_nums.append(card.value)
                    
                    ops = ['+', '-', '*', '/']
                    for op_combo in itertools.product(ops, repeat=k-1):
                        # Simple structure: a op b op c (left-to-right)
                        try:
                            # Build expression string for display
                            expr_str = str(final_nums[0])
                            for i in range(k-1):
                                expr_str += f" {op_combo[i]} {final_nums[i+1]}"
                            
                            res = eval(expr_str) # Safe here as we construct it

                            if int(res) in self.targets_on_table and res == int(res):
                                return (int(res), expr_str, tool_combo)
                        except (ZeroDivisionError, OverflowError): pass
        return None # No solution found

    def player_turn(self, player):
        print(f"\n輪到 {player.name}!")

        if not player.is_bot: # Simple "passer" bot
            print(f"{player.name} chose to pass.")
            return False

        solution = self.find_first_solution()
        
        if solution:
            target_val, expr_str, used_cards = solution
            print(f"{player.name} found a solution: {expr_str} = {target_val}")
            
            # Update game state
            player.won_cards.append(target_val)
            self.targets_on_table.remove(target_val)
            
            for card in used_cards:
                self.tools_on_table.remove(card)
                self.used_tool_cards.append(card)
            return True
        else:
            print(f"{player.name} could not find a solution and passes.")
            return False

    def play(self):
        turn_index = 0
        while self.target_deck or self.targets_on_table:
            self.setup_round()
            
            # If after setup, there are no targets, game is over
            if not self.targets_on_table:
                break
            
            self.display_state()

            made_a_move_this_round = False
            
            # A round consists of each player taking one turn
            for _ in range(len(self.players)):
                # If no solution exists for anyone, end the round early
                if self.find_first_solution() is None:
                    print("\nNo possible calculations can be made. Ending round.")
                    # Clear remaining tools for the next round
                    self.used_tool_cards.extend(self.tools_on_table)
                    self.tools_on_table.clear()
                    break

                current_player = self.players[turn_index % len(self.players)]
                if self.player_turn(current_player):
                    made_a_move_this_round = True
                    self.display_state() # Show state after a successful move
                
                turn_index += 1
                
                # If no targets are left on the table, end the round
                if not self.targets_on_table:
                    break
            
            # If an entire round of players passed, end the round
            if not made_a_move_this_round and self.find_first_solution() is not None:
                print("\nAll players passed. Ending round.")
                self.used_tool_cards.extend(self.tools_on_table)
                self.tools_on_table.clear()


        print("\n" + "="*10 + " GAME OVER " + "="*10)
        
        # Final scores
        print("Final Scores:")
        for player in self.players:
            print(f"  - {player.name}: {player.score} points (Cards: {sorted(player.won_cards)})")

        # Determine winner
        if all(p.score == self.players[0].score for p in self.players):
             print("\n🏆 The game is a tie! 🏆")
        else:
            winner = max(self.players, key=lambda p: p.score)
            print(f"\n🏆 The winner is {winner.name} with a score of {winner.score}! 🏆")

# --- Main Execution ---
if __name__ == "__main__":
    # Define two bots: one that plays, one that passes.
    player_config = [
        ("Smart Bot", True), 
        ("Passer Bot", False)
    ]
    
    game = KarmaCardGame(players_config=player_config)
    game.play()