import type {HitStatus} from "core/virtual_machine/expressions/constants/HitStatus";
import type {ExprNumberResolved} from "core/virtual_machine/expressions/types";

//TODO numbers should be able to not have a description. probably a different content type.
export const to_hit_status_number = (status: HitStatus): ExprNumberResolved => ({
    type: "number_resolved",
    value: status,
    description: "hit_status_values",
})