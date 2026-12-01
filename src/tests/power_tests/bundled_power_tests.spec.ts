import * as fs from "node:fs"
import * as path from "node:path"
import {
    transform_power_ir_into_vm_representation,
} from "core/expressions/parser/transform_power_ir_into_vm_representation";
import {
    assert_ir_powers_have_unique_names,
    collect_ir_powers_from_exports,
    collect_ir_powers_with_bundled_tests,
} from "core/expressions/parser/discover_exported_ir_powers";
import {run_power_test} from "core/expressions/parser/run_power_tests";

const DATA_POWERS_ROOT = path.join(__dirname, "../../data/powers")

const list_power_source_files = (directory: string): Array<string> => {
    const entries = fs.readdirSync(directory, {withFileTypes: true})

    return entries.flatMap((entry: fs.Dirent) => {
        const full_path = path.join(directory, entry.name)

        if (entry.isDirectory())
            return list_power_source_files(full_path)

        if (entry.isFile() && entry.name.endsWith(".ts"))
            return [full_path]

        return []
    })
}

const to_data_powers_module_path = (file_path: string): string => {
    const relative = path.relative(path.join(__dirname, "../../"), file_path)
    return relative.replace(/\.ts$/, "")
}

const load_exported_ir_powers = (): Array<ReturnType<typeof collect_ir_powers_with_bundled_tests>[number]> => {
    const files = list_power_source_files(DATA_POWERS_ROOT)

    const exported = files.flatMap(file => {
        const module_path = to_data_powers_module_path(file)
        const module = require(module_path) as Record<string, unknown>
        return collect_ir_powers_from_exports(module)
    })

    assert_ir_powers_have_unique_names(exported)

    return collect_ir_powers_with_bundled_tests(exported)
}

describe("bundled power tests", () => {
    const powers_with_tests = load_exported_ir_powers()

    test("at least one power defines bundled tests", () => {
        expect(powers_with_tests.length).toBeGreaterThan(0)
    })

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