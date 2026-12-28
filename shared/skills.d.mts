export const skillCatalog: ReadonlyArray<readonly [string, RegExp, readonly string[]]>
export function detectSkills(value: string): { name: string; line: string; example: boolean }[]
export function skillWords(name: string, value: string): string | null
export function mentionsSkill(name: string, value: string): boolean
