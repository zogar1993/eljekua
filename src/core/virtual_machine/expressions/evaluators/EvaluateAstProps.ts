import type {AstNode} from "core/expressions/parser/nodes/AstNode";
import type {GameQueries} from "core/game_state/GameQueries";
import type {GameState} from "core/game_state/GameState";

export type EvaluateAstProps<N extends AstNode = AstNode> = {
    node: N
    game_state: GameState,
    game_queries: GameQueries
}
