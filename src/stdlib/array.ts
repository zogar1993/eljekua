export const insert_to_array = <T>(array: Array<T>, item: T, index: number): Array<T> => {
    const arr = [...array]
    arr.splice(index, 0, item)
    return arr
}

export const remove_from_array_by_index = <T>(array: Array<T>, index: number): Array<T> =>
    [...array.slice(0, index), ...array.slice(index + 1)]