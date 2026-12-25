import * as fs from "node:fs"
import * as path from "node:path"
import {
    transform_power_ir_into_vm_representation,
} from "core/expressions/parser/transform_power_ir_into_vm_representation";
import {
    assert_ir_powers_have_unique_names,
    collect_ir_powers_from_exports,
    collect_ir_powers_from_monster_module_exports,
    collect_ir_powers_with_bundled_tests,
} from "core/expressions/parser/discover_exported_ir_powers";
import {run_power_test} from "core/expressions/parser/run_power_tests";

const SRC_ROOT = path.join(__dirname, "../../")
const DATA_POWERS_ROOT = path.join(SRC_ROOT, "data/powers")
const DATA_MONSTERS_ROOT = path.join(SRC_ROOT, "data/monsters")
const DATA_RACES_ROOT = path.join(SRC_ROOT, "data/races")

const list_typescript_source_files = (directory: string): Array<string> => {
    const entries = fs.readdirSync(directory, {withFileTypes: true})

    return entries.flatMap((entry: fs.Dirent) => {
        const full_path = path.join(directory, entry.name)

        if (entry.isDirectory())
            return list_typescript_source_files(full_path)

        if (entry.isFile() && entry.name.endsWith(".ts"))
            return [full_path]

        return []
    })
}

const to_src_module_path = (file_path: string): string => {
    const relative = path.relative(SRC_ROOT, file_path)
    return relative.replace(/\.ts$/, "")
}

const load_module_powers = (file_path: string, collect: (module_exports: Record<string, unknown>) => Array<ReturnType<typeof collect_ir_powers_from_exports>[number]>) => {
    const module_path = to_src_module_path(file_path)
    const module = require(module_path) as Record<string, unknown>
    return collect(module)
}

const load_exported_ir_powers = (): Array<ReturnType<typeof collect_ir_powers_with_bundled_tests>[number]> => {
    const power_files = list_typescript_source_files(DATA_POWERS_ROOT)
    const monster_files = list_typescript_source_files(DATA_MONSTERS_ROOT)
        .filter(file_path => path.basename(file_path) !== "Monster.ts")
    const race_files = list_typescript_source_files(DATA_RACES_ROOT)
        .filter(file_path => !["Race.ts", "race_codes.ts", "get_race.ts", "resolve_playable_race_constant_rules.ts"].includes(path.basename(file_path)))

    const class_powers = power_files.flatMap(file => load_module_powers(file, collect_ir_powers_from_exports))
    const monster_powers = monster_files.flatMap(file => load_module_powers(file, collect_ir_powers_from_monster_module_exports))
    const race_powers = race_files.flatMap(file => load_module_powers(file, collect_ir_powers_from_exports))
    const powers_with_tests = collect_ir_powers_with_bundled_tests([...class_powers, ...monster_powers, ...race_powers])

    assert_ir_powers_have_unique_names(class_powers)
    assert_ir_powers_have_unique_names(powers_with_tests)

    return powers_with_tests
}

describe("bundled power tests", () => {
    const powers_with_tests = load_exported_ir_powers()

    for (const power_ir of powers_with_tests) {
        describe(power_ir.name, () => {
            const bundled_tests = power_ir.tests!
            const power = transform_power_ir_into_vm_representation(power_ir)

            for (const bundled_test of bundled_tests) {
                test(bundled_test.name, () => {
                    run_power_test({
                        power_name: power_ir.name,
                        power,
                        test: bundled_test,
                    })
                })
            }
        })
    }
})