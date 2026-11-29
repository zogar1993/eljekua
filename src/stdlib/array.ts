export const insert_to_array = <T>(array: Array<T>, item: T, index: number): Array<T> => {
    const arr = [...array]
    arr.splice(index, 0, item)
    return arr
}

export const remove_from_array_at_index = <T>(array: Array<T>, index: number): void => {
    array.splice(index, 1)
}

export const new_array_removing_index = <T>(array: Array<T>, index: number): Array<T> =>
    [...array.slice(0, index), ...array.slice(index + 1)]