import {assert_is_included} from "stdlib/assert";
import type {CharacterClass} from "data/classes/Class";
import {CLASS_CODES, type ClassCode} from "data/classes/class_codes";
import {warlock} from "data/classes/Warlock";

const CHARACTER_CLASSES: Record<ClassCode, CharacterClass> = {
    warlock,
}

export const get_character_class = (code: ClassCode): CharacterClass => {
    assert_is_included(code, CLASS_CODES)
    return CHARACTER_CLASSES[code]
}